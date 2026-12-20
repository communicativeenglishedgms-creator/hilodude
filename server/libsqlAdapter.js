// @libsql/client adapter implementing the shared DbClient interface.
// Works identically on Vercel serverless (Turso libsql:// / https://) and local dev (file:./data/dev.db).
function normalizeArg(v) {
    if (v === undefined || v === null)
        return null;
    if (typeof v === 'boolean')
        return v ? 1 : 0;
    if (typeof v === 'string' || typeof v === 'number' || typeof v === 'bigint')
        return v;
    if (v instanceof Uint8Array || v instanceof ArrayBuffer)
        return v;
    return String(v);
}
export function wrapLibsqlClient(client) {
    const makeStmt = (sql, args = []) => ({
        _sql: sql,
        _args: args,
        bind(...values) {
            return makeStmt(sql, values.map(normalizeArg));
        },
        async first() {
            const rs = await client.execute({ sql, args: args });
            const row = rs.rows[0];
            if (!row)
                return null;
            return { ...row };
        },
        async all() {
            const rs = await client.execute({ sql, args: args });
            return {
                results: rs.rows.map((r) => ({ ...r })),
            };
        },
        async run() {
            await client.execute({ sql, args: args });
            return { success: true };
        },
    });
    return {
        prepare(query) {
            return makeStmt(query);
        },
        async batch(statements) {
            const list = statements.map((s) => {
                const st = s;
                return { sql: st._sql, args: (st._args || []) };
            });
            await client.batch(list, 'write');
            return list.map(() => ({ success: true }));
        },
    };
}
let cachedUrl = '';
let cachedToken = '';
let cachedDb = null;
export async function getLibsqlDb(url, authToken) {
    const cleanUrl = url.trim();
    const cleanToken = (authToken || '').trim();
    if (cachedDb && cachedUrl === cleanUrl && cachedToken === cleanToken) {
        return cachedDb;
    }
    const mod = await import('@libsql/client');
    if (typeof mod.createClient !== 'function') {
        throw new Error('@libsql/client createClient export is unavailable');
    }
    const client = mod.createClient({
        url: cleanUrl,
        authToken: cleanToken || undefined,
    });
    cachedUrl = cleanUrl;
    cachedToken = cleanToken;
    cachedDb = wrapLibsqlClient(client);
    return cachedDb;
}
