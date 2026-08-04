# Codex blockers

## PostgreSQL administrator credential

PostgreSQL 17 is installed and the `postgresql-x64-17` Windows service is running. The server uses SCRAM authentication and the administrator password is not available in this workspace; `postgres` and the requested application role both reject the attempted credentials. No authentication bypass was introduced.

Run the following from an administrator-authenticated PowerShell session to finish database setup:

```powershell
$env:POSTGRES_ADMIN_USER = 'postgres'
.\scripts\windows\setup-postgresql.ps1
```

The setup script creates `dhisoft_travel_user` and `dhisoft_travel_os`, applies the committed migration, and seeds the local accounts.
