export type ResourceErrorInfo = {
  endpoint: string;
  url?: string;
  method?: string;
};

export class ResourcePolicyError extends Error {
  endpoint: string;
  url?: string;
  method?: string;

  constructor(message: string, info: ResourceErrorInfo) {
    super(message);
    this.name = "ResourcePolicyError";
    this.endpoint = info.endpoint;
    this.url = info.url;
    this.method = info.method;
  }
}

export class ResourceHttpError extends Error {
  endpoint: string;
  url: string;
  method: string;
  status: number;
  statusText: string;
  bodyPreview: string;

  constructor({
    endpoint,
    url,
    method,
    status,
    statusText,
    bodyPreview,
  }: ResourceErrorInfo & {
    url: string;
    method: string;
    status: number;
    statusText: string;
    bodyPreview: string;
  }) {
    super(`${method} ${url} returned ${status} ${statusText || "HTTP Error"}`);
    this.name = "ResourceHttpError";
    this.endpoint = endpoint;
    this.url = url;
    this.method = method;
    this.status = status;
    this.statusText = statusText;
    this.bodyPreview = bodyPreview;
  }
}

export class ResourceNetworkError extends Error {
  endpoint: string;
  url: string;
  method: string;
  cause: unknown;

  constructor(message: string, info: ResourceErrorInfo & { url: string; method: string; cause: unknown }) {
    super(message);
    this.name = "ResourceNetworkError";
    this.endpoint = info.endpoint;
    this.url = info.url;
    this.method = info.method;
    this.cause = info.cause;
  }
}

export class ResourceTimeoutError extends Error {
  endpoint: string;
  url: string;
  method: string;
  timeoutMs: number;

  constructor(info: ResourceErrorInfo & { url: string; method: string; timeoutMs: number }) {
    super(`${info.method} ${info.url} timed out after ${info.timeoutMs}ms`);
    this.name = "ResourceTimeoutError";
    this.endpoint = info.endpoint;
    this.url = info.url;
    this.method = info.method;
    this.timeoutMs = info.timeoutMs;
  }
}

export class ResourceAbortError extends Error {
  endpoint: string;
  url: string;
  method: string;

  constructor(info: ResourceErrorInfo & { url: string; method: string }) {
    super(`${info.method} ${info.url} was aborted`);
    this.name = "ResourceAbortError";
    this.endpoint = info.endpoint;
    this.url = info.url;
    this.method = info.method;
  }
}

export class ResourceValidationError extends Error {
  endpoint: string;
  url: string;
  method: string;
  validationError: string;

  constructor(info: ResourceErrorInfo & { url: string; method: string; validationError: string }) {
    super(`Resource response validation failed: ${info.validationError}`);
    this.name = "ResourceValidationError";
    this.endpoint = info.endpoint;
    this.url = info.url;
    this.method = info.method;
    this.validationError = info.validationError;
  }
}
