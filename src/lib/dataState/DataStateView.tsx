import React from "react";
import {
  getDataStateMessage,
  isDataReady,
  type DataState,
  type DataStatus,
} from "./dataState";

export type DataStateViewProps<TData> = {
  state: DataState<TData>;
  children: (data: TData, state: DataState<TData>) => React.ReactNode;
  className?: string;
  messages?: Partial<Record<DataStatus, string>>;
  renderFallback?: (state: DataState<TData>, message: string) => React.ReactNode;
};

export function DataStateView<TData = unknown>({
  state,
  children,
  className = "",
  messages,
  renderFallback,
}: DataStateViewProps<TData>) {
  if (isDataReady(state)) {
    return <>{children(state.data, state)}</>;
  }

  const message = getDataStateMessage(state.status, state.error, messages);
  if (renderFallback) return <>{renderFallback(state, message)}</>;

  return (
    <div className={`data-state data-state-${state.status} ${className}`.trim()} role="status">
      {message}
    </div>
  );
}
