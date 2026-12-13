import { z } from "zod";

export const AgeBandSchema = z.enum(["13-15", "16-17", "18-19"]);
export type AgeBand = z.infer<typeof AgeBandSchema>;

export const INTEREST_DIMENSIONS = [
  "realistic",
  "investigative",
  "artistic",
  "social",
  "enterprising",
  "conventional",
] as const;

/** Order is the deterministic tie-break order for scores. */
export const InterestDimensionSchema = z.enum(INTEREST_DIMENSIONS);
export type InterestDimension = z.infer<typeof InterestDimensionSchema>;

/** The contract models categories as RIASEC interest dimensions. */
export const CategorySchema = InterestDimensionSchema;
export type Category = InterestDimension;

export const LikertValueSchema = z.union([
  z.literal(1),
  z.literal(2),
  z.literal(3),
  z.literal(4),
  z.literal(5),
]);
export type LikertValue = z.infer<typeof LikertValueSchema>;

export const ProfileSchema = z
  .object({
    id: z.string().min(1),
    displayName: z.string().trim().min(1).max(24).nullable(),
    ageBand: AgeBandSchema,
    createdAt: z.string().datetime({ offset: true }),
  })
  .strict();
export type Profile = z.infer<typeof ProfileSchema>;

const ProfileInputDisplayNameSchema = z
  .union([
    z.string().trim().max(24).transform((value) => value || null),
    z.null(),
  ])
  .optional();

export const ProfileInputSchema = z
  .object({
    displayName: ProfileInputDisplayNameSchema,
    ageBand: AgeBandSchema,
  })
  .strict();
export type ProfileInput = z.infer<typeof ProfileInputSchema>;

export const AssessmentQuestionSchema = z
  .object({
    id: z.string().min(1),
    order: z.number().int().positive(),
    prompt: z.string().trim().min(1),
    dimension: InterestDimensionSchema,
  })
  .strict();
export type AssessmentQuestion = z.infer<typeof AssessmentQuestionSchema>;

/** Short alias for consumers that call assessment questions simply questions. */
export const QuestionSchema = AssessmentQuestionSchema;
export type Question = AssessmentQuestion;

export const AssessmentSchema = z
  .object({
    id: z.string().min(1),
    version: z.number().int().positive(),
    title: z.string().trim().min(1),
    description: z.string().trim().min(1),
    scaleLabels: z
      .object({
        1: z.string().trim().min(1),
        2: z.string().trim().min(1),
        3: z.string().trim().min(1),
        4: z.string().trim().min(1),
        5: z.string().trim().min(1),
      })
      .strict(),
    questions: z.array(AssessmentQuestionSchema).min(1),
  })
  .strict()
  .superRefine(({ questions }, context) => {
    const ids = new Set<string>();
    let previousOrder = 0;

    questions.forEach((question, index) => {
      if (ids.has(question.id)) {
        context.addIssue({
          code: "custom",
          path: ["questions", index, "id"],
          message: "Question ids must be unique within an assessment.",
        });
      }
      ids.add(question.id);

      if (question.order <= previousOrder) {
        context.addIssue({
          code: "custom",
          path: ["questions", index, "order"],
          message: "Questions must be sorted by ascending order.",
        });
      }
      previousOrder = question.order;
    });
  });
export type Assessment = z.infer<typeof AssessmentSchema>;

export const AnswerInputSchema = z
  .object({
    questionId: z.string().min(1),
    value: LikertValueSchema,
  })
  .strict();
export type AnswerInput = z.infer<typeof AnswerInputSchema>;

/** Answer contains only the question id and selected Likert value; ownership comes from the session. */
export const AnswerSchema = AnswerInputSchema;
export type Answer = AnswerInput;

export const SubmitAssessmentInputSchema = z
  .object({
    assessmentId: z.string().min(1),
    assessmentVersion: z.number().int().positive(),
    answers: z.array(AnswerInputSchema).min(1),
  })
  .strict()
  .superRefine(({ answers }, context) => {
    const questionIds = new Set<string>();
    answers.forEach((answer, index) => {
      if (questionIds.has(answer.questionId)) {
        context.addIssue({
          code: "custom",
          path: ["answers", index, "questionId"],
          message: "Provide one answer per question; duplicate question ids are not allowed.",
        });
      }
      questionIds.add(answer.questionId);
    });
  });
export type SubmitAssessmentInput = z.infer<typeof SubmitAssessmentInputSchema>;

export const DimensionScoreSchema = z
  .object({
    dimension: InterestDimensionSchema,
    score: z.number().int().min(0).max(100),
    label: z.string().trim().min(1),
    description: z.string().trim().min(1),
  })
  .strict();
export type DimensionScore = z.infer<typeof DimensionScoreSchema>;

/**
 * v0.1 has descriptive interest guidance, not career/course recommendations.
 * Keep this alias aligned with the contract's DimensionScore shape.
 */
export const RecommendationSchema = DimensionScoreSchema;
export type Recommendation = DimensionScore;

export const AssessmentResultSchema = z
  .object({
    id: z.string().min(1),
    assessmentId: z.string().min(1),
    assessmentVersion: z.number().int().positive(),
    completedAt: z.string().datetime({ offset: true }),
    scores: z.array(DimensionScoreSchema).length(INTEREST_DIMENSIONS.length),
    topDimensions: z.tuple([
      InterestDimensionSchema,
      InterestDimensionSchema,
      InterestDimensionSchema,
    ]),
  })
  .strict()
  .superRefine(({ scores, topDimensions }, context) => {
    const seen = new Set<InterestDimension>();
    scores.forEach((score, index) => {
      if (seen.has(score.dimension)) {
        context.addIssue({
          code: "custom",
          path: ["scores", index, "dimension"],
          message: "Each interest dimension must appear once.",
        });
      }
      seen.add(score.dimension);

      if (index > 0) {
        const previous = scores[index - 1];
        if (
          score.score > previous.score ||
          (score.score === previous.score &&
            INTEREST_DIMENSIONS.indexOf(previous.dimension) >
              INTEREST_DIMENSIONS.indexOf(score.dimension))
        ) {
          context.addIssue({
            code: "custom",
            path: ["scores", index],
            message: "Scores must be descending, using the contract dimension order to break ties.",
          });
        }
      }
    });

    const expectedTop = [...scores]
      .sort(
        (left, right) =>
          right.score - left.score ||
          INTEREST_DIMENSIONS.indexOf(left.dimension) -
            INTEREST_DIMENSIONS.indexOf(right.dimension),
      )
      .slice(0, 3)
      .map(({ dimension }) => dimension);

    if (expectedTop.some((dimension, index) => dimension !== topDimensions[index])) {
      context.addIssue({
        code: "custom",
        path: ["topDimensions"],
        message: "topDimensions must be the first three dimensions in score order.",
      });
    }
  });
export type AssessmentResult = z.infer<typeof AssessmentResultSchema>;

export const ResultSchema = AssessmentResultSchema;
export type Result = AssessmentResult;

export const ServiceErrorCodeSchema = z.enum([
  "UNAUTHENTICATED",
  "PROFILE_REQUIRED",
  "VALIDATION_FAILED",
  "ASSESSMENT_INCOMPLETE",
  "ASSESSMENT_VERSION_MISMATCH",
  "NOT_FOUND",
  "RATE_LIMITED",
  "NETWORK",
  "UNKNOWN",
]);
export type ServiceErrorCode = z.infer<typeof ServiceErrorCodeSchema>;

export const ServiceErrorSchema = z
  .object({
    code: ServiceErrorCodeSchema,
    message: z.string().trim().min(1),
    fieldErrors: z.record(z.string(), z.string()).optional(),
  })
  .strict();
export type ServiceError = z.infer<typeof ServiceErrorSchema>;

export const createServiceResultSchema = <T extends z.ZodType>(dataSchema: T) =>
  z.discriminatedUnion("ok", [
    z.object({ ok: z.literal(true), data: dataSchema }).strict(),
    z.object({ ok: z.literal(false), error: ServiceErrorSchema }).strict(),
  ]);

export type ServiceResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: ServiceError };

