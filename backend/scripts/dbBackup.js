/**
 * ChallengeTube Lossless Database Backup Script (EJSON)
 * -----------------------------------------------------
 * - Reads MONGO_URI from environment variables only.
 * - Exports every collection using MongoDB Extended JSON (preserves ObjectId, Date, etc.).
 * - Writes manifest.json with exact document counts and index definitions.
 * - Performs ZERO writes to MongoDB. Never prints credentials or URIs.
 *
 * Usage:
 *   node scripts/dbBackup.js
 */
const fs = require("fs");
const path = require("path");
require("dotenv").config({ path: path.join(__dirname, "..", ".env") });

const mongoose = require("mongoose");
const { makeTimestamp, ensureDir } = require("./schemaAuditSpec");

async function runBackup() {
    if (!process.env.MONGO_URI) {
        console.error("ERROR: MONGO_URI is not set in environment variables.");
        process.exit(1);
    }

    const EJSON = mongoose.mongo?.BSON?.EJSON;
    if (!EJSON || typeof EJSON.stringify !== "function") {
        console.error("ERROR: EJSON serializer not available in this mongoose/mongodb version.");
        process.exit(1);
    }

    const backupDir = path.join(__dirname, "..", "backups", `backup-${makeTimestamp()}`);
    ensureDir(backupDir);

    const manifest = {
        createdAt: new Date().toISOString(),
        format: "mongodb-ejson-relaxed-false",
        databaseName: null,
        collections: {}
    };

    try {
        console.log("Connecting to MongoDB for lossless EJSON backup...");
        await mongoose.connect(process.env.MONGO_URI, {
            serverSelectionTimeoutMS: 10000
        });

        const db = mongoose.connection.db;
        manifest.databaseName = db.databaseName;

        const collections = await db.listCollections({}, { nameOnly: true }).toArray();
        const names = collections.map((c) => c.name).sort();

        for (const name of names) {
            const col = db.collection(name);
            const docs = await col.find({}).toArray();
            const indexes = await col.indexes();

            const outPath = path.join(backupDir, `${name}.ejson`);
            fs.writeFileSync(
                outPath,
                EJSON.stringify(docs, { relaxed: false }, 2),
                "utf8"
            );

            manifest.collections[name] = {
                file: `${name}.ejson`,
                documentCount: docs.length,
                indexes: indexes.map((idx) => ({
                    name: idx.name,
                    key: idx.key,
                    unique: Boolean(idx.unique),
                    partialFilterExpression: idx.partialFilterExpression || null
                }))
            };

            console.log(`  [BACKED UP] ${name}: ${docs.length} doc(s)`);
        }

        const manifestPath = path.join(backupDir, "manifest.json");
        fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2), "utf8");

        console.log(`\nBackup complete: ${backupDir}`);
        console.log("KEEP THIS FOLDER PRIVATE (it is ignored by backend/.gitignore).");
    } catch (err) {
        console.error("Backup failed:", err.message);
        process.exitCode = 1;
    } finally {
        await mongoose.disconnect().catch(() => {});
    }
}

runBackup();
