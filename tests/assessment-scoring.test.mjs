import assert from "node:assert/strict";
import test from "node:test";
import { INTEREST_DIMENSIONS } from "../src/types/assessment.ts";
import { recommendCategories, scoreAssessmentAnswers } from "../src/services/scoring.ts";

const assessment = {
  questions: INTEREST_DIMENSIONS.flatMap((dimension) => [
    { id: `${dimension}-a`, order: INTEREST_DIMENSIONS.indexOf(dimension) * 2 + 1, prompt: `${dimension} A`, dimension },
    { id: `${dimension}-b`, order: INTEREST_DIMENSIONS.indexOf(dimension) * 2 + 2, prompt: `${dimension} B`, dimension },
  ]),
};

test("averages answers by category and converts the average to a rounded 0–100 match", () => {
  const values = {
    realistic: [2, 3],
    investigative: [4, 5],
    artistic: [1, 3],
    social: [3, 4],
    enterprising: [2, 2],
    conventional: [1, 5],
  };
  const answers = assessment.questions.map((question) => ({
    questionId: question.id,
    value: values[question.dimension][question.id.endsWith("a") ? 0 : 1],
  }));

  const result = scoreAssessmentAnswers(assessment, [...answers].reverse());
  assert.deepEqual(result.scores.map(({ dimension, score }) => [dimension, score]), [
    ["investigative", 88],
    ["social", 63],
    ["conventional", 50],
    ["realistic", 38],
    ["artistic", 25],
    ["enterprising", 25],
  ]);
  assert.deepEqual(result.topDimensions, ["investigative", "social", "conventional"]);
  assert.equal(result.scores.find(({ dimension }) => dimension === "investigative").label, "Curious Thinker");
  assert.deepEqual(result.recommendations.map(({ dimension }) => dimension), result.topDimensions);
  assert.deepEqual(result.recommendations.map(({ label }) => label), ["Curious Thinker", "People Helper", "Organizer"]);
  assert.ok(result.recommendations.every(({ description }) => description.length > 0));
});

test("uses the contract dimension order for tied category matches", () => {
  const answers = assessment.questions.map(({ id }) => ({ questionId: id, value: 3 }));
  const result = scoreAssessmentAnswers(assessment, answers);

  assert.deepEqual(result.scores.map(({ dimension }) => dimension), INTEREST_DIMENSIONS);
  assert.deepEqual(result.scores.map(({ score }) => score), [50, 50, 50, 50, 50, 50]);
  assert.deepEqual(result.topDimensions, INTEREST_DIMENSIONS.slice(0, 3));
  assert.deepEqual(result.recommendations.map(({ dimension }) => dimension), INTEREST_DIMENSIONS.slice(0, 3));
});

test("rounds a 12.5 category match up to 13", () => {
  const answers = assessment.questions.map((question) => ({
    questionId: question.id,
    value: question.dimension === "artistic" ? (question.id.endsWith("a") ? 1 : 2) : 3,
  }));
  const result = scoreAssessmentAnswers(assessment, answers);

  assert.equal(result.scores.find(({ dimension }) => dimension === "artistic").score, 13);
});

test("recommendations rank independently and do not mutate supplied category matches", () => {
  const answers = assessment.questions.map(({ id }) => ({ questionId: id, value: 3 }));
  const scores = scoreAssessmentAnswers(assessment, answers).scores;
  const before = scores.map(({ dimension, score }) => [dimension, score]);
  const recommendations = recommendCategories([...scores].reverse());

  assert.deepEqual(recommendations.map(({ dimension }) => dimension), INTEREST_DIMENSIONS.slice(0, 3));
  assert.deepEqual(scores.map(({ dimension, score }) => [dimension, score]), before);
});

test("rejects missing or extra answers as incomplete", () => {
  const valid = assessment.questions.map(({ id }) => ({ questionId: id, value: 3 }));
  for (const answers of [valid.slice(1), [...valid, valid[0]], []]) {
    assert.throws(
      () => scoreAssessmentAnswers(assessment, answers),
      (error) => error.code === "ASSESSMENT_INCOMPLETE",
    );
  }
});

test("rejects duplicate, unknown, and out-of-range answers", () => {
  const valid = assessment.questions.map(({ id }) => ({ questionId: id, value: 3 }));
  const checkCode = (answers, code) => assert.throws(
    () => scoreAssessmentAnswers(assessment, answers),
    (error) => error.code === code,
  );

  checkCode([{ ...valid[0] }, ...valid.slice(1, -1), { ...valid[0] }], "VALIDATION_FAILED");
  checkCode([{ ...valid[0], questionId: "not-a-question" }, ...valid.slice(1)], "VALIDATION_FAILED");
  checkCode([{ ...valid[0], value: 6 }, ...valid.slice(1)], "VALIDATION_FAILED");
});

test("reports an invalid assessment configuration when a category has no questions", () => {
  const incompleteAssessment = {
    questions: assessment.questions.filter(({ dimension }) => dimension !== "enterprising"),
  };
  const answers = incompleteAssessment.questions.map(({ id }) => ({ questionId: id, value: 4 }));
  assert.throws(
    () => scoreAssessmentAnswers(incompleteAssessment, answers),
    (error) => error.code === "UNKNOWN",
  );
});

test("maps the minimum and maximum Likert answers to 0 and 100", () => {
  const allLowest = assessment.questions.map(({ id }) => ({ questionId: id, value: 1 }));
  const allHighest = assessment.questions.map(({ id }) => ({ questionId: id, value: 5 }));

  assert.ok(scoreAssessmentAnswers(assessment, allLowest).scores.every(({ score }) => score === 0));
  assert.ok(scoreAssessmentAnswers(assessment, allHighest).scores.every(({ score }) => score === 100));
});

