import dns from "node:dns";
/**
 * `mongodb+srv://` triggers an SRV lookup. Some Windows networks/resolvers fail that step
 * before your traffic ever reaches Atlas — IP allowlist 0.0.0.0/0 does not help DNS.
 * Set MONGO_DNS_SERVERS=8.8.8.8,1.1.1.1 in .env to force public resolvers for Node only.
 */
export function applyMongoDnsFromEnv() {
    const raw = process.env.MONGO_DNS_SERVERS?.trim();
    if (!raw)
        return;
    const servers = raw.split(/[\s,]+/).filter(Boolean);
    if (servers.length === 0)
        return;
    try {
        dns.setServers(servers);
        console.info(`MongoDB SRV lookup using DNS: ${servers.join(", ")}`);
    }
    catch (e) {
        console.warn("MONGO_DNS_SERVERS ignored (invalid):", e);
    }
}
