/**
 * Shared read-only inspection spec derived directly from backend/models/*.js.
 * Used by dbAudit.js and dbMigrate.js so index checks stay synchronized.
 */
const fs = require("fs");
const path = require("path");
const mongoose = require("mongoose");

const MODELS_DIR = path.join(__dirname, "..", "models");

function loadAllModels() {
    const files = fs
        .readdirSync(MODELS_DIR)
        .filter((f) => f.endsWith(".js"))
        .sort();

    return files.map((file) => {
        const model = require(path.join(MODELS_DIR, file));
        return {
            file,
            modelName: model.modelName,
            collectionName: model.collection.collectionName,
            model,
            declaredIndexes: model.schema.indexes().map(([key, options = {}]) => ({
                key,
                options: { ...options }
            }))
        };
    });
}

function stableJson(value) {
    if (value === null || typeof value !== "object") {
        return JSON.stringify(value);
    }
    if (Array.isArray(value)) {
        return `[${value.map(stableJson).join(",")}]`;
    }
    const keys = Object.keys(value).sort();
    return `{${keys.map((k) => `${JSON.stringify(k)}:${stableJson(value[k])}`).join(",")}}`;
}

function normalizeKey(keyObj) {
    const entries = Object.entries(keyObj || {});
    return entries.map(([k, v]) => `${k}:${v}`).join(",");
}

function compareIndex(declared, existingList) {
    const targetKey = normalizeKey(declared.key);
    const sameKey = existingList.find((idx) => normalizeKey(idx.key) === targetKey);

    if (!sameKey) {
        return { status: "MISSING", existing: null };
    }

    const reqUnique = Boolean(declared.options.unique);
    const hasUnique = Boolean(sameKey.unique);
    const reqPartial = declared.options.partialFilterExpression || null;
    const hasPartial = sameKey.partialFilterExpression || null;

    if (reqUnique !== hasUnique) {
        return {
            status: "MISMATCH",
            reason: `unique mismatch (expected ${reqUnique}, found ${hasUnique})`,
            existing: sameKey
        };
    }

    if (reqPartial || hasPartial) {
        if (stableJson(reqPartial) !== stableJson(hasPartial)) {
            return {
                status: "MISMATCH",
                reason: "partialFilterExpression mismatch",
                existing: sameKey
            };
        }
    }

    return { status: "OK", existing: sameKey };
}

// Unique constraint checks (and advisory Task { challenge, day } check)
const DUPLICATE_CHECKS = [
    {
        id: "submission-user-task",
        collection: "submissions",
        label: "Submission unique { user: 1, task: 1 }",
        blockingUnique: true,
        match: null,
        groupBy: { user: "$user", task: "$task" }
    },
    {
        id: "certificate-user-challenge",
        collection: "certificates",
        label: "Certificate unique { user: 1, challenge: 1 }",
        blockingUnique: true,
        match: null,
        groupBy: { user: "$user", challenge: "$challenge" }
    },
    {
        id: "certificate-code",
        collection: "certificates",
        label: "Certificate unique { certificateCode: 1 }",
        blockingUnique: true,
        match: null,
        groupBy: { certificateCode: "$certificateCode" }
    },
    {
        id: "notification-badge",
        collection: "notifications",
        label: "Notification partial unique { user: 1, badgeId: 1 } (type=badge, string badgeId)",
        blockingUnique: true,
        match: { type: "badge", badgeId: { $type: "string" } },
        groupBy: { user: "$user", badgeId: "$badgeId" }
    },
    {
        id: "user-username",
        collection: "users",
        label: "User unique { username: 1 }",
        blockingUnique: true,
        match: null,
        groupBy: { username: "$username" }
    },
    {
        id: "user-email",
        collection: "users",
        label: "User unique { email: 1 }",
        blockingUnique: true,
        match: null,
        groupBy: { email: "$email" }
    },
    {
        id: "user-email-ci",
        collection: "users",
        label: "User email case-insensitive check (advisory)",
        blockingUnique: false,
        match: { email: { $type: "string" } },
        groupBy: { emailLower: { $toLower: "$email" } }
    },
    {
        id: "coding-activity-user-date",
        collection: "codingactivities",
        label: "CodingActivity unique { user: 1, dateKey: 1 }",
        blockingUnique: true,
        match: null,
        groupBy: { user: "$user", dateKey: "$dateKey" }
    },
    {
        id: "watch-later-user-video",
        collection: "watchlaters",
        label: "WatchLater unique { user: 1, videoId: 1 }",
        blockingUnique: true,
        match: null,
        groupBy: { user: "$user", videoId: "$videoId" }
    },
    {
        id: "youtube-interaction-video",
        collection: "youtubeinteractions",
        label: "YouTubeInteraction unique { videoId: 1 }",
        blockingUnique: true,
        match: null,
        groupBy: { videoId: "$videoId" }
    },
    {
        id: "task-challenge-day",
        collection: "tasks",
        label: "Task { challenge: 1, day: 1 } (advisory; enforced in route)",
        blockingUnique: false,
        match: null,
        groupBy: { challenge: "$challenge", day: "$day" }
    }
];

async function findDuplicatesForSpec(db, existingCollectionNames, spec) {
    if (!existingCollectionNames.has(spec.collection)) {
        return { ...spec, exists: false, duplicateGroupCount: 0, totalExtraDocs: 0, samples: [] };
    }

    const pipeline = [];
    if (spec.match) {
        pipeline.push({ $match: spec.match });
    }
    pipeline.push(
        {
            $group: {
                _id: spec.groupBy,
                count: { $sum: 1 },
                docIds: { $push: "$_id" }
            }
        },
        { $match: { count: { $gt: 1 } } },
        { $sort: { count: -1 } }
    );

    const groups = await db
        .collection(spec.collection)
        .aggregate(pipeline, { allowDiskUse: true })
        .toArray();

    const totalExtraDocs = groups.reduce((sum, g) => sum + (g.count - 1), 0);

    // Redact raw PII (e.g., emails) when reporting samples; keep docIds & counts.
    const samples = groups.slice(0, 10).map((g) => ({
        count: g.count,
        docIds: g.docIds.slice(0, 10).map(String),
        keyShape: Object.fromEntries(
            Object.entries(g._id || {}).map(([k, v]) => [
                k,
                k.toLowerCase().includes("email") || k.toLowerCase().includes("username")
                    ? "[REDACTED]"
                    : v === null || v === undefined
                      ? v
                      : String(v)
            ])
        )
    }));

    return {
        id: spec.id,
        collection: spec.collection,
        label: spec.label,
        blockingUnique: spec.blockingUnique,
        exists: true,
        duplicateGroupCount: groups.length,
        totalExtraDocs,
        samples
    };
}

const ORPHAN_CHECKS = [
    { collection: "challenges", field: "creator", target: "users" },
    { collection: "challenges", field: "participants", target: "users", isArray: true },
    { collection: "tasks", field: "challenge", target: "challenges" },
    { collection: "submissions", field: "user", target: "users" },
    { collection: "submissions", field: "challenge", target: "challenges" },
    { collection: "submissions", field: "task", target: "tasks" },
    { collection: "certificates", field: "user", target: "users" },
    { collection: "certificates", field: "challenge", target: "challenges" },
    { collection: "notifications", field: "user", target: "users" },
    { collection: "codingactivities", field: "user", target: "users" },
    { collection: "discussions", field: "user", target: "users" },
    { collection: "discussions", field: "challenge", target: "challenges" },
    { collection: "watchhistories", field: "user", target: "users" },
    { collection: "watchlaters", field: "user", target: "users" },
    { collection: "videos", field: "creator", target: "users" },
    { collection: "comments", field: "user", target: "users" },
    { collection: "comments", field: "video", target: "videos" }
];

async function findOrphans(db, existingCollectionNames, check) {
    if (!existingCollectionNames.has(check.collection)) {
        return { ...check, orphanCount: 0, sampleDocIds: [], skipped: "source collection missing" };
    }

    const pipeline = [];
    if (check.isArray) {
        pipeline.push({ $unwind: `$${check.field}` });
    }
    pipeline.push(
        {
            $lookup: {
                from: check.target,
                localField: check.field,
                foreignField: "_id",
                as: "_target"
            }
        },
        {
            $match: {
                $or: [
                    { [check.field]: null },
                    { _target: { $size: 0 } }
                ]
            }
        },
        {
            $group: {
                _id: null,
                count: { $sum: 1 },
                sampleDocIds: { $push: "$_id" }
            }
        }
    );

    const rows = await db
        .collection(check.collection)
        .aggregate(pipeline, { allowDiskUse: true })
        .toArray();

    const row = rows[0];
    return {
        collection: check.collection,
        field: check.field,
        target: check.target,
        isArray: Boolean(check.isArray),
        orphanCount: row ? row.count : 0,
        sampleDocIds: row ? row.sampleDocIds.slice(0, 10).map(String) : []
    };
}

async function checkReplicaSetAndTransactions(db) {
    let hello = null;
    try {
        hello = await db.admin().command({ hello: 1 });
    } catch {
        try {
            hello = await db.admin().command({ isMaster: 1 });
        } catch (err) {
            return {
                replicaSet: false,
                setName: null,
                logicalSessionTimeoutMinutes: null,
                transactionsSupported: false,
                note: `Unable to inspect server topology: ${err.codeName || err.name}`
            };
        }
    }

    const isReplicaSet = Boolean(hello.setName);
    const hasSessions = Number(hello.logicalSessionTimeoutMinutes) > 0;
    const isMongos = hello.msg === "isdbgrid";
    const transactionsSupported = (isReplicaSet || isMongos) && hasSessions;

    let txProbe = "not-run";
    if (transactionsSupported) {
        const session = await mongoose.startSession();
        try {
            await session.withTransaction(async () => {
                // Read-only probe — performs ZERO writes
                await db.collection("users").findOne({}, { projection: { _id: 1 }, session });
            });
            txProbe = "passed";
        } catch (err) {
            txProbe = `failed (${err.codeName || err.name})`;
        } finally {
            await session.endSession();
        }
    }

    return {
        replicaSet: isReplicaSet,
        isMongos,
        setName: hello.setName || null,
        logicalSessionTimeoutMinutes: hello.logicalSessionTimeoutMinutes ?? null,
        transactionsSupported,
        readOnlyTransactionProbe: txProbe
    };
}

function makeTimestamp() {
    return new Date().toISOString().replace(/[:.]/g, "-");
}

function ensureDir(dirPath) {
    if (!fs.existsSync(dirPath)) {
        fs.mkdirSync(dirPath, { recursive: true });
    }
}

module.exports = {
    loadAllModels,
    DUPLICATE_CHECKS,
    ORPHAN_CHECKS,
    compareIndex,
    findDuplicatesForSpec,
    findOrphans,
    checkReplicaSetAndTransactions,
    makeTimestamp,
    ensureDir
};
