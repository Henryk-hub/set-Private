# SQL and TypeScript scoring parity

This opt-in integration test compares the Postgres `submit_assessment` function with the pure TypeScript `scoreAssessmentAnswers` function for the same canonical assessment and answer vector.

## Run against a disposable Supabase project

Apply the repository migrations to a disposable project first, and enable anonymous sign-ins. Do not use production. In PowerShell at the repository root, set only the test project's URL and public anon/publishable key in the current process:

```powershell
$env:SUPABASE_TEST_URL = "https://<TEST_PROJECT_REF>.supabase.co"
$env:SUPABASE_TEST_ANON_KEY = "<TEST_PROJECT_PUBLISHABLE_OR_ANON_KEY>"
node --test tests/scoring-parity.integration.test.mjs
```

Do not save these values to `.env`, `.env.local`, or another file. The test uses the public client key, signs in anonymously, inserts one minimal test profile, runs the same answers through SQL and TypeScript, then deletes that profile so its result, answers, and scores cascade away. The anonymous Auth user remains for v0.1; remove it from the disposable project or delete the project after testing.

The fixture includes all 12 canonical questions and asserts these half-point cases:

- realistic: 12.5 → 13
- investigative: 62.5 → 63
- artistic: 87.5 → 88

It also compares all six dimension scores from SQL against the TypeScript scorer and confirms the database question ids, order, and dimensions match the canonical mock fixture.

If either environment variable is absent, Node marks the test **skipped**. A skipped test is not a parity result; confirm the TAP output shows the test passed. The repository's TypeScript imports require a Node release with native type stripping; the test was exercised locally on Node v24.15.0. See the [Node.js TypeScript support documentation](https://nodejs.org/api/typescript.html).

## Verification status

The integration test has not been run against Supabase. A local in-memory PostgreSQL run applied the three migrations and compared the RPC scores with the TypeScript scorer; all six matched, including the three half-point cases above. The live test remains pending on a disposable Supabase project.

## References

- [Supabase Anonymous Sign-ins](https://supabase.com/docs/guides/auth/auth-anonymous)
- [Node.js TypeScript support](https://nodejs.org/api/typescript.html)
