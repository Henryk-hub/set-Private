import assert from "node:assert/strict";
import { afterEach, beforeEach, test } from "node:test";
import {
  MOCK_ASSESSMENT,
  MOCK_STATE_STORAGE_KEY,
  mockAssessmentService,
  reloadMockAssessmentFromStorageForTests,
  resetMockAssessmentForTests,
} from "../src/services/mockAssessment.ts";

const previousStorageDescriptor = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
let values;

function installStorage() {
  values = new Map();
  Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    value: {
      getItem(key) { return values.has(key) ? values.get(key) : null; },
      setItem(key, value) { values.set(key, String(value)); },
      removeItem(key) { values.delete(key); },
      clear() { values.clear(); },
    },
  });
}

function restoreStorage() {
  if (previousStorageDescriptor) {
    Object.defineProperty(globalThis, "localStorage", previousStorageDescriptor);
  } else {
    delete globalThis.localStorage;
  }
}

beforeEach(() => {
  installStorage();
  resetMockAssessmentForTests();
});

afterEach(() => {
  resetMockAssessmentForTests();
  restoreStorage();
});

test("mock profile and results survive a simulated page reload and deletion clears storage", async () => {
  await mockAssessmentService.saveProfile({ displayName: "Sam", ageBand: "16-17" });
  const result = await mockAssessmentService.submitAssessment({
    assessmentId: MOCK_ASSESSMENT.id,
    assessmentVersion: MOCK_ASSESSMENT.version,
    answers: MOCK_ASSESSMENT.questions.map(({ id }) => ({ questionId: id, value: 4 })),
  });

  const persisted = JSON.parse(values.get(MOCK_STATE_STORAGE_KEY));
  assert.equal(persisted.profile.displayName, "Sam");
  assert.deepEqual(persisted.results.map(({ id }) => id), [result.id]);

  reloadMockAssessmentFromStorageForTests();
  assert.equal((await mockAssessmentService.getProfile()).displayName, "Sam");
  assert.equal((await mockAssessmentService.getLatestResult()).id, result.id);
  assert.deepEqual((await mockAssessmentService.listResults()).map(({ id }) => id), [result.id]);

  assert.deepEqual(await mockAssessmentService.deleteMyData(), { deleted: true });
  assert.equal(values.has(MOCK_STATE_STORAGE_KEY), false);
  assert.equal(await mockAssessmentService.getProfile(), null);
  assert.deepEqual(await mockAssessmentService.listResults(), []);
});
