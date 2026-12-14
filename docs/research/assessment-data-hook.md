# Assessment data hook submission state

`useAssessmentData()` keeps the existing `submitAssessment(input): Promise<boolean>` call shape for existing consumers and exposes the full service response through `lastSubmitResult`.

- `isSubmitting` is true while one or more submit calls are pending.
- `lastSubmitResult` is `null` before a submit starts and then contains the full `ServiceResult<AssessmentResult>`.
- On success, the page can read `lastSubmitResult.data.id` and the result scores.
- On failure, the page can read `lastSubmitResult.error.code`, `message`, and optional `fieldErrors`.
- The `submitAssessment` boolean still reports success/failure, so current callers need not change.
- The hook ignores load, save, submit, and delete responses that arrive after unmount.

The Assessment page can disable its submit control while `isSubmitting` is true, then render field and service errors from `lastSubmitResult`.

## Verification status

Hook tests cover the pending flag, full result access, existing boolean return, and ignoring a submit response after unmount. They use `react-test-renderer`; Claude owns `package.json` and must add the matching React 19 `react-test-renderer` development dependency before the tests can run in the integrated app. The hook's strict TypeScript check was run in a local scratch mirror. The app lint command is unavailable in this backend-only checkout.
