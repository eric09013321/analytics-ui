import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { DataState, DataStatus } from "../dataState";
import {
  createResourceClient,
  type ResourceCachePolicy,
  type ResourceClient,
  type ResourceClientConfig,
  type ResourceRequestOptions,
  type ResourceRetryPolicy,
  type ResourceValidator,
} from "./resourceClient";
import { getResourceErrorStatus } from "./resourceStatus";

export type UseResourceOptions<TData> = {
  client?: ResourceClient;
  clientConfig?: ResourceClientConfig;
  enabled?: boolean;
  request?: Omit<ResourceRequestOptions<TData>, "validate">;
  validate?: ResourceValidator<TData>;
  cache?: ResourceCachePolicy | false;
  retry?: ResourceRetryPolicy | false;
  timeoutMs?: number;
};

export type UseResourceResult<TData> = DataState<TData> & {
  reload: () => void;
  clearCache: (key?: string) => void;
};

export const useResource = <TData = unknown>(
  endpoint: string | URL,
  options: UseResourceOptions<TData> = {}
): UseResourceResult<TData> => {
  const {
    client,
    clientConfig,
    enabled = true,
    request,
    validate,
    cache,
    retry,
    timeoutMs,
  } = options;
  const ownedClient = useMemo(() => client || createResourceClient(clientConfig), [client, clientConfig]);
  const [data, setData] = useState<TData | null>(null);
  const [status, setStatus] = useState<DataStatus>(enabled ? "loading" : "idle");
  const [loading, setLoading] = useState(Boolean(enabled));
  const [error, setError] = useState<Error | null>(null);
  const [reloadToken, setReloadToken] = useState(0);
  const requestIdRef = useRef(0);

  useEffect(() => {
    if (!enabled) {
      setLoading(false);
      setStatus("idle");
      return;
    }

    const requestId = requestIdRef.current + 1;
    requestIdRef.current = requestId;
    const abortController = new AbortController();

    setLoading(true);
    setStatus("loading");
    setError(null);

    ownedClient
      .getJson<TData>(endpoint, {
        ...request,
        cache: cache ?? request?.cache,
        retry: retry ?? request?.retry,
        timeoutMs: timeoutMs ?? request?.timeoutMs,
        signal: abortController.signal,
        validate,
      })
      .then((nextData) => {
        if (requestIdRef.current !== requestId) return;
        setData(nextData);
        setStatus("success");
      })
      .catch((nextError: unknown) => {
        if (requestIdRef.current !== requestId || abortController.signal.aborted) return;
        const normalizedError = nextError instanceof Error ? nextError : new Error(String(nextError));
        setError(normalizedError);
        setStatus(getResourceErrorStatus(normalizedError));
        setData(null);
      })
      .finally(() => {
        if (requestIdRef.current === requestId) {
          setLoading(false);
        }
      });

    return () => {
      abortController.abort();
    };
  }, [cache, endpoint, enabled, ownedClient, reloadToken, request, retry, timeoutMs, validate]);

  const reload = useCallback(() => {
    setReloadToken((current) => current + 1);
  }, []);

  return {
    status,
    data,
    loading,
    error,
    reload,
    clearCache: ownedClient.clearCache,
  };
};
