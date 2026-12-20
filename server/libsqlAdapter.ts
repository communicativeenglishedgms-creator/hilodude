// @libsql/client adapter implementing the shared DbClient interface.
// Works identically on Vercel serverless (Turso libsql:// / https://) and local dev (file:./data/dev.db).

import type { Client, InArgs, InValue } from '@libsql/client';
import type { DbClient, DbPreparedStatement } from './dbTypes.js';

interface InternalStmt extends DbPreparedStatement {
  _sql: string;
  _args: InValue[];
}

function normalizeArg(v: unknown): InValue {
  if (v === undefined || v === null) return null;
  if (typeof v === 'boolean') return v ? 1 : 0;
  if (typeof v === 'string' || typeof v === 'number' || typeof v === 'bigint') return v;
  if (v instanceof Uint8Array || v instanceof ArrayBuffer) return v;
  return String(v);
}

export function wrapLibsqlClient(client: Client): DbClient {
  const makeStmt = (sql: string, args: InValue[] = []): InternalStmt => ({
    _sql: sql,
    _args: args,
    bind(...values: unknown[]) {
      return makeStmt(sql, values.map(normalizeArg));
    },
    async first<T = Record<string, unknown>>() {
      const rs = await client.execute({ sql, args: args as InArgs });
      const row = rs.rows[0];
      if (!row) return null;
      return { ...row } as unknown as T;
    },
    async all<T = Record<string, unknown>>() {
      const rs = await client.execute({ sql, args: args as InArgs });
      return {
        results: rs.rows.map((r) => ({ ...r }) as unknown as T),
      };
    },
    async run() {
      await client.execute({ sql, args: args as InArgs });
      return { success: true };
    },
  });

  return {
    prepare(query: string) {
      return makeStmt(query);
    },
    async batch(statements: DbPreparedStatement[]) {
      const list = statements.map((s) => {
        const st = s as InternalStmt;
        return { sql: st._sql, args: (st._args || []) as InArgs };
      });
      await client.batch(list, 'write');
      return list.map(() => ({ success: true }));
    },
  };
}

let cachedUrl = '';
let cachedToken = '';
let cachedDb: DbClient | null = null;

export async function getLibsqlDb(url: string, authToken?: string): Promise<DbClient> {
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
