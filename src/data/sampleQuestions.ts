import { AssessmentSchema } from "../types/assessment.ts";
import type { AssessmentQuestion } from "../types/assessment.ts";

export const SAMPLE_QUESTION_CATEGORIES = [
  "Technology",
  "Finance",
  "Skills",
  "Hobbies",
  "Talents",
] as const;

export type SampleQuestionCategory = (typeof SAMPLE_QUESTION_CATEGORIES)[number];

/** Each topic is represented by a contract-valid RIASEC question. */
export const sampleQuestionsByCategory = {
  Technology: {
    id: "sample-technology",
    order: 1,
    prompt: "When an app or device is not working, how much would you enjoy testing ideas to find out why?",
    dimension: "investigative",
  },
  Finance: {
    id: "sample-finance",
    order: 2,
    prompt: "How much would you enjoy comparing costs and organizing a simple budget for a project?",
    dimension: "conventional",
  },
  Skills: {
    id: "sample-skills",
    order: 3,
    prompt: "How much would you enjoy practicing a hands-on skill until you can make or repair something?",
    dimension: "realistic",
  },
  Hobbies: {
    id: "sample-hobbies",
    order: 4,
    prompt: "How much would you enjoy designing or making something creative in your free time?",
    dimension: "artistic",
  },
  Talents: {
    id: "sample-talents",
    order: 5,
    prompt: "How much would you enjoy using something you are good at to teach or help someone else?",
    dimension: "social",
  },
} satisfies Record<SampleQuestionCategory, AssessmentQuestion>;

/** Parsing the complete sample also checks uniqueness and ascending question order. */
export const sampleAssessment = AssessmentSchema.parse({
  id: "sample-interest-discovery",
  version: 1,
  title: "Explore your interests",
  description: "There are no right or wrong answers. Choose how much each activity sounds like you.",
  scaleLabels: {
    1: "Not for me",
    2: "Probably not",
    3: "Not sure",
    4: "Sounds good",
    5: "Love it",
  },
  questions: Object.values(sampleQuestionsByCategory),
});

export const sampleQuestions = sampleAssessment.questions;

