export const DATA_STATUS_IDLE = "idle" as const;
export const DATA_STATUS_LOADING = "loading" as const;
export const DATA_STATUS_SUCCESS = "success" as const;
export const DATA_STATUS_UNAUTHORIZED = "unauthorized" as const;
export const DATA_STATUS_FORBIDDEN = "forbidden" as const;
export const DATA_STATUS_NOT_FOUND = "notFound" as const;
export const DATA_STATUS_TIMEOUT = "timeout" as const;
export const DATA_STATUS_NETWORK_ERROR = "networkError" as const;
export const DATA_STATUS_SERVER_ERROR = "serverError" as const;
export const DATA_STATUS_VALIDATION_ERROR = "validationError" as const;
export const DATA_STATUS_ABORTED = "aborted" as const;
export const DATA_STATUS_ERROR = "error" as const;

export const DATA_STATUSES = [
  DATA_STATUS_IDLE,
  DATA_STATUS_LOADING,
  DATA_STATUS_SUCCESS,
  DATA_STATUS_UNAUTHORIZED,
  DATA_STATUS_FORBIDDEN,
  DATA_STATUS_NOT_FOUND,
  DATA_STATUS_TIMEOUT,
  DATA_STATUS_NETWORK_ERROR,
  DATA_STATUS_SERVER_ERROR,
  DATA_STATUS_VALIDATION_ERROR,
  DATA_STATUS_ABORTED,
  DATA_STATUS_ERROR,
] as const;

export type DataStatus = (typeof DATA_STATUSES)[number];

export const DATA_STATUS = {
  idle: DATA_STATUS_IDLE,
  loading: DATA_STATUS_LOADING,
  success: DATA_STATUS_SUCCESS,
  unauthorized: DATA_STATUS_UNAUTHORIZED,
  forbidden: DATA_STATUS_FORBIDDEN,
  notFound: DATA_STATUS_NOT_FOUND,
  timeout: DATA_STATUS_TIMEOUT,
  networkError: DATA_STATUS_NETWORK_ERROR,
  serverError: DATA_STATUS_SERVER_ERROR,
  validationError: DATA_STATUS_VALIDATION_ERROR,
  aborted: DATA_STATUS_ABORTED,
  error: DATA_STATUS_ERROR,
} as const satisfies Record<DataStatus, DataStatus>;

export type DataState<TData = unknown> = {
  status: DataStatus;
  data: TData | null;
  loading: boolean;
  error: Error | null;
};

export const DATA_STATUS_MESSAGES: Record<DataStatus, string> = {
  [DATA_STATUS_IDLE]: "尚未載入資料",
  [DATA_STATUS_LOADING]: "資料載入中",
  [DATA_STATUS_SUCCESS]: "",
  [DATA_STATUS_UNAUTHORIZED]: "尚未登入或登入狀態已失效",
  [DATA_STATUS_FORBIDDEN]: "沒有權限檢視這項資料",
  [DATA_STATUS_NOT_FOUND]: "找不到資料資源",
  [DATA_STATUS_TIMEOUT]: "資料載入逾時",
  [DATA_STATUS_NETWORK_ERROR]: "無法連線到資料資源",
  [DATA_STATUS_SERVER_ERROR]: "資料服務暫時無法使用",
  [DATA_STATUS_VALIDATION_ERROR]: "資料格式不符合元件 contract",
  [DATA_STATUS_ABORTED]: "資料載入已取消",
  [DATA_STATUS_ERROR]: "資料載入失敗",
};

export const getDataStateMessage = (
  status: DataStatus,
  error?: Error | null,
  messages: Partial<Record<DataStatus, string>> = {}
): string => {
  if (messages[status]) return messages[status] as string;
  if (status === DATA_STATUS_ERROR && error?.message) return error.message;
  return DATA_STATUS_MESSAGES[status];
};

export const isDataReady = <TData>(state: DataState<TData>): state is DataState<TData> & {
  status: typeof DATA_STATUS_SUCCESS;
  data: TData;
} => state.status === DATA_STATUS_SUCCESS && state.data !== null;
