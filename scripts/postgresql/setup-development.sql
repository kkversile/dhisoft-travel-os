-- Local development database only. Run this file while connected to the postgres database.
SELECT format('CREATE ROLE dhisoft_travel_user LOGIN PASSWORD %L', 'DhisoftTravelLocal2026!')
WHERE NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'dhisoft_travel_user')\gexec
SELECT 'CREATE DATABASE dhisoft_travel_os OWNER dhisoft_travel_user'
WHERE NOT EXISTS (SELECT 1 FROM pg_database WHERE datname = 'dhisoft_travel_os')\gexec
ALTER ROLE dhisoft_travel_user SET search_path TO public;
GRANT ALL PRIVILEGES ON DATABASE dhisoft_travel_os TO dhisoft_travel_user;
