/**
 * Run from repo root: pnpm db:ping
 * Loads .env from artifacts/api-server (run with cwd = api-server via npm script).
 */
import "dotenv/config";
import mongoose from "mongoose";
import { applyMongoDnsFromEnv } from "../src/db/applyMongoDns.js";

function explain(err: unknown): void {
  const msg = err instanceof Error ? err.message : String(err);
  const code = err && typeof err === "object" && "code" in err ? String((err as { code?: string }).code) : "";

  if (/querySrv|ENOTFOUND|ECONNREFUSED/i.test(msg) || code === "ECONNREFUSED") {
    console.error(`
Atlas IP access (0.0.0.0/0) only applies AFTER DNS resolves the cluster.
Your error happens during SRV DNS lookup — Atlas never sees the connection yet.

Try (pick one):
  1) In artifacts/api-server/.env add:
       MONGO_DNS_SERVERS=8.8.8.8,1.1.1.1
     Then run: pnpm db:ping
  2) Windows: Settings → Network → DNS → use automatic or set 8.8.8.8 / 1.1.1.1
  3) Disable VPN / try phone hotspot to confirm DNS/firewall
  4) In Atlas → Connect: copy the non-SRV "mongodb://host1,host2,..." string if offered — avoids SRV
`);
  }

  if (/bad auth|authentication failed|MongoServerError.*code: 18/i.test(msg)) {
    console.error(`Check Database Access user/password and that the password is URL-encoded in MONGO_URI if it has special characters.`);
  }
}

async function main(): Promise<void> {
  const uri = process.env.MONGO_URI?.trim();
  if (!uri) {
    console.error("Missing MONGO_URI in artifacts/api-server/.env");
    process.exit(1);
  }

  applyMongoDnsFromEnv();

  await mongoose.connect(uri);
  console.log("MongoDB OK — database:", mongoose.connection.name);
  await mongoose.disconnect();
}

main().catch((err: unknown) => {
  console.error(err);
  explain(err);
  process.exit(1);
});
