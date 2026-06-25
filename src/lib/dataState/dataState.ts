export type DataStatus =
  | "idle"
  | "loading"
  | "success"
  | "unauthorized"
  | "forbidden"
  | "notFound"
  | "timeout"
  | "networkError"
  | "serverError"
  | "validationError"
  | "aborted"
  | "error";

export type DataState<TData = unknown> = {
  status: DataStatus;
  data: TData | null;
  loading: boolean;
  error: Error | null;
};

export const DATA_STATUS_MESSAGES: Record<DataStatus, string> = {
  idle: "尚未載入資料",
  loading: "資料載入中",
  success: "",
  unauthorized: "尚未登入或登入狀態已失效",
  forbidden: "沒有權限檢視這項資料",
  notFound: "找不到資料資源",
  timeout: "資料載入逾時",
  networkError: "無法連線到資料資源",
  serverError: "資料服務暫時無法使用",
  validationError: "資料格式不符合元件 contract",
  aborted: "資料載入已取消",
  error: "資料載入失敗",
};

export const getDataStateMessage = (
  status: DataStatus,
  error?: Error | null,
  messages: Partial<Record<DataStatus, string>> = {}
): string => {
  if (messages[status]) return messages[status] as string;
  if (status === "error" && error?.message) return error.message;
  return DATA_STATUS_MESSAGES[status];
};

export const isDataReady = <TData>(state: DataState<TData>): state is DataState<TData> & {
  status: "success";
  data: TData;
} => state.status === "success" && state.data !== null;
