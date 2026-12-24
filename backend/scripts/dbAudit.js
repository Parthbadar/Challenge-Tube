/**
 * ChallengeTube READ-ONLY Database Audit Script
 * ---------------------------------------------
 * - Reads MONGO_URI from environment variables (backend/.env or process.env).
 * - Never prints connection strings, passwords, emails, or tokens.
 * - Performs ZERO writes, updates, deletes, or index changes.
 *
 * Usage:
 *   node scripts/dbAudit.js
 */
const fs = require("fs");
const path = require("path");
require("dotenv").config({ path: path.join(__dirname, "..", ".env") });

const mongoose = require("mongoose");
const {
    loadAllModels,
    DUPLICATE_CHECKS,
    ORPHAN_CHECKS,
    compareIndex,
    findDuplicatesForSpec,
    findOrphans,
    checkReplicaSetAndTransactions,
    makeTimestamp,
    ensureDir
} = require("./schemaAuditSpec");

async function runAudit() {
    if (!process.env.MONGO_URI) {
        console.error("ERROR: MONGO_URI is not set in environment variables.");
        process.exit(1);
    }

    const report = {
        generatedAt: new Date().toISOString(),
        mode: "read-only-audit",
        databaseName: null,
        topology: null,
        collections: [],
        indexAudit: [],
        duplicates: [],
        orphans: [],
        schemaCompatibility: {},
        readyForUniqueIndexes: true,
        blockers: []
    };

    try {
        console.log("Connecting to MongoDB (read-only audit)...");
        await mongoose.connect(process.env.MONGO_URI, {
            serverSelectionTimeoutMS: 10000
        });

        const db = mongoose.connection.db;
        report.databaseName = db.databaseName;
        console.log(`Connected to database: ${report.databaseName}`);

        // 1. Topology & transaction capability
        report.topology = await checkReplicaSetAndTransactions(db);
        console.log(
            `Replica set: ${report.topology.replicaSet ? "YES" : "NO"} | ` +
                `Transactions supported: ${report.topology.transactionsSupported ? "YES" : "NO"} | ` +
                `Read-only tx probe: ${report.topology.readOnlyTransactionProbe || "n/a"}`
        );

        // 2. Collections & document counts
        const rawCollections = await db.listCollections({}, { nameOnly: true }).toArray();
        const existingNames = new Set(rawCollections.map((c) => c.name));

        for (const name of [...existingNames].sort()) {
            const count = await db.collection(name).countDocuments({});
            const indexes = await db.collection(name).indexes();
            report.collections.push({
                name,
                documentCount: count,
                existingIndexes: indexes.map((i) => ({
                    name: i.name,
                    key: i.key,
                    unique: Boolean(i.unique),
                    partialFilterExpression: i.partialFilterExpression || null
                }))
            });
            console.log(`  [COLLECTION] ${name}: ${count} doc(s), ${indexes.length} index(es)`);
        }

        // 3. Compare declared Mongoose indexes vs live DB indexes
        const models = loadAllModels();
        console.log("\nIndex Audit:");
        for (const entry of models) {
            const liveIndexes = existingNames.has(entry.collectionName)
                ? await db.collection(entry.collectionName).indexes()
                : [];

            for (const declared of entry.declaredIndexes) {
                const cmp = compareIndex(declared, liveIndexes);
                report.indexAudit.push({
                    model: entry.modelName,
                    collection: entry.collectionName,
                    collectionExists: existingNames.has(entry.collectionName),
                    key: declared.key,
                    requiredOptions: declared.options,
                    status: cmp.status,
                    reason: cmp.reason || null,
                    existingIndexName: cmp.existing?.name || null
                });
                console.log(
                    `  [${cmp.status}] ${entry.collectionName} ${JSON.stringify(declared.key)} ` +
                        `${declared.options.unique ? "UNIQUE " : ""}` +
                        `${declared.options.partialFilterExpression ? "PARTIAL " : ""}` +
                        `${cmp.reason ? `(${cmp.reason})` : ""}`
                );
                if (cmp.status === "MISMATCH") {
                    report.blockers.push(
                        `Index conflict on ${entry.collectionName} ${JSON.stringify(declared.key)}: ${cmp.reason}`
                    );
                }
            }
        }

        // 4. Duplicate record checks
        console.log("\nDuplicate Record Checks:");
        for (const spec of DUPLICATE_CHECKS) {
            const result = await findDuplicatesForSpec(db, existingNames, spec);
            report.duplicates.push(result);
            if (result.duplicateGroupCount > 0) {
                console.log(
                    `  [DUPLICATES] ${spec.label}: ${result.duplicateGroupCount} group(s), ${result.totalExtraDocs} extra doc(s)`
                );
                if (spec.blockingUnique) {
                    report.readyForUniqueIndexes = false;
                    report.blockers.push(
                        `Duplicates block unique index on ${spec.collection}: ${result.label} (${result.duplicateGroupCount} group(s))`
                    );
                }
            } else {
                console.log(`  [CLEAN] ${spec.label}`);
            }
        }

        // 5. Orphaned reference checks
        console.log("\nOrphaned Reference Checks:");
        for (const check of ORPHAN_CHECKS) {
            const result = await findOrphans(db, existingNames, check);
            report.orphans.push(result);
            if (result.orphanCount > 0) {
                console.log(
                    `  [ORPHANS] ${check.collection}.${check.field} -> ${check.target}: ${result.orphanCount} orphan ref(s)`
                );
            } else {
                console.log(`  [CLEAN] ${check.collection}.${check.field} -> ${check.target}`);
            }
        }

        // 6. Legacy schema compatibility checks
        console.log("\nSchema Compatibility Checks:");
        if (existingNames.has("users")) {
            const users = db.collection("users");
            const missingPoints = await users.countDocuments({ points: { $exists: false } });
            const missingXp = await users.countDocuments({ xp: { $exists: false } });
            const missingLevel = await users.countDocuments({ level: { $exists: false } });
            const mismatchedLevel = await users
                .aggregate([
                    {
                        $project: {
                            expectedLevel: {
                                $add: [
                                    { $floor: { $divide: [{ $max: [0, { $ifNull: ["$xp", 0] }] }, 100] } },
                                    1
                                ]
                            },
                            currentLevel: { $ifNull: ["$level", 1] }
                        }
                    },
                    { $match: { $expr: { $ne: ["$expectedLevel", "$currentLevel"] } } },
                    { $count: "count" }
                ])
                .toArray();
            report.schemaCompatibility.users = {
                missingPoints,
                missingXp,
                missingLevel,
                mismatchedLevel: mismatchedLevel[0]?.count || 0
            };
            console.log(`  users:`, JSON.stringify(report.schemaCompatibility.users));
        }

        if (existingNames.has("challenges")) {
            const ch = db.collection("challenges");
            report.schemaCompatibility.challenges = {
                missingDifficulty: await ch.countDocuments({ difficulty: { $exists: false } }),
                missingPoints: await ch.countDocuments({ points: { $exists: false } })
            };
            console.log(`  challenges:`, JSON.stringify(report.schemaCompatibility.challenges));
        }

        if (existingNames.has("submissions")) {
            const sub = db.collection("submissions");
            report.schemaCompatibility.submissions = {
                missingRewardsGranted: await sub.countDocuments({ rewardsGranted: { $exists: false } }),
                legacyApprovedWithoutFlag: await sub.countDocuments({
                    status: "approved",
                    rewardsGranted: { $ne: true }
                }),
                missingXpAwarded: await sub.countDocuments({ xpAwarded: { $exists: false } }),
                missingPointsAwarded: await sub.countDocuments({ pointsAwarded: { $exists: false } }),
                missingReviewedBy: await sub.countDocuments({ reviewedBy: { $exists: false } }),
                missingReviewedAt: await sub.countDocuments({ reviewedAt: { $exists: false } })
            };
            console.log(`  submissions:`, JSON.stringify(report.schemaCompatibility.submissions));
        }

        // Write redacted JSON report
        const reportsDir = path.join(__dirname, "reports");
        ensureDir(reportsDir);
        const reportPath = path.join(reportsDir, `audit-${makeTimestamp()}.json`);
        fs.writeFileSync(reportPath, JSON.stringify(report, null, 2), "utf8");

        console.log(`\nAudit report saved to: ${reportPath}`);
        console.log(
            report.blockers.length === 0
                ? "RESULT: No unique-index blockers detected. Safe to run backup & migration dry-run."
                : `RESULT: ${report.blockers.length} blocker(s) found. Resolve them before creating conflicting unique indexes.`
        );
    } catch (err) {
        console.error("Audit failed:", err.message);
        process.exitCode = 1;
    } finally {
        await mongoose.disconnect().catch(() => {});
    }
}

runAudit();
