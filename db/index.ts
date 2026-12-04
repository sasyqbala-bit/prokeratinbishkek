import { neon, type NeonQueryFunction } from '@neondatabase/serverless';
import { drizzle } from 'drizzle-orm/neon-http';
import * as schema from './schema';

let sql: NeonQueryFunction<false, false> | undefined;

// Next.js evaluates route modules at build time, before runtime secrets are used.
export function getSql() {
  if (!sql) {
    const connectionString = process.env.DATABASE_URL;
    if (!connectionString) throw new Error('Database not configured');
    sql = neon(connectionString);
  }
  return sql;
}

export function getDb() {
  return drizzle(getSql(), { schema });
}
