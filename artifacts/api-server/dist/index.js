import "dotenv/config";
import app from "./app.js";
import { connectSQLite } from "./db/sqlite.js";
/**
 * Process protection: Stop the server immediately on critical failures
 * to avoid "zombie" processes holding onto ports.
 */
process.on("uncaughtException", (error) => {
    console.error("CRITICAL: Uncaught exception:", error);
    process.exit(1);
});
process.on("unhandledRejection", (reason) => {
    console.error("CRITICAL: Unhandled rejection:", reason);
    process.exit(1);
});
// Environment Configuration
const port = Number(process.env.PORT) || 5002;
const frontendUrl = process.env.FRONTEND_URL || "http://localhost:5173"; // Default Vite port
/**
 * Startup Validations
 */
if (process.env.NODE_ENV === "production") {
    if (!process.env.PORT) {
        console.error("PRODUCTION ERROR: PORT must be set for cloud deployment.");
        process.exit(1);
    }
    if (!process.env.FRONTEND_URL) {
        console.warn("PRODUCTION WARNING: FRONTEND_URL is missing. CORS might block requests.");
    }
}
async function main() {
    try {
        // 1. Establish SQLite Connection
        connectSQLite();
        // 2. Start Express Server
        const server = app.listen(port);
        server.on("listening", () => {
            console.log("--------------------------------------------------");
            console.log(`✅ SERVER ACTIVE: http://localhost:${port}`);
            console.log(`📡 EXPECTING FRONTEND: ${frontendUrl}`);
            console.log(`🗄️  DATABASE: SQLite`);
            console.log("--------------------------------------------------");
        });
        server.on("error", (err) => {
            if (err.code === "EADDRINUSE") {
                console.error(`❌ PORT CONFLICT: Port ${port} is occupied.`);
                console.error(`Fix: netstat -ano | findstr :${port} -> taskkill /PID <pid> /F`);
                process.exit(1);
            }
            else {
                console.error("❌ SERVER STARTUP ERROR:", err);
                process.exit(1);
            }
        });
    }
    catch (err) {
        console.error("❌ SQLite initialization failed:", err);
        process.exit(1);
    }
}
void main();
