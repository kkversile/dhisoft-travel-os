# Payment workflow

Payment recording is server-side, Decimal-based and idempotent. Live Razorpay/Cashfree/Stripe adapters and signed webhook controllers are deferred.
Manual payment requests are created as `PENDING`. Only a permission-protected finance verification endpoint updates booking paid/outstanding totals and records the verifier in the audit log. Idempotency keys prevent duplicate payment records.
