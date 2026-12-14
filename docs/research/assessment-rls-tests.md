# Assessment RLS integration test

The opt-in `tests/rls.integration.test.mjs` checks owner isolation and client write restrictions against a disposable Supabase project after all migrations are applied.

## Run against a disposable project

Enable anonymous sign-ins in the test project. In PowerShell at the repository root, set the URL and public anon/publishable key only for the current process and run the focused test:

```powershell
$env:SUPABASE_TEST_URL = "https://<TEST_PROJECT_REF>.supabase.co"
$env:SUPABASE_TEST_ANON_KEY = "<TEST_PROJECT_PUBLISHABLE_OR_ANON_KEY>"
node --test tests/rls.integration.test.mjs
```

Do not use production or save credentials in `.env`, `.env.local`, or another file. The test creates two distinct anonymous users and minimal profiles. It checks that User B cannot read, update or delete User A's profile, assessment answers, result, or scores. It also verifies direct browser inserts into `assessment_results` and `result_dimension_scores` return Postgres permission code `42501`, then deletes User A's profile and checks that their result rows, answers and scores have cascaded away.

If environment values are missing, Node marks the test **skipped**. A skipped test does not verify RLS; confirm the TAP output reports a pass. The test deletes profile data for both users, but anonymous Auth users remain for v0.1. Remove test users from the disposable project or delete the project after testing.

## Verification status

The test's no-credentials path has been run locally and is correctly skipped. The two-user RLS test has not been run against Supabase. It should be run only on the disposable project.

## References

- [Supabase Row Level Security](https://supabase.com/docs/guides/database/postgres/row-level-security)
- [Supabase Anonymous Sign-ins](https://supabase.com/docs/guides/auth/auth-anonymous)
