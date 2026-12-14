# Assessment submission cooldown

The fourth migration adds a database cooldown so each user can create at most one assessment result every 30 seconds. The check runs before a result insert, serializes concurrent submissions by locking that user's profile row, and returns `RATE_LIMITED` when the user submits again inside the window. The service layer maps that database error to the contract's `RATE_LIMITED` result.

## Verify on a disposable Supabase project

Apply all migrations, including `20261214000400_submission_cooldown.sql`, to a disposable test project. In PowerShell at the repository root, set the test URL and public anon/publishable key only in the current process:

```powershell
$env:SUPABASE_TEST_URL = "https://<TEST_PROJECT_REF>.supabase.co"
$env:SUPABASE_TEST_ANON_KEY = "<TEST_PROJECT_PUBLISHABLE_OR_ANON_KEY>"
node --test tests/rate-limit.integration.test.mjs
```

Do not use production or store credentials in a file. A passing integration test creates an anonymous user, submits once, confirms an immediate second RPC call returns `RATE_LIMITED`, checks the service error mapping, and deletes the test profile and its cascaded assessment data. The anonymous Auth user remains for v0.1; clean it up from the disposable project or delete the project after testing.

If either environment value is missing, Node skips the integration test; a skipped test is not a verified result.

## Verification status

The new migration was applied to local in-memory PostgreSQL. The first RPC submission succeeded and a rapid second submission returned `RATE_LIMITED`. The unit test for the service error mapping passed. The opt-in Supabase integration test has not run against a live test project.

## References

- [Supabase Anonymous Sign-ins](https://supabase.com/docs/guides/auth/auth-anonymous)
- [Supabase Auth Rate Limits](https://supabase.com/docs/guides/auth/rate-limits)
