-- Run in the Supabase SQL Editor to enable live updates for public tables.
-- Re-run this script after adding new public tables.

DO $$
DECLARE
  app_table RECORD;
BEGIN
  FOR app_table IN
    SELECT tables.schemaname, tables.tablename
    FROM pg_tables AS tables
    WHERE tables.schemaname = 'public'
      AND NOT EXISTS (
        SELECT 1
        FROM pg_publication_tables AS published
        WHERE published.pubname = 'supabase_realtime'
          AND published.schemaname = tables.schemaname
          AND published.tablename = tables.tablename
      )
  LOOP
    EXECUTE format(
      'ALTER PUBLICATION supabase_realtime ADD TABLE %I.%I',
      app_table.schemaname,
      app_table.tablename
    );
  END LOOP;
END
$$;
