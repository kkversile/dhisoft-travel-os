-- Local development database only. Run this file while connected to the postgres database.
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'dhisoft_travel_user') THEN
    CREATE ROLE dhisoft_travel_user LOGIN PASSWORD 'DhisoftTravelLocal2026!';
  ELSE
    ALTER ROLE dhisoft_travel_user WITH LOGIN PASSWORD 'DhisoftTravelLocal2026!';
  END IF;
END
$$;
SELECT 'CREATE DATABASE dhisoft_travel_os OWNER dhisoft_travel_user'
WHERE NOT EXISTS (SELECT 1 FROM pg_database WHERE datname = 'dhisoft_travel_os')\gexec
ALTER ROLE dhisoft_travel_user SET search_path TO public;
GRANT ALL PRIVILEGES ON DATABASE dhisoft_travel_os TO dhisoft_travel_user;
