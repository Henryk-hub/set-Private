import { INTEREST_DIMENSIONS, LikertValueSchema } from "../types/assessment.ts";
import type {
  AnswerInput,
  Assessment,
  AssessmentResult,
  DimensionScore,
} from "../types/assessment.ts";
import { ServiceFault } from "./serviceResult.ts";

const DIMENSION_DETAILS = {
  realistic: { label: "Hands-on Builder", description: "You like practical work: tools, machines, outdoors." },
  investigative: { label: "Curious Thinker", description: "You like asking why and digging into how things work." },
  artistic: { label: "Creative Maker", description: "You like turning ideas into something people can see, hear or read." },
  social: { label: "People Helper", description: "You enjoy supporting, teaching and working with others." },
  enterprising: { label: "Idea Starter", description: "You like leading, pitching and getting projects going." },
  conventional: { label: "Organizer", description: "You like order, clear plans and getting the details right." },
} as const;

export interface CategoryMatches {
  /** One 0–100 DimensionScore for every RIASEC category, sorted best match first. */
  scores: DimensionScore[];
  /** Teen-friendly descriptions for the three strongest category matches. */
  recommendations: DimensionScore[];
  topDimensions: AssessmentResult["topDimensions"];
}

/** Select the three strongest interest-category recommendations without mutating input. */
export function recommendCategories(scores: readonly DimensionScore[]): DimensionScore[] {
  return [...scores]
    .sort((left, right) =>
      right.score - left.score ||
      INTEREST_DIMENSIONS.indexOf(left.dimension) - INTEREST_DIMENSIONS.indexOf(right.dimension),
    )
    .slice(0, 3);
}

/**
 * Convert each 1–5 answer to a 0–100 category match by RIASEC dimension.
 * Every active dimension must have at least one question. Ties use the
 * contract's INTEREST_DIMENSIONS order.
 */
export function scoreAssessmentAnswers(
  assessment: Pick<Assessment, "questions">,
  answers: readonly AnswerInput[],
): CategoryMatches {
  const questions = assessment.questions;
  const questionById = new Map(questions.map((question) => [question.id, question]));
  const answerById = new Map<string, number>();

  if (answers.length !== questions.length) {
    throw new ServiceFault("ASSESSMENT_INCOMPLETE", "Please answer every question before submitting.");
  }

  for (const answer of answers) {
    if (!LikertValueSchema.safeParse(answer.value).success || !questionById.has(answer.questionId) || answerById.has(answer.questionId)) {
      throw new ServiceFault("VALIDATION_FAILED", "Please check your answers and try again.");
    }
    answerById.set(answer.questionId, answer.value);
  }

  const valuesByDimension = new Map<string, number[]>();
  for (const question of questions) {
    const value = answerById.get(question.id);
    if (value === undefined) {
      throw new ServiceFault("ASSESSMENT_INCOMPLETE", "Please answer every question before submitting.");
    }
    const values = valuesByDimension.get(question.dimension) ?? [];
    values.push(value);
    valuesByDimension.set(question.dimension, values);
  }

  const missingDimension = INTEREST_DIMENSIONS.find((dimension) => !valuesByDimension.has(dimension));
  if (missingDimension) {
    throw new ServiceFault("UNKNOWN", "This assessment is not ready yet. Please try again later.");
  }

  const scores = INTEREST_DIMENSIONS.map((dimension) => {
    const values = valuesByDimension.get(dimension)!;
    const average = values.reduce((sum, value) => sum + value, 0) / values.length;
    const score = Math.round(((average - 1) / 4) * 100);
    return { dimension, score, ...DIMENSION_DETAILS[dimension] };
  }).sort((left, right) =>
    right.score - left.score ||
    INTEREST_DIMENSIONS.indexOf(left.dimension) - INTEREST_DIMENSIONS.indexOf(right.dimension),
  );
  const recommendations = recommendCategories(scores);

  return {
    scores,
    recommendations,
    topDimensions: recommendations.map(({ dimension }) => dimension) as CategoryMatches["topDimensions"],
  };
}

