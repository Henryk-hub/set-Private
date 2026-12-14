import assert from "node:assert/strict";
import { afterEach, beforeEach, test } from "node:test";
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
} from "../src/services/assessment.ts";
import { resetMockAssessmentForTests } from "../src/services/mockAssessment.ts";

beforeEach(() => resetMockAssessmentForTests());
afterEach(() => resetMockAssessmentForTests());

async function dataOf(result) {
  assert.equal(result.ok, true, result.ok ? undefined : result.error.message);
  return result.data;
}

test("uses sample mode when either Supabase environment variable is missing", () => {
  assert.equal(isMockMode(), true);
});

test("creates the mock session, loads sample assessment and saves only minimal profile fields", async () => {
  assert.deepEqual(await dataOf(await ensureSession()), { userId: "mock-user-1" });
  assert.equal(await dataOf(await getProfile()), null);
  const assessment = await dataOf(await getActiveAssessment());
  assert.equal(assessment.id, "assess-interests-v1");
  assert.equal(assessment.questions.length, 12);
  assert.deepEqual(assessment.questions.map(({ id }) => id), Array.from({ length: 12 }, (_, index) => `q${String(index + 1).padStart(2, "0")}`));
  assert.deepEqual(Object.keys(assessment.questions[0]).sort(), ["dimension", "id", "order", "prompt"]);

  const profile = await dataOf(await saveProfile({ displayName: "  Sam  ", ageBand: "16-17" }));
  assert.deepEqual(Object.keys(profile).sort(), ["ageBand", "createdAt", "displayName", "id"]);
  assert.equal(profile.displayName, "Sam");
  assert.equal(profile.ageBand, "16-17");
});

test("rejects an invalid profile as a service result without throwing", async () => {
  const result = await saveProfile({ displayName: "A name that is much too long for the nickname field", ageBand: "16-17" });
  assert.equal(result.ok, false);
  if (!result.ok) assert.equal(result.error.code, "VALIDATION_FAILED");
});

test("requires a profile and a complete valid response before saving results", async () => {
  const assessment = await dataOf(await getActiveAssessment());
  const answers = assessment.questions.map(({ id }) => ({ questionId: id, value: 5 }));
  const noProfile = await submitAssessment({ assessmentId: assessment.id, assessmentVersion: assessment.version, answers });
  assert.equal(noProfile.ok, false);
  if (!noProfile.ok) assert.equal(noProfile.error.code, "PROFILE_REQUIRED");

  await dataOf(await saveProfile({ ageBand: "13-15" }));
  const incomplete = await submitAssessment({ assessmentId: assessment.id, assessmentVersion: assessment.version, answers: answers.slice(1) });
  assert.equal(incomplete.ok, false);
  if (!incomplete.ok) assert.equal(incomplete.error.code, "ASSESSMENT_INCOMPLETE");

  const unknownQuestion = await submitAssessment({ assessmentId: assessment.id, assessmentVersion: assessment.version, answers: [{ ...answers[0], questionId: "unknown" }, ...answers.slice(1)] });
  assert.equal(unknownQuestion.ok, false);
  if (!unknownQuestion.ok) assert.equal(unknownQuestion.error.code, "VALIDATION_FAILED");

  const invalidValue = await submitAssessment({ assessmentId: assessment.id, assessmentVersion: assessment.version, answers: answers.map((answer, index) => index ? answer : { ...answer, value: 7 }) });
  assert.equal(invalidValue.ok, false);
  if (!invalidValue.ok) assert.equal(invalidValue.error.code, "VALIDATION_FAILED");
});

test("scores all six dimensions, sorts ties deterministically, supports retakes and deletes user data", async () => {
  const assessment = await dataOf(await getActiveAssessment());
  await dataOf(await saveProfile({ ageBand: "18-19" }));
  const highAnswers = assessment.questions.map(({ id }) => ({ questionId: id, value: 1 }));
  const realisticQuestionIds = new Set(["q01", "q07"]);
  const answers = highAnswers.map((answer) => realisticQuestionIds.has(answer.questionId) ? { ...answer, value: 5 } : answer);

  const result = await dataOf(await submitAssessment({ assessmentId: assessment.id, assessmentVersion: assessment.version, answers }));
  assert.equal(result.scores.length, 6);
  assert.equal(result.scores[0].dimension, "realistic");
  assert.equal(result.scores[0].score, 100);
  assert.deepEqual(result.topDimensions, ["realistic", "investigative", "artistic"]);
  assert.equal((await dataOf(await getLatestResult())).id, result.id);
  const second = await dataOf(await submitAssessment({ assessmentId: assessment.id, assessmentVersion: assessment.version, answers: highAnswers }));
  assert.equal((await dataOf(await listResults())).length, 2);
  assert.equal((await dataOf(await getLatestResult())).id, second.id);

  assert.deepEqual(await dataOf(await deleteMyData()), { deleted: true });
  assert.equal(await dataOf(await getProfile()), null);
  assert.equal(await dataOf(await getLatestResult()), null);
  assert.deepEqual(await dataOf(await listResults()), []);
});

