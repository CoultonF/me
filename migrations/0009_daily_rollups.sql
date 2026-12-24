-- One row per UTC day, so long ranges never read the raw rows. Kept current by src/lib/db/rollups.ts.
-- WITHOUT ROWID: a day costs one row read and one row written instead of two.
CREATE TABLE glucose_daily (
  date text PRIMARY KEY NOT NULL,
  count integer NOT NULL,
  sum real NOT NULL,
  min real NOT NULL,
  max real NOT NULL,
  low integer NOT NULL,
  normal integer NOT NULL,
  high integer NOT NULL,
  very_high integer NOT NULL,
  every_3rd text NOT NULL,
  every_4th text NOT NULL,
  every_17th text NOT NULL,
  every_52nd text NOT NULL
) WITHOUT ROWID;

CREATE TABLE insulin_daily (
  date text PRIMARY KEY NOT NULL,
  bolus_total real NOT NULL,
  basal_total real NOT NULL,
  bolus_count integer NOT NULL
) WITHOUT ROWID;

CREATE INDEX github_events_timestamp_idx ON github_events (timestamp);

-- Backfill. Safe to run again.
INSERT INTO glucose_daily
SELECT
  substr(timestamp, 1, 10),
  count(*),
  sum(value),
  min(value),
  max(value),
  sum(value < 3.9),
  sum(value >= 3.9 AND value <= 10.0),
  sum(value > 10.0 AND value <= 13.9),
  sum(value > 13.9),
  json_group_array(json_array(substr(timestamp, 12), value, trend) ORDER BY timestamp) FILTER (WHERE id % 3 = 0),
  json_group_array(json_array(substr(timestamp, 12), value, trend) ORDER BY timestamp) FILTER (WHERE id % 4 = 0),
  json_group_array(json_array(substr(timestamp, 12), value, trend) ORDER BY timestamp) FILTER (WHERE id % 17 = 0),
  json_group_array(json_array(substr(timestamp, 12), value, trend) ORDER BY timestamp) FILTER (WHERE id % 52 = 0)
FROM glucose_readings
WHERE true
GROUP BY 1
ON CONFLICT (date) DO UPDATE SET
  count = excluded.count,
  sum = excluded.sum,
  min = excluded.min,
  max = excluded.max,
  low = excluded.low,
  normal = excluded.normal,
  high = excluded.high,
  very_high = excluded.very_high,
  every_3rd = excluded.every_3rd,
  every_4th = excluded.every_4th,
  every_17th = excluded.every_17th,
  every_52nd = excluded.every_52nd;

INSERT INTO insulin_daily
SELECT
  substr(timestamp, 1, 10),
  coalesce(sum(CASE WHEN type = 'bolus' THEN units END), 0),
  coalesce(sum(CASE WHEN type = 'basal' THEN units * duration / 3600000.0 END), 0),
  sum(type = 'bolus')
FROM insulin_doses
WHERE true
GROUP BY 1
ON CONFLICT (date) DO UPDATE SET
  bolus_total = excluded.bolus_total,
  basal_total = excluded.basal_total,
  bolus_count = excluded.bolus_count;
