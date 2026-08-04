# Authorization

Roles store explicit permissions. `AuthGuard` derives tenant/branch/role context from the authenticated user, `PermissionGuard` enforces endpoint permissions, and query services apply tenant scope plus branch scope. Platform-style all-branch access is explicit through permissions rather than a client header.
