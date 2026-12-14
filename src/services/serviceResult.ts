import type { ServiceError, ServiceErrorCode, ServiceResult } from "../types/assessment.ts";

export class ServiceFault extends Error {
  readonly code: ServiceErrorCode;
  readonly fieldErrors?: Record<string, string>;

  constructor(
    code: ServiceErrorCode,
    message: string,
    fieldErrors?: Record<string, string>,
  ) {
    super(message);
    this.name = "ServiceFault";
    this.code = code;
    this.fieldErrors = fieldErrors;
  }
}

export const success = <T>(data: T): ServiceResult<T> => ({ ok: true, data });

export const failure = <T = never>(error: ServiceError): ServiceResult<T> => ({
  ok: false,
  error,
});

export function toServiceError(error: unknown): ServiceError {
  if (error instanceof ServiceFault) {
    return {
      code: error.code,
      message: error.message,
      ...(error.fieldErrors ? { fieldErrors: error.fieldErrors } : {}),
    };
  }

  const message = error instanceof Error ? error.message : "";
  if (message.includes("PROFILE_REQUIRED")) {
    return { code: "PROFILE_REQUIRED", message: "Please finish your profile before starting." };
  }
  if (message.includes("ASSESSMENT_INCOMPLETE")) {
    return { code: "ASSESSMENT_INCOMPLETE", message: "Please answer every question before submitting." };
  }
  if (message.includes("VALIDATION_FAILED")) {
    return { code: "VALIDATION_FAILED", message: "Please check your answers and try again." };
  }
  if (message.includes("ASSESSMENT_VERSION_MISMATCH")) {
    return { code: "ASSESSMENT_VERSION_MISMATCH", message: "This assessment has changed. Reload it and try again." };
  }
  if (message.includes("NOT_FOUND")) {
    return { code: "NOT_FOUND", message: "We could not find that assessment. Please try again later." };
  }
  if (message.includes("UNAUTHENTICATED")) {
    return { code: "UNAUTHENTICATED", message: "Your session could not be started. Please try again." };
  }
  if (message.includes("RATE_LIMITED")) {
    return { code: "RATE_LIMITED", message: "Please wait a little before submitting again." };
  }

  return { code: "NETWORK", message: "We could not reach the service. Check your connection and try again." };
}

export async function runService<T>(operation: () => Promise<T>): Promise<ServiceResult<T>> {
  try {
    return success(await operation());
  } catch (error) {
    return failure(toServiceError(error));
  }
}

