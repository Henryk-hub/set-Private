import { AssessmentSchema, ProfileInputSchema, SubmitAssessmentInputSchema } from "../types/assessment.ts";
import type {
  Assessment,
  AssessmentResult,
  Profile,
  ProfileInput,
  SubmitAssessmentInput,
} from "../types/assessment.ts";
import { sampleAssessment } from "../data/sampleQuestions.ts";
import { ServiceFault } from "./serviceResult.ts";

const sampleAssessmentWithCoverage: Assessment = AssessmentSchema.parse({
  ...sampleAssessment,
  questions: [
    ...sampleAssessment.questions,
    { id: "sample-enterprising-1", order: 6, prompt: "How much would you enjoy starting a small project or business?", dimension: "enterprising" },
    { id: "sample-realistic-2", order: 7, prompt: "How much would you enjoy working outdoors with tools or machines?", dimension: "realistic" },
    { id: "sample-investigative-2", order: 8, prompt: "How much would you enjoy solving a science or logic puzzle?", dimension: "investigative" },
    { id: "sample-artistic-2", order: 9, prompt: "How much would you enjoy writing a story or making a video?", dimension: "artistic" },
    { id: "sample-social-2", order: 10, prompt: "How much would you enjoy teaching or coaching someone?", dimension: "social" },
    { id: "sample-enterprising-2", order: 11, prompt: "How much would you enjoy persuading a group to try an idea you believe in?", dimension: "enterprising" },
    { id: "sample-conventional-2", order: 12, prompt: "How much would you enjoy keeping track of plans, numbers, or schedules?", dimension: "conventional" },
  ],
});

const DIMENSION_DETAILS = {
  realistic: { label: "Hands-on Builder", description: "You like practical work: tools, machines, outdoors." },
  investigative: { label: "Curious Thinker", description: "You like asking why and digging into how things work." },
  artistic: { label: "Creative Maker", description: "You like turning ideas into something people can see, hear or read." },
  social: { label: "People Helper", description: "You enjoy supporting, teaching and working with others." },
  enterprising: { label: "Idea Starter", description: "You like leading, pitching and getting projects going." },
  conventional: { label: "Organizer", description: "You like order, clear plans and getting the details right." },
} as const;

const MOCK_USER_ID = "mock-user-1";
let profile: Profile | null = null;
let results: AssessmentResult[] = [];
let nextResultId = 1;

const delay = () => new Promise<void>((resolve) => setTimeout(resolve, 150));

export const mockAssessmentService = {
  async ensureSession(): Promise<{ userId: string }> {
    await delay();
    return { userId: MOCK_USER_ID };
  },

  async getProfile(): Promise<Profile | null> {
    await delay();
    return profile;
  },

  async saveProfile(input: ProfileInput): Promise<Profile> {
    await delay();
    const parsed = ProfileInputSchema.parse(input);
    profile = {
      id: MOCK_USER_ID,
      displayName: parsed.displayName ?? null,
      ageBand: parsed.ageBand,
      createdAt: profile?.createdAt ?? new Date().toISOString(),
    };
    return profile;
  },

  async getActiveAssessment(): Promise<Assessment> {
    await delay();
    return sampleAssessmentWithCoverage;
  },

  async submitAssessment(input: SubmitAssessmentInput): Promise<AssessmentResult> {
    await delay();
    const parsed = SubmitAssessmentInputSchema.parse(input);
    if (!profile) throw new ServiceFault("PROFILE_REQUIRED", "Please finish your profile before starting.");
    if (parsed.assessmentId !== sampleAssessmentWithCoverage.id || parsed.assessmentVersion !== sampleAssessmentWithCoverage.version) {
      throw new ServiceFault("ASSESSMENT_VERSION_MISMATCH", "This assessment has changed. Reload it and try again.");
    }

    const questions = sampleAssessmentWithCoverage.questions;
    const expectedIds = new Set(questions.map(({ id }) => id));
    if (parsed.answers.length !== questions.length) {
      throw new ServiceFault("ASSESSMENT_INCOMPLETE", "Please answer every question before submitting.");
    }
    if (parsed.answers.some(({ questionId }) => !expectedIds.has(questionId))) {
      throw new ServiceFault("VALIDATION_FAILED", "Please check your answers and try again.");
    }

    const answerByQuestion = new Map(parsed.answers.map(({ questionId, value }) => [questionId, value]));
    const grouped = new Map<string, number[]>();
    for (const question of questions) {
      const values = grouped.get(question.dimension) ?? [];
      values.push(answerByQuestion.get(question.id)!);
      grouped.set(question.dimension, values);
    }

    const scores = (Object.keys(DIMENSION_DETAILS) as (keyof typeof DIMENSION_DETAILS)[])
      .map((dimension) => {
        const values = grouped.get(dimension) ?? [];
        const average = values.reduce((sum, value) => sum + value, 0) / values.length;
        const score = Math.round(((average - 1) / 4) * 100);
        return { dimension, score, ...DIMENSION_DETAILS[dimension] };
      })
      .sort((left, right) => right.score - left.score ||
        ["realistic", "investigative", "artistic", "social", "enterprising", "conventional"].indexOf(left.dimension) -
        ["realistic", "investigative", "artistic", "social", "enterprising", "conventional"].indexOf(right.dimension));

    const result: AssessmentResult = {
      id: `result-mock-${nextResultId++}`,
      assessmentId: parsed.assessmentId,
      assessmentVersion: parsed.assessmentVersion,
      completedAt: new Date().toISOString(),
      scores,
      topDimensions: scores.slice(0, 3).map(({ dimension }) => dimension) as AssessmentResult["topDimensions"],
    };
    results = [result, ...results];
    return result;
  },

  async getLatestResult(): Promise<AssessmentResult | null> {
    await delay();
    return results[0] ?? null;
  },

  async listResults(): Promise<AssessmentResult[]> {
    await delay();
    return [...results];
  },

  async deleteMyData(): Promise<{ deleted: true }> {
    await delay();
    profile = null;
    results = [];
    return { deleted: true };
  },
};

export function resetMockAssessmentForTests(): void {
  profile = null;
  results = [];
  nextResultId = 1;
}

