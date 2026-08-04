# Multi-tenancy

Tenant ID is taken from trusted authentication context, never DTO bodies. All included repository operations filter by tenant ID. Composite keys prevent cross-tenant numbering collisions.
