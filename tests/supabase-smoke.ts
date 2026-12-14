import {
  deleteMyData,
  ensureSession,
  getActiveAssessment,
  getLatestResult,
  getProfile,
  isMockMode,
  listResults,
  saveProfile,
  submitAssessment,
} from "../src/services/index.ts";
import type {
  Assessment,
  AssessmentResult,
  Profile,
  ServiceResult,
} from "../src/types/assessment.ts";

type SmokeEnv = {
  VITE_SUPABASE_URL?: string;
  VITE_SUPABASE_ANON_KEY?: string;
};
const env = (import.meta as ImportMeta & { env?: SmokeEnv }).env ?? {};
const button = document.querySelector<HTMLButtonElement>("#run-checks");
const results = document.querySelector<HTMLOListElement>("#check-results");
const summary = document.querySelector<HTMLElement>("#summary");

if (!button || !results || !summary) {
  throw new Error("Supabase smoke-check page is missing its status elements.");
}

function record(label: string, detail: string): void {
  const item = document.createElement("li");
  item.textContent = `${label}: ${detail}`;
  results.append(item);
}

function unwrap<T>(result: ServiceResult<T>): T {
  if (!result.ok) throw new Error(result.error.code);
  return result.data;
}

async function check<T>(label: string, operation: () => Promise<T>): Promise<T> {
  try {
    const value = await operation();
    record(label, "PASS");
    return value;
  } catch (error) {
    const code = error instanceof Error ? error.message : "UNKNOWN";
    record(label, `FAIL (${code})`);
    throw error;
  }
}

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

button.addEventListener("click", async () => {
  button.disabled = true;
  results.replaceChildren();
  summary.textContent = "Running checks…";

  if (!env.VITE_SUPABASE_URL?.trim() || !env.VITE_SUPABASE_ANON_KEY?.trim()) {
    record("Configuration", "FAIL (VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY must be set in the Vite process)");
    summary.textContent = "Checks stopped. Start Vite with test-project credentials set in the process environment.";
    button.disabled = false;
    return;
  }

  if (isMockMode()) {
    record("Configuration", "FAIL (service selected mock mode)");
    summary.textContent = "Checks stopped. Supabase configuration was not detected by the service.";
    button.disabled = false;
    return;
  }

  record("Configuration", "PASS (Supabase mode; credentials were not displayed)");
  let profileCreated = false;
  let cleanupDone = false;

  try {
    await check("Anonymous session", async () => {
      const session = unwrap(await ensureSession());
      assert(session.userId.length > 0, "UNAUTHENTICATED");
    });

    const profile: Profile = await check("Save minimal profile", async () => {
      const saved = unwrap(await saveProfile({ displayName: "Smoke test", ageBand: "16-17" }));
      assert(saved.displayName === "Smoke test" && saved.ageBand === "16-17", "PROFILE_MISMATCH");
      profileCreated = true;
      return saved;
    });

    const assessment: Assessment = await check("Load active assessment", async () => {
      const loaded = unwrap(await getActiveAssessment());
      assert(loaded.id === "assess-interests-v1" && loaded.version === 1, "ASSESSMENT_MISMATCH");
      assert(
        loaded.questions.map(({ id }) => id).join(",") ===
          Array.from({ length: 12 }, (_, index) => `q${String(index + 1).padStart(2, "0")}`).join(","),
        "QUESTION_ORDER_MISMATCH",
      );
      return loaded;
    });

    const submitted: AssessmentResult = await check("Submit assessment", async () => {
      const answers = assessment.questions.map((question, index) => ({
        questionId: question.id,
        value: ((index * 3) % 5) + 1 as 1 | 2 | 3 | 4 | 5,
      }));
      const result = unwrap(await submitAssessment({
        assessmentId: assessment.id,
        assessmentVersion: assessment.version,
        answers,
      }));
      assert(result.scores.length === 6 && result.topDimensions.length === 3, "SCORE_SHAPE_MISMATCH");
      assert(result.scores.every(({ score }) => Number.isInteger(score) && score >= 0 && score <= 100), "SCORE_VALUE_INVALID");
      return result;
    });

    await check("Read latest result", async () => {
      const latest = unwrap(await getLatestResult());
      assert(latest?.id === submitted.id, "LATEST_RESULT_MISMATCH");
    });

    await check("List results newest first", async () => {
      const listed = unwrap(await listResults());
      assert(listed[0]?.id === submitted.id, "RESULT_LIST_MISMATCH");
    });

    await check("Delete test data", async () => {
      unwrap(await deleteMyData());
      cleanupDone = true;
      const [profileAfterDelete, latestAfterDelete, resultsAfterDelete] = await Promise.all([
        getProfile(),
        getLatestResult(),
        listResults(),
      ]);
      assert(unwrap(profileAfterDelete) === null, "PROFILE_REMAINS_AFTER_DELETE");
      assert(unwrap(latestAfterDelete) === null, "RESULT_REMAINS_AFTER_DELETE");
      assert(unwrap(resultsAfterDelete).length === 0, "RESULTS_REMAIN_AFTER_DELETE");
    });

    summary.textContent = `All checks passed for age band ${profile.ageBand}. The anonymous Auth user remains for v0.1; no session identifiers or credentials were displayed.`;
  } catch {
    summary.textContent = "A check failed. See the safe service error code above. Test data cleanup will be attempted.";
    if (profileCreated && !cleanupDone) {
      try {
        unwrap(await deleteMyData());
        record("Failure cleanup", "PASS");
      } catch {
        record("Failure cleanup", "FAIL (manual cleanup may be needed in the disposable project)");
      }
    }
  } finally {
    button.disabled = false;
  }
});
