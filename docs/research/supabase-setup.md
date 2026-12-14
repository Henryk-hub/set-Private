# Supabase test-project setup

Use a disposable Supabase project for these checks. Do not use production data. This guide does not store project keys or database passwords in the repository.

## 1. Create and configure the test project

1. Create a new Supabase project for testing and record its project reference.
2. In the Supabase Dashboard, open **Authentication → Sign In / Providers** and enable **Anonymous Sign-ins**.
3. Keep the project URL and publishable/anon key available only through the local process environment used for the test. Never use the `service_role` or secret key in the browser or client tests.

Anonymous users receive the `authenticated` Postgres role, so the project's authenticated-user RLS policies apply to them. Review the policies before enabling anonymous sign-ins. See [Supabase Anonymous Sign-ins](https://supabase.com/docs/guides/auth/auth-anonymous).

## 2. Apply the migrations to the test project

Run from the repository root on the branch being tested. If the checkout has no Supabase CLI config yet, initialize a local config first with `supabase init`; do not put credentials in that config.

```powershell
supabase login
supabase link <TEST_PROJECT_REF>
supabase db push --dry-run --remote=<TEST_PROJECT_REF>
```

Check the displayed target and pending migration list. Continue only when it names the disposable test project. Then apply the migrations:

```powershell
supabase db push --remote=<TEST_PROJECT_REF>
```

The CLI may request the test project's database password interactively. Do not put it in a command, file, commit, or chat message. The CLI's `--remote` flag can select a project ref explicitly; consult the current [Supabase CLI `db push` reference](https://supabase.com/docs/reference/cli/supabase-db-remote) if the installed CLI version reports different options.

## 3. Exercise the assessment service

The frontend app must be present in the checkout for this step. From its app root, set the test URL and public anon key only in the current PowerShell process, then start the app:

```powershell
$env:VITE_SUPABASE_URL = "https://<TEST_PROJECT_REF>.supabase.co"
$env:VITE_SUPABASE_ANON_KEY = "<TEST_PROJECT_PUBLISHABLE_OR_ANON_KEY>"
npm run dev
```

Do not save these values to `.env`, `.env.local`, or another file. In a fresh browser profile, verify each service call:

1. `ensureSession()` creates one anonymous user and returns its user ID.
2. `saveProfile({ displayName: "Test", ageBand: "16-17" })` saves a profile with only the allowed profile fields.
3. `getActiveAssessment()` returns `assess-interests-v1`, version 1, and questions `q01` through `q12` in order.
4. `submitAssessment()` with one value from 1 to 5 for each question returns six ordered scores and the top three dimensions.
5. `getLatestResult()` returns that submission.
6. `listResults()` includes it and returns newest first.
7. `deleteMyData()` removes the profile and cascaded assessment rows; the anonymous Auth user remains for v0.1.

Record the exact outcome for each call and any safe error code. Do not record access tokens, keys, or passwords. After testing, remove test data or delete the disposable project.

## 4. Current verification status

The migration seed was applied and compared with the mock fixture in a local in-memory PostgreSQL emulator. The steps above have **not** been run against a Supabase project yet. The app is not present in this repository branch, so the service-call checks also require the frontend app to be integrated or an approved runnable test harness to be provided.

## References

- [Supabase Anonymous Sign-ins](https://supabase.com/docs/guides/auth/auth-anonymous)
- [Supabase CLI `db push`](https://supabase.com/docs/reference/cli/supabase-db-remote)

