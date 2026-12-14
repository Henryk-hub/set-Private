import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import { MOCK_ASSESSMENT } from "../src/services/mockAssessment.ts";
import { scoreAssessmentAnswers } from "../src/services/scoring.ts";

const contractSampleAnswers = [
  { questionId: "q01", value: 2 },
  { questionId: "q02", value: 4 },
  { questionId: "q03", value: 5 },
  { questionId: "q04", value: 5 },
  { questionId: "q05", value: 3 },
  { questionId: "q06", value: 2 },
  { questionId: "q07", value: 1 },
  { questionId: "q08", value: 5 },
  { questionId: "q09", value: 5 },
  { questionId: "q10", value: 4 },
  { questionId: "q11", value: 3 },
  { questionId: "q12", value: 3 },
];

test("contract sample answers produce the corrected expected RIASEC result", () => {
  const result = scoreAssessmentAnswers(MOCK_ASSESSMENT, contractSampleAnswers);
  assert.deepEqual(
    result.scores.map(({ dimension, score }) => [dimension, score]),
    [
      ["artistic", 100],
      ["investigative", 88],
      ["social", 88],
      ["enterprising", 50],
      ["conventional", 38],
      ["realistic", 13],
    ],
  );
  assert.deepEqual(result.topDimensions, ["artistic", "investigative", "social"]);
});

test("seed question ids, prompts, order and dimensions match the canonical mock fixture", async () => {
  const seedSql = await readFile(
    new URL("../supabase/migrations/20261214000300_seed_interest_assessment.sql", import.meta.url),
    "utf8",
  );
  const rows = [...seedSql.matchAll(
    /\('assess-interests-v1',\s*1,\s*'([^']+)',\s*(\d+),\s*'((?:[^']|'')*)',\s*'([^']+)'\)/g,
  )].map(([, id, order, escapedPrompt, dimension]) => ({
    id,
    order: Number(order),
    prompt: escapedPrompt.replaceAll("''", "'"),
    dimension,
  }));

  assert.deepEqual(rows, MOCK_ASSESSMENT.questions);
});
