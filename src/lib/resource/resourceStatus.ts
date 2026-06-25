import type { DataStatus } from "../dataState";
import {
  ResourceAbortError,
  ResourceHttpError,
  ResourceNetworkError,
  ResourcePolicyError,
  ResourceTimeoutError,
  ResourceValidationError,
} from "./resourceErrors";

export const getResourceErrorStatus = (error: unknown): DataStatus => {
  if (error instanceof ResourceAbortError) return "aborted";
  if (error instanceof ResourceTimeoutError) return "timeout";
  if (error instanceof ResourceValidationError) return "validationError";
  if (error instanceof ResourcePolicyError) return "error";
  if (error instanceof ResourceNetworkError) return "networkError";

  if (error instanceof ResourceHttpError) {
    if (error.status === 401) return "unauthorized";
    if (error.status === 403) return "forbidden";
    if (error.status === 404) return "notFound";
    if (error.status >= 500) return "serverError";
    return "error";
  }

  return "error";
};
