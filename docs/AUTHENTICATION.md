# Authentication

Authentication uses email/password login with Argon2 verification, short-lived JWT access cookies, hashed rotating refresh sessions, reuse detection, logout/logout-all, password reset token architecture, login throttling, and a non-HTTP-only double-submit CSRF cookie. Identity and tenant context come from the validated access token plus a server-side user lookup; caller-supplied identity headers are not used.
