import assert from "node:assert/strict";
import { act, createElement } from "react";
import TestRenderer from "react-test-renderer";
import { afterEach, beforeEach, test } from "node:test";
import { useAssessmentData } from "../src/hooks/useAssessmentData.ts";
import { MOCK_ASSESSMENT, resetMockAssessmentForTests } from "../src/services/mockAssessment.ts";

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

const delay = (milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds));

async function mountHook() {
  let current;
  let renderCount = 0;
  function Probe() {
    current = useAssessmentData();
    renderCount += 1;
    return null;
  }

  let renderer;
  await act(async () => {
    renderer = TestRenderer.create(createElement(Probe));
  });
  await act(async () => {
    await delay(700);
  });
  return {
    get current() { return current; },
    get renderCount() { return renderCount; },
    renderer,
  };
}

beforeEach(() => resetMockAssessmentForTests());
afterEach(() => resetMockAssessmentForTests());

test("exposes isSubmitting and the full service result while preserving the boolean submit return", async () => {
  const hook = await mountHook();
  assert.equal(hook.current.loading, false);
  assert.equal(hook.current.isSubmitting, false);
  assert.equal(hook.current.lastSubmitResult, null);

  await act(async () => {
    assert.equal(await hook.current.saveProfile({ displayName: "Test", ageBand: "16-17" }), true);
  });

  let pending;
  act(() => {
    pending = hook.current.submitAssessment({
      assessmentId: MOCK_ASSESSMENT.id,
      assessmentVersion: MOCK_ASSESSMENT.version,
      answers: MOCK_ASSESSMENT.questions.map(({ id }) => ({ questionId: id, value: 4 })),
    });
  });
  assert.equal(hook.current.isSubmitting, true);

  let submitted;
  await act(async () => {
    submitted = await pending;
  });
  assert.equal(submitted, true);
  assert.equal(hook.current.isSubmitting, false);
  assert.equal(hook.current.lastSubmitResult.ok, true);
  assert.ok(hook.current.lastSubmitResult.data.id);
  assert.equal(hook.current.result.id, hook.current.lastSubmitResult.data.id);

  act(() => hook.renderer.unmount());
});

test("ignores a submit response that resolves after unmount", async () => {
  const hook = await mountHook();
  await act(async () => {
    await hook.current.saveProfile({ ageBand: "16-17" });
  });

  let pending;
  act(() => {
    pending = hook.current.submitAssessment({
      assessmentId: MOCK_ASSESSMENT.id,
      assessmentVersion: MOCK_ASSESSMENT.version,
      answers: MOCK_ASSESSMENT.questions.map(({ id }) => ({ questionId: id, value: 3 })),
    });
  });
  assert.equal(hook.current.isSubmitting, true);

  act(() => hook.renderer.unmount());
  assert.equal(await pending, false);
  assert.ok(hook.renderCount > 0);
});
