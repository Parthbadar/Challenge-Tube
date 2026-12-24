const { MongoClient } = require("mongodb");
require("dotenv").config();

const client = new MongoClient(process.env.MONGO_URI);

async function testConnection() {
    try {
        await client.connect();

        console.log("✅ MongoDB Connected Successfully!");

        await client.db("ChallengeTube").command({ ping: 1 });

        console.log("✅ Database Ping Successful!");
    } catch (error) {
        console.log("❌ MongoDB Connection Failed:");
        console.log(error);
    } finally {
        await client.close();
    }
}

testConnection();