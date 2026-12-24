/**
 * ChallengeTube Safe, Idempotent Schema & Index Migration Script
 * --------------------------------------------------------------
 * Safety guarantees:
 *   - DRY-RUN by default (no DB changes unless --apply is passed).
 *   - NEVER calls dropDatabase(), dropCollection(), dropIndexes(), or delete*.
 *   - NEVER auto-deletes or auto-merges duplicate records.
 *   - Skips any unique index whose collection has blocking duplicates.
 *   - Never modifies user XP, points, levels, certificates, or legacy approved rewards.
 *   - Optional --backfill-defaults ONLY fills missing fields ($exists: false).
 *   - Verifies before/after document counts and Atlas transaction support.
 *   - Reads MONGO_URI from env only; never logs secrets/URIs/PII.
 *
 * Usage:
 *   node scripts/dbMigrate.js                           # Dry-run (safe preview)
 *   node scripts/dbMigrate.js --apply                   # Create missing safe indexes only
 *   node scripts/dbMigrate.js --apply --backfill-defaults  # Also fill safe missing fields
 */
const fs = require("fs");
const path = require("path");
require("dotenv").config({ path: path.join(__dirname, "..", ".env") });

const mongoose = require("mongoose");
const {
    loadAllModels,
    DUPLICATE_CHECKS,
    compareIndex,
    findDuplicatesForSpec,
    checkReplicaSetAndTransactions,
    makeTimestamp,
    ensureDir
} = require("./schemaAuditSpec");

const APPLY = process.argv.includes("--apply");
const BACKFILL_DEFAULTS = process.argv.includes("--backfill-defaults");

function indexMatchesDuplicateSpec(collectionName, keyObj, spec) {
    if (spec.collection !== collectionName || !spec.blockingUnique) return false;
    const keyFields = Object.keys(keyObj).sort().join(",");
    const specFields = Object.keys(spec.groupBy).sort().join(",");
    return keyFields === specFields;
}

async function getCounts(db) {
    const collections = await db.listCollections({}, { nameOnly: true }).toArray();
    const counts = {};
    for (const c of collections.map((x) => x.name).sort()) {
        counts[c] = await db.collection(c).countDocuments({});
    }
    return counts;
}

async function runMigration() {
    if (!process.env.MONGO_URI) {
        console.error("ERROR: MONGO_URI is not set in environment variables.");
        process.exit(1);
    }

    const log = {
        startedAt: new Date().toISOString(),
        mode: APPLY ? "APPLY" : "DRY-RUN",
        backfillDefaults: BACKFILL_DEFAULTS,
        beforeCounts: {},
        afterCounts: {},
        indexActions: [],
        backfillActions: [],
        warnings: [],
        errors: [],
        topology: null,
        countsPreserved: null
    };

    console.log("========================================");
    console.log(`ChallengeTube Migration | Mode: ${log.mode}`);
    console.log(`Backfill missing defaults: ${BACKFILL_DEFAULTS ? "YES" : "NO"}`);
    console.log("========================================");

    try {
        await mongoose.connect(process.env.MONGO_URI, {
            serverSelectionTimeoutMS: 10000
        });

        const db = mongoose.connection.db;
        console.log(`Connected to database: ${db.databaseName}`);

        // 1. Capture BEFORE document counts
        log.beforeCounts = await getCounts(db);
        const existingNames = new Set(Object.keys(log.beforeCounts));
        console.log("\nBefore Document Counts:");
        for (const [col, count] of Object.entries(log.beforeCounts)) {
            console.log(`  ${col}: ${count}`);
        }

        // 2. Check duplicates for all blocking unique indexes first
        console.log("\nChecking duplicates before index creation...");
        const dupResults = [];
        for (const spec of DUPLICATE_CHECKS.filter((s) => s.blockingUnique)) {
            const res = await findDuplicatesForSpec(db, existingNames, spec);
            dupResults.push(res);
            if (res.duplicateGroupCount > 0) {
                const msg = `Duplicate records detected for ${spec.label}: ${res.duplicateGroupCount} group(s), ${res.totalExtraDocs} extra doc(s). Unique index will be SKIPPED.`;
                console.warn(`  [BLOCKED] ${msg}`);
                log.warnings.push(msg);
            }
        }

        // 3. Create missing indexes safely
        console.log("\nIndex Migration:");
        const models = loadAllModels();
        for (const entry of models) {
            const colExists = existingNames.has(entry.collectionName);
            const liveIndexes = colExists
                ? await db.collection(entry.collectionName).indexes()
                : [];

            for (const declared of entry.declaredIndexes) {
                const cmp = compareIndex(declared, liveIndexes);
                const actionBase = {
                    collection: entry.collectionName,
                    key: declared.key,
                    options: declared.options
                };

                if (cmp.status === "OK") {
                    console.log(`  [SKIP: EXISTS] ${entry.collectionName} ${JSON.stringify(declared.key)}`);
                    log.indexActions.push({ ...actionBase, status: "skipped-exists" });
                    continue;
                }

                if (cmp.status === "MISMATCH") {
                    const msg = `Index conflict on ${entry.collectionName} ${JSON.stringify(declared.key)}: ${cmp.reason}. Left untouched for manual review.`;
                    console.warn(`  [CONFLICT] ${msg}`);
                    log.warnings.push(msg);
                    log.indexActions.push({ ...actionBase, status: "skipped-conflict", reason: cmp.reason });
                    continue;
                }

                // MISSING index — verify no blocking duplicates if unique
                if (declared.options.unique) {
                    const blockingDup = dupResults.find(
                        (r) =>
                            r.duplicateGroupCount > 0 &&
                            indexMatchesDuplicateSpec(entry.collectionName, declared.key, r)
                    );
                    if (blockingDup) {
                        log.indexActions.push({
                            ...actionBase,
                            status: "skipped-duplicates",
                            duplicateGroups: blockingDup.duplicateGroupCount
                        });
                        continue;
                    }
                }

                if (!APPLY) {
                    console.log(
                        `  [DRY-RUN: WOULD CREATE] ${entry.collectionName} ${JSON.stringify(declared.key)} ${JSON.stringify(declared.options)}`
                    );
                    log.indexActions.push({ ...actionBase, status: "would-create" });
                    continue;
                }

                try {
                    const createdName = await db
                        .collection(entry.collectionName)
                        .createIndex(declared.key, declared.options);
                    existingNames.add(entry.collectionName);
                    console.log(
                        `  [CREATED] ${entry.collectionName} ${JSON.stringify(declared.key)} -> ${createdName}`
                    );
                    log.indexActions.push({ ...actionBase, status: "created", indexName: createdName });
                } catch (err) {
                    const errMsg = `Failed to create index on ${entry.collectionName} ${JSON.stringify(declared.key)}: ${err.message}`;
                    console.error(`  [ERROR] ${errMsg}`);
                    log.errors.push(errMsg);
                    log.indexActions.push({ ...actionBase, status: "error", error: err.message });
                }
            }
        }

        // 4. Optional non-destructive backfill of missing schema default fields
        if (BACKFILL_DEFAULTS) {
            console.log("\nSafe Missing-Field Backfill ($exists: false only):");

            const backfillSteps = [
                {
                    collection: "users",
                    label: "users missing points -> 0",
                    filter: { points: { $exists: false } },
                    update: { $set: { points: 0 } }
                },
                {
                    collection: "users",
                    label: "users missing xp -> 0",
                    filter: { xp: { $exists: false } },
                    update: { $set: { xp: 0 } }
                },
                {
                    collection: "users",
                    label: "users missing level -> derived from xp (min 1)",
                    filter: { level: { $exists: false } },
                    update: [
                        {
                            $set: {
                                level: {
                                    $max: [
                                        1,
                                        {
                                            $add: [
                                                {
                                                    $floor: {
                                                        $divide: [{ $max: [0, { $ifNull: ["$xp", 0] }] }, 100]
                                                    }
                                                },
                                                1
                                            ]
                                        }
                                    ]
                                }
                            }
                        }
                    ]
                },
                {
                    collection: "challenges",
                    label: "challenges missing difficulty -> Beginner",
                    filter: { difficulty: { $exists: false } },
                    update: { $set: { difficulty: "Beginner" } }
                },
                {
                    collection: "challenges",
                    label: "challenges missing points -> 100",
                    filter: { points: { $exists: false } },
                    update: { $set: { points: 100 } }
                },
                {
                    collection: "submissions",
                    label: "submissions missing status -> submitted",
                    filter: { status: { $exists: false } },
                    update: { $set: { status: "submitted" } }
                },
                {
                    collection: "submissions",
                    label: "submissions missing reviewedBy -> null",
                    filter: { reviewedBy: { $exists: false } },
                    update: { $set: { reviewedBy: null } }
                },
                {
                    collection: "submissions",
                    label: "submissions missing reviewedAt -> null",
                    filter: { reviewedAt: { $exists: false } },
                    update: { $set: { reviewedAt: null } }
                },
                // Do NOT touch legacy status='approved' docs missing rewardsGranted,
                // so challenge leaderboard continues using task.points instead of zeroing history.
                {
                    collection: "submissions",
                    label: "non-approved submissions missing rewardsGranted -> false",
                    filter: { status: { $in: ["submitted", "rejected"] }, rewardsGranted: { $exists: false } },
                    update: { $set: { rewardsGranted: false } }
                },
                {
                    collection: "submissions",
                    label: "non-approved submissions missing xpAwarded -> 0",
                    filter: { status: { $in: ["submitted", "rejected"] }, xpAwarded: { $exists: false } },
                    update: { $set: { xpAwarded: 0 } }
                },
                {
                    collection: "submissions",
                    label: "non-approved submissions missing pointsAwarded -> 0",
                    filter: { status: { $in: ["submitted", "rejected"] }, pointsAwarded: { $exists: false } },
                    update: { $set: { pointsAwarded: 0 } }
                }
            ];

            for (const step of backfillSteps) {
                if (!existingNames.has(step.collection)) {
                    log.backfillActions.push({ label: step.label, matched: 0, modified: 0, skipped: "collection missing" });
                    continue;
                }
                const matched = await db.collection(step.collection).countDocuments(step.filter);
                if (!APPLY) {
                    console.log(`  [DRY-RUN] ${step.label}: ${matched} doc(s) would update`);
                    log.backfillActions.push({ label: step.label, matched, modified: 0, status: "would-update" });
                } else if (matched > 0) {
                    const res = await db.collection(step.collection).updateMany(step.filter, step.update);
                    console.log(`  [UPDATED] ${step.label}: ${res.modifiedCount} doc(s)`);
                    log.backfillActions.push({
                        label: step.label,
                        matched: res.matchedCount,
                        modified: res.modifiedCount,
                        status: "updated"
                    });
                } else {
                    console.log(`  [SKIP: 0] ${step.label}`);
                    log.backfillActions.push({ label: step.label, matched: 0, modified: 0, status: "skipped-none" });
                }
            }

            if (existingNames.has("submissions")) {
                const legacyApproved = await db.collection("submissions").countDocuments({
                    status: "approved",
                    rewardsGranted: { $ne: true }
                });
                if (legacyApproved > 0) {
                    const note = `${legacyApproved} legacy approved submission(s) intentionally left unchanged so historical points fallback remains accurate.`;
                    console.log(`  [PRESERVED] ${note}`);
                    log.warnings.push(note);
                }
            }
        }

        // 5. Capture AFTER counts & assert no data loss
        log.afterCounts = await getCounts(db);
        const lostCollections = [];
        for (const [col, beforeCount] of Object.entries(log.beforeCounts)) {
            const afterCount = log.afterCounts[col] ?? 0;
            if (afterCount < beforeCount) {
                lostCollections.push(`${col}: ${beforeCount} -> ${afterCount}`);
            }
        }
        log.countsPreserved = lostCollections.length === 0;
        if (!log.countsPreserved) {
            log.errors.push(`Document count mismatch: ${lostCollections.join(", ")}`);
        }

        // 6. Verify Atlas replica set / transactions (read-only probe)
        log.topology = await checkReplicaSetAndTransactions(db);
        console.log(
            `\nAtlas Transactions: ${log.topology.transactionsSupported ? "SUPPORTED" : "NOT SUPPORTED"} | ` +
                `Read-only tx probe: ${log.topology.readOnlyTransactionProbe || "n/a"}`
        );

        log.finishedAt = new Date().toISOString();
        const reportsDir = path.join(__dirname, "reports");
        ensureDir(reportsDir);
        const outPath = path.join(reportsDir, `migration-${log.mode.toLowerCase()}-${makeTimestamp()}.json`);
        fs.writeFileSync(outPath, JSON.stringify(log, null, 2), "utf8");

        console.log(`\nDocument counts preserved: ${log.countsPreserved ? "YES" : "NO"}`);
        console.log(`Warnings: ${log.warnings.length} | Errors: ${log.errors.length}`);
        console.log(`Migration log saved to: ${outPath}`);

        if (log.errors.length > 0) {
            process.exitCode = 1;
        }
    } catch (err) {
        console.error("Migration failed:", err.message);
        process.exitCode = 1;
    } finally {
        await mongoose.disconnect().catch(() => {});
    }
}

runMigration();
