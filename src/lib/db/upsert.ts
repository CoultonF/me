import { getTableColumns, getTableName, sql, type SQL } from 'drizzle-orm';
import type { SQLiteTable } from 'drizzle-orm/sqlite-core';

/** `set` for an upsert that takes every value except the key from the incoming row. */
export function incoming(table: SQLiteTable): Record<string, SQL> {
  return Object.fromEntries(
    Object.entries(getTableColumns(table))
      .filter(([, column]) => !column.primary)
      .map(([key, column]) => [key, sql.raw(`excluded."${column.name}"`)]),
  );
}

/**
 * `setWhere` for an upsert that skips rows whose data did not change: true when any column except the key and
 * `updated_at` differs from the incoming row. `IS NOT` treats nulls as equal.
 * Plain text built once per table, because assembling it for every row is slow enough to matter for the CPU limit.
 */
export function dataDiffers(table: SQLiteTable): SQL {
  const dataColumns = Object.values(getTableColumns(table)).filter((c) => !c.primary && c.name !== 'updated_at');
  return sql.raw(
    dataColumns.map((c) => `"${getTableName(table)}"."${c.name}" is not excluded."${c.name}"`).join(' or '),
  );
}
