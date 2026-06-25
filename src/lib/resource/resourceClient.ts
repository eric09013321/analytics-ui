import {
  ResourceAbortError,
  ResourceHttpError,
  ResourceNetworkError,
  ResourcePolicyError,
  ResourceTimeoutError,
  ResourceValidationError,
} from "./resourceErrors";

export type ResourceValidator<TData> = (value: unknown) => string | false | null | undefined;

export type ResourceRetryPolicy = {
  retries?: number;
  baseDelayMs?: number;
  maxDelayMs?: number;
  retryStatuses?: number[];
};

export type ResourceCachePolicy = {
  ttlMs?: number;
  key?: string;
};

export type ResourceClientConfig = {
  baseUrl?: string | URL;
  allowedProtocols?: string[];
  timeoutMs?: number;
  retry?: ResourceRetryPolicy | false;
  cache?: ResourceCachePolicy | false;
  fetchImpl?: typeof fetch;
  headers?: HeadersInit;
};

export type ResourceRequestOptions<TData> = {
  method?: string;
  headers?: HeadersInit;
  body?: BodyInit | null;
  signal?: AbortSignal;
  timeoutMs?: number;
  retry?: ResourceRetryPolicy | false;
  cache?: ResourceCachePolicy | false;
  validate?: ResourceValidator<TData>;
};

export type ResourceClient = {
  getJson: <TData = unknown>(
    endpoint: string | URL,
    options?: ResourceRequestOptions<TData>
  ) => Promise<TData>;
  clearCache: (key?: string) => void;
};

type CacheEntry = {
  expiresAt: number;
  data: unknown;
};

const DEFAULT_ALLOWED_PROTOCOLS = ["http:", "https:"];
const DEFAULT_TIMEOUT_MS = 10_000;
const DEFAULT_RETRY_POLICY: Required<ResourceRetryPolicy> = {
  retries: 1,
  baseDelayMs: 250,
  maxDelayMs: 2_000,
  retryStatuses: [408, 429, 500, 502, 503, 504],
};
const MAX_BODY_PREVIEW_LENGTH = 600;

const wait = (delayMs: number) =>
  new Promise((resolve) => {
    globalThis.setTimeout(resolve, delayMs);
  });

const getBrowserBaseUrl = (): string | undefined => {
  if (typeof globalThis.location === "undefined") return undefined;
  return globalThis.location.href;
};

const mergeHeaders = (baseHeaders?: HeadersInit, requestHeaders?: HeadersInit): Headers => {
  const headers = new Headers(baseHeaders);
  new Headers(requestHeaders).forEach((value, key) => {
    headers.set(key, value);
  });
  return headers;
};

const resolveResourceUrl = ({
  endpoint,
  baseUrl,
  allowedProtocols,
}: {
  endpoint: string | URL;
  baseUrl?: string | URL;
  allowedProtocols: string[];
}): URL => {
  const endpointText = endpoint.toString();
  const resolvedBaseUrl = baseUrl?.toString() || getBrowserBaseUrl();

  let url: URL;
  try {
    url = resolvedBaseUrl ? new URL(endpointText, resolvedBaseUrl) : new URL(endpointText);
  } catch {
    throw new ResourcePolicyError("Resource endpoint must be absolute or configured with baseUrl", {
      endpoint: endpointText,
    });
  }

  if (!allowedProtocols.includes(url.protocol)) {
    throw new ResourcePolicyError(`Resource protocol "${url.protocol}" is not allowed`, {
      endpoint: endpointText,
      url: url.toString(),
    });
  }

  return url;
};

const normalizeRetryPolicy = (
  clientRetry: ResourceRetryPolicy | false | undefined,
  requestRetry: ResourceRetryPolicy | false | undefined
): Required<ResourceRetryPolicy> | false => {
  if (requestRetry === false) return false;
  if (clientRetry === false && requestRetry === undefined) return false;
  return {
    ...DEFAULT_RETRY_POLICY,
    ...(clientRetry || {}),
    ...(requestRetry || {}),
  };
};

const normalizeCachePolicy = (
  clientCache: ResourceCachePolicy | false | undefined,
  requestCache: ResourceCachePolicy | false | undefined
): ResourceCachePolicy | false => {
  if (requestCache === false) return false;
  if (clientCache === false && requestCache === undefined) return false;
  return {
    ...(clientCache || {}),
    ...(requestCache || {}),
  };
};

const getRetryDelayMs = (attempt: number, retry: Required<ResourceRetryPolicy>, response?: Response): number => {
  const retryAfter = response?.headers.get("Retry-After");
  if (retryAfter) {
    const retryAfterSeconds = Number(retryAfter);
    if (Number.isFinite(retryAfterSeconds)) {
      return Math.min(retryAfterSeconds * 1_000, retry.maxDelayMs);
    }
  }

  const exponentialDelay = retry.baseDelayMs * 2 ** Math.max(0, attempt - 1);
  const jitter = Math.floor(Math.random() * retry.baseDelayMs);
  return Math.min(exponentialDelay + jitter, retry.maxDelayMs);
};

const shouldRetryStatus = (status: number, retry: Required<ResourceRetryPolicy> | false): boolean =>
  Boolean(retry && retry.retryStatuses.includes(status));

const getBodyPreview = async (response: Response): Promise<string> => {
  try {
    const body = await response.text();
    return body.slice(0, MAX_BODY_PREVIEW_LENGTH);
  } catch {
    return "";
  }
};

const parseJson = async ({
  response,
  endpoint,
  url,
  method,
}: {
  response: Response;
  endpoint: string;
  url: string;
  method: string;
}): Promise<unknown> => {
  try {
    return await response.json();
  } catch (error) {
    throw new ResourceNetworkError("Resource response must be valid JSON", {
      endpoint,
      url,
      method,
      cause: error,
    });
  }
};

const createFetchSignal = ({
  endpoint,
  url,
  method,
  timeoutMs,
  signal,
}: {
  endpoint: string;
  url: string;
  method: string;
  timeoutMs: number;
  signal?: AbortSignal;
}): { signal: AbortSignal; cleanup: () => void; getTimeoutError: () => ResourceTimeoutError | null } => {
  const controller = new AbortController();
  let timeoutError: ResourceTimeoutError | null = null;

  const timeoutId = globalThis.setTimeout(() => {
    timeoutError = new ResourceTimeoutError({ endpoint, url, method, timeoutMs });
    controller.abort();
  }, timeoutMs);

  const abortFromRequestSignal = () => controller.abort(signal?.reason);
  signal?.addEventListener("abort", abortFromRequestSignal, { once: true });
  if (signal?.aborted) {
    controller.abort(signal.reason);
  }

  return {
    signal: controller.signal,
    cleanup: () => {
      globalThis.clearTimeout(timeoutId);
      signal?.removeEventListener("abort", abortFromRequestSignal);
    },
    getTimeoutError: () => timeoutError,
  };
};

export const createResourceClient = (config: ResourceClientConfig = {}): ResourceClient => {
  const cache = new Map<string, CacheEntry>();
  const inFlightRequests = new Map<string, Promise<unknown>>();
  const fetchImpl = config.fetchImpl || globalThis.fetch?.bind(globalThis);

  if (!fetchImpl) {
    throw new ResourcePolicyError("Resource client requires a fetch implementation", {
      endpoint: "",
    });
  }

  const getJson = async <TData = unknown>(
    endpoint: string | URL,
    options: ResourceRequestOptions<TData> = {}
  ): Promise<TData> => {
    const endpointText = endpoint.toString();
    const method = (options.method || "GET").toUpperCase();
    const allowedProtocols = config.allowedProtocols || DEFAULT_ALLOWED_PROTOCOLS;
    const url = resolveResourceUrl({
      endpoint,
      baseUrl: config.baseUrl,
      allowedProtocols,
    }).toString();
    const timeoutMs = options.timeoutMs ?? config.timeoutMs ?? DEFAULT_TIMEOUT_MS;
    const retry = method === "GET" ? normalizeRetryPolicy(config.retry, options.retry) : false;
    const cachePolicy = normalizeCachePolicy(config.cache, options.cache);
    const isCacheable = method === "GET" && Boolean(cachePolicy && cachePolicy.ttlMs && cachePolicy.ttlMs > 0);
    const cacheKey = cachePolicy && cachePolicy.key ? cachePolicy.key : `${method} ${url}`;
    const now = Date.now();

    if (isCacheable) {
      const cacheEntry = cache.get(cacheKey);
      if (cacheEntry && cacheEntry.expiresAt > now) {
        return cacheEntry.data as TData;
      }

      const inFlight = inFlightRequests.get(cacheKey);
      if (inFlight) {
        return inFlight as Promise<TData>;
      }
    }

    const requestPromise = (async () => {
      const headers = mergeHeaders(config.headers, options.headers);
      let lastNetworkError: unknown = null;
      const maxAttempts = retry ? retry.retries + 1 : 1;

      for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
        if (options.signal?.aborted) {
          throw new ResourceAbortError({ endpoint: endpointText, url, method });
        }

        const fetchSignal = createFetchSignal({
          endpoint: endpointText,
          url,
          method,
          timeoutMs,
          signal: options.signal,
        });

        try {
          const response = await fetchImpl(url, {
            method,
            headers,
            body: options.body,
            signal: fetchSignal.signal,
          });

          if (!response.ok) {
            if (attempt < maxAttempts && shouldRetryStatus(response.status, retry)) {
              const delayMs = getRetryDelayMs(attempt, retry as Required<ResourceRetryPolicy>, response);
              await wait(delayMs);
              continue;
            }

            throw new ResourceHttpError({
              endpoint: endpointText,
              url,
              method,
              status: response.status,
              statusText: response.statusText,
              bodyPreview: await getBodyPreview(response),
            });
          }

          const data = await parseJson({ response, endpoint: endpointText, url, method });
          const validationError = options.validate?.(data);
          if (validationError) {
            throw new ResourceValidationError({
              endpoint: endpointText,
              url,
              method,
              validationError,
            });
          }

          if (isCacheable && cachePolicy && cachePolicy.ttlMs) {
            cache.set(cacheKey, {
              expiresAt: Date.now() + cachePolicy.ttlMs,
              data,
            });
          }

          return data as TData;
        } catch (error) {
          const timeoutError = fetchSignal.getTimeoutError();
          if (timeoutError) {
            throw timeoutError;
          }

          if (options.signal?.aborted) {
            throw new ResourceAbortError({ endpoint: endpointText, url, method });
          }

          if (
            error instanceof ResourceAbortError ||
            error instanceof ResourceHttpError ||
            error instanceof ResourceValidationError ||
            error instanceof ResourceNetworkError
          ) {
            throw error;
          }

          lastNetworkError = error;
          if (attempt < maxAttempts) {
            await wait(getRetryDelayMs(attempt, retry as Required<ResourceRetryPolicy>));
            continue;
          }
        } finally {
          fetchSignal.cleanup();
        }
      }

      throw new ResourceNetworkError("Resource request failed", {
        endpoint: endpointText,
        url,
        method,
        cause: lastNetworkError,
      });
    })();

    if (isCacheable) {
      inFlightRequests.set(cacheKey, requestPromise);
      requestPromise.then(
        () => {
          inFlightRequests.delete(cacheKey);
        },
        () => {
          inFlightRequests.delete(cacheKey);
        }
      );
    }

    return requestPromise;
  };

  return {
    getJson,
    clearCache(key?: string) {
      if (key) {
        cache.delete(key);
        inFlightRequests.delete(key);
        return;
      }
      cache.clear();
      inFlightRequests.clear();
    },
  };
};
