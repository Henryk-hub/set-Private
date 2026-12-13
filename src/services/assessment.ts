import {
  ProfileInputSchema,
  SubmitAssessmentInputSchema,
  type Assessment,
  type AssessmentResult,
  type Profile,
  type ProfileInput,
  type ServiceError,
  type ServiceResult,
  type SubmitAssessmentInput,
} from "../types/assessment.ts";
import { mockAssessmentService } from "./mockAssessment.ts";
import { runService } from "./serviceResult.ts";
import { isMockMode } from "./supabaseClient.ts";
import { supabaseAssessmentService } from "./supabaseAssessment.ts";

export { isMockMode };

const backend = () => isMockMode() ? mockAssessmentService : supabaseAssessmentService;

function validationError(error: { issues: Array<{ path: PropertyKey[]; message: string }> }): ServiceError {
  const fieldErrors: Record<string, string> = {};
  for (const issue of error.issues) fieldErrors[String(issue.path[0] ?? "input")] = issue.message;
  return {
    code: "VALIDATION_FAILED",
    message: "Please check your answers and try again.",
    fieldErrors,
  };
}

export function ensureSession(): Promise<ServiceResult<{ userId: string }>> {
  return runService(() => backend().ensureSession());
}

export function getProfile(): Promise<ServiceResult<Profile | null>> {
  return runService(() => backend().getProfile());
}

export function saveProfile(input: ProfileInput): Promise<ServiceResult<Profile>> {
  const parsed = ProfileInputSchema.safeParse(input);
  if (!parsed.success) return Promise.resolve({ ok: false, error: validationError(parsed.error) });
  const normalized = { ...parsed.data, displayName: parsed.data.displayName ?? null };
  return runService(() => backend().saveProfile(normalized));
}

export function getActiveAssessment(): Promise<ServiceResult<Assessment>> {
  return runService(() => backend().getActiveAssessment());
}

export function submitAssessment(input: SubmitAssessmentInput): Promise<ServiceResult<AssessmentResult>> {
  const parsed = SubmitAssessmentInputSchema.safeParse(input);
  if (!parsed.success) return Promise.resolve({ ok: false, error: validationError(parsed.error) });
  return runService(() => backend().submitAssessment(parsed.data));
}

export function getLatestResult(): Promise<ServiceResult<AssessmentResult | null>> {
  return runService(() => backend().getLatestResult());
}

export function listResults(): Promise<ServiceResult<AssessmentResult[]>> {
  return runService(() => backend().listResults());
}

export function deleteMyData(): Promise<ServiceResult<{ deleted: true }>> {
  return runService(() => backend().deleteMyData());
}

