import { readFile } from 'node:fs/promises';
import { neon } from '@neondatabase/serverless';

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) throw new Error('DATABASE_URL is required. Load the ignored .env.local file.');

try {
  const migration = await readFile(new URL('../db/migrations/0001_booking_postgres.sql', import.meta.url), 'utf8');
  const statements = migration.split(/^-- statement-breakpoint\s*$/m).map(text => text.trim()).filter(Boolean);
  const sql = neon(databaseUrl);
  await sql.transaction(statements.map(statement => sql.query(statement)), { isolationLevel: 'ReadCommitted' });
  console.log(`PostgreSQL migration applied successfully (${statements.length} statements).`);
} catch (error) {
  // Driver errors can contain connection details; log only the SQLSTATE.
  const code = error && typeof error === 'object' && 'code' in error ? String(error.code) : 'unknown';
  console.error(`PostgreSQL migration failed (code ${code}).`);
  process.exitCode = 1;
}
