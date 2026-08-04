# Codex decisions

- Browser authentication uses HTTP-only cookies. Tenant, user, branch, and permission headers are not trusted.
- Access tokens are short-lived JWTs; refresh tokens are hashed in `Session` and rotated on refresh. Reuse revokes the session family.
- Normal tenant endpoints derive tenant scope from the authenticated user. Branch filters are applied from the user's branch unless the user has an explicit all-branches permission.
- Payment recording creates a `PENDING` payment. Only a finance-authorized verification endpoint can move it to `VERIFIED`.
- Prisma `Decimal` values are used for authoritative money calculations; API responses serialize them as strings.
- The core workflow is implemented in focused NestJS modules. Deferred integrations use explicit extension points rather than fake success responses.
