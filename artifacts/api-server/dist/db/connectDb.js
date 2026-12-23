import mongoose from "mongoose";
import { applyMongoDnsFromEnv } from "./applyMongoDns.js";
function assertAtlasUri(uri) {
    if (uri.includes("<") && uri.includes(">")) {
        throw new Error("MONGO_URI still contains placeholders (e.g. <db_username>). Replace them with your MongoDB Atlas username and password in .env.");
    }
    if (!uri.startsWith("mongodb://") && !uri.startsWith("mongodb+srv://")) {
        throw new Error("MONGO_URI must be a mongodb:// or mongodb+srv:// connection string.");
    }
}
export default async function connectDB() {
    const uri = process.env.MONGO_URI?.trim();
    if (!uri) {
        throw new Error("MONGO_URI is not set. Add your Atlas connection string to artifacts/api-server/.env");
    }
    assertAtlasUri(uri);
    applyMongoDnsFromEnv();
    await mongoose.connect(uri, {
        retryWrites: true,
        w: "majority",
        serverSelectionTimeoutMS: 10_000,
        socketTimeoutMS: 45_000,
    });
    console.log("MongoDB Atlas connected — user accounts & authentication use this database.");
    mongoose.connection.on("connected", () => {
        console.log("Mongoose connected to MongoDB Atlas");
    });
    mongoose.connection.on("error", (err) => {
        console.error("Mongoose connection error:", err);
    });
    mongoose.connection.on("disconnected", () => {
        console.log("Mongoose disconnected from MongoDB Atlas");
    });
}
