import { getTableColumns, getTableName, sql } from 'drizzle-orm';
import type { SQLiteColumn, SQLiteTable } from 'drizzle-orm/sqlite-core';

/**
 * Settings for `onConflictDoUpdate` that take every value from the incoming row and write nothing when all are equal.
 * `set` leaves out the key, because assigning an indexed column costs another row written for its index.
 */
export function replaceIfChanged(table: SQLiteTable, ...key: [SQLiteColumn, ...SQLiteColumn[]]) {
  const columns = Object.entries(getTableColumns(table)).filter(([, c]) => !c.primary && !key.includes(c));
  return {
    target: key,
    set: Object.fromEntries(columns.map(([property, c]) => [property, sql.raw(`excluded."${c.name}"`)])),
    setWhere: sql.raw(
      columns.map(([, c]) => `"${getTableName(table)}"."${c.name}" is not excluded."${c.name}"`).join(' or '),
    ),
  };
}
