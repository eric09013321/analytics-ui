import React from "react";
import { useResource, type UseResourceOptions, type UseResourceResult } from "./useResource";

export type ResourceLoaderRenderState<TData> = UseResourceResult<TData>;

export type ResourceLoaderProps<TData> = UseResourceOptions<TData> & {
  endpoint: string | URL;
  children: (state: ResourceLoaderRenderState<TData>) => React.ReactNode;
};

export function ResourceLoader<TData = unknown>({
  endpoint,
  children,
  ...options
}: ResourceLoaderProps<TData>) {
  const state = useResource<TData>(endpoint, options);
  return <>{children(state)}</>;
}
