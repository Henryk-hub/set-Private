# Supabase test-project setup

Use a disposable Supabase project for these checks. Do not use production data. This guide does not store project keys or database passwords in the repository.

## 1. Create and configure the test project

1. Create a new Supabase project for testing and record its project reference.
2. In the Supabase Dashboard, open **Authentication → Sign In / Providers** and enable **Anonymous Sign-ins**.
3. Keep the project URL and publishable/anon key available only through the local process environment used for the test. Never use the `service_role` or secret key in the browser or client tests.

Anonymous users receive the `authenticated` Postgres role, so authenticated-user RLS policies apply to them. Review the policies before enabling anonymous sign-ins. Supabase also warns that anonymous sign-ins can be abused to create unwanted Auth users and recommends CAPTCHA protection; its Auth rate limits are another safeguard. CAPTCHA on Auth sign-in does not replace the app's separate rate limit on assessment submissions. See [Supabase Anonymous Sign-ins](https://supabase.com/docs/guides/auth/auth-anonymous), [Supabase CAPTCHA Protection](https://supabase.com/docs/guides/auth/auth-captcha), and [Supabase Auth Rate Limits](https://supabase.com/docs/guides/auth/rate-limits).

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

## 3. Exercise the assessment service in Vite

The browser services read `import.meta.env`, so run the smoke page through the Vite development server. Plain Node does not load these Vite environment values. The frontend app and its dependencies must be integrated in this checkout first.

In a PowerShell process at the app root, set only the test project's URL and public anon/publishable key, then start Vite:

```powershell
$env:VITE_SUPABASE_URL = "https://<TEST_PROJECT_REF>.supabase.co"
$env:VITE_SUPABASE_ANON_KEY = "<TEST_PROJECT_PUBLISHABLE_OR_ANON_KEY>"
npm run dev
```

Do not save these values to `.env`, `.env.local`, or another file. In a fresh browser profile, open the Vite URL followed by `/tests/supabase-smoke.html` (for example, `http://localhost:5173/tests/supabase-smoke.html`) and select **Run all checks**.

The page calls the service layer and reports pass/fail for:

1. `ensureSession()` creates an anonymous user.
2. `saveProfile()` saves only the smoke-test display name and age band.
3. `getActiveAssessment()` returns `assess-interests-v1`, version 1, and `q01` through `q12` in order.
4. `submitAssessment()` stores a complete set of valid answers and returns six scores plus the top three dimensions.
5. `getLatestResult()` returns that submission.
6. `listResults()` includes it as the newest result.
7. `deleteMyData()` removes the profile; the page then checks that the profile and cascaded result data are gone.

Use only a fresh browser profile in the disposable project. The page shows safe service error codes, never prints keys, tokens or user IDs, and attempts cleanup if a check fails. The current service does not pass a CAPTCHA token to anonymous sign-in, so CAPTCHA-protected sign-in is not covered by this smoke page; leave CAPTCHA off only in this isolated test project. Before public launch, evaluate and implement CAPTCHA or another suitable abuse control for anonymous sign-ins. The anonymous Auth user remains for v0.1; delete the disposable project or clean up test Auth users after verification.

## 4. Current verification status

The migration seed was applied and compared with the mock fixture in a local in-memory PostgreSQL emulator. The Vite smoke page and the remote migration/service checks have **not** been run against a Supabase project. The smoke page requires the frontend app to be integrated into this repository and started with its normal Vite setup.

## References

- [Supabase Anonymous Sign-ins](https://supabase.com/docs/guides/auth/auth-anonymous)
- [Supabase CAPTCHA Protection](https://supabase.com/docs/guides/auth/auth-captcha)
- [Supabase Auth Rate Limits](https://supabase.com/docs/guides/auth/rate-limits)
- [Supabase CLI `db push`](https://supabase.com/docs/reference/cli/supabase-db-remote)
