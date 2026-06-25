# Analytics UI Library

`@team/analytics-ui` 是一個資料展示 UI library。它把「資料獲取政策」、「資料狀態語言」與「UI 元件渲染」分開，讓外部專案可以用一致的方式載入資料，並把結果交給表格、圖表、指標卡等 UI 元件呈現。

目前第一個 UI 元件範例是 `UniversalTable`。後續可在同一個 UI 元件分類下加入柱狀圖、折線圖、指標卡等分析呈現元件。

## 適用情境

- 外部專案需要共用資料展示元件。
- 外部專案只想提供 endpoint，讓 library 處理 fetch、retry、cache、response validation 與狀態轉換。
- 外部專案已有自己的 API client，但希望沿用同一套 UI 狀態語言，例如 `loading`、`forbidden`、`timeout`、`validationError`。
- 團隊希望跨專案管控資料獲取政策與 UI state 呈現方式。

## 設計原則

- 外部專案只從 package root 引用，不引用 `src/lib/...` 內部路徑。
- UI 元件只吃 component contract、raw data、theme/config 與可選的 shared state。
- UI 元件不處理產品 API、權限流程、adapter 或頁面 workflow。
- Resource 模組負責資料獲取政策，但不依賴任何特定 UI 元件。
- UI 元件與 Resource 模組透過 `DataState` 互動，避免直接相互依賴。
- 樣式由 `@team/analytics-ui/styles.css` 統一輸出。

## 架構

核心分層：

```text
endpoint / custom data source
        |
        v
resource policy
        |
        v
DataState<T>
        |
        v
UI component
```

目前主要模組：

| 模組 | 職責 | 是否依賴 UI 元件 |
| --- | --- | --- |
| `resource` | endpoint、HTTP policy、timeout、GET retry、JSON parse、validation、in-memory TTL cache、同 key request dedupe | 否 |
| `dataState` | 定義跨元件狀態 contract 與預設訊息 | 否 |
| `ui/UniversalTable` | UI 元件範例，根據 `schema`、`rows`、`theme`、`state` 渲染表格 | 不依賴 `resource` |

依賴方向：

```text
resource -> dataState <- UI component
```

`resource` 會把 HTTP/error 映射成 `DataState.status`：

| 狀況 | `DataState.status` |
| --- | --- |
| request idle | `idle` |
| loading | `loading` |
| success | `success` |
| HTTP 401 | `unauthorized` |
| HTTP 403 | `forbidden` |
| HTTP 404 | `notFound` |
| timeout | `timeout` |
| network failure | `networkError` |
| HTTP 5xx | `serverError` |
| response validation failed | `validationError` |
| request aborted | `aborted` |
| other failure | `error` |

## 安裝與引用

外部專案只從 package root 引用：

```ts
import {
  ResourceLoader,
  UniversalTable,
  validateTableHttpResponse,
} from "@team/analytics-ui";
import "@team/analytics-ui/styles.css";
```

不要引用內部 source path：

```ts
// 不建議
import { UniversalTable } from "@team/analytics-ui/src/lib/ui/UniversalTable";
```

## 使用方式一：只提供 Endpoint

這是建議的預設用法。外部專案提供 endpoint，並確保 response 符合元件 contract。資料獲取、cache、retry、HTTP error mapping 與 validation 由 library 的 `ResourceLoader` / `useResource` 處理。

### Endpoint Response

以 `UniversalTable` 為例，endpoint response 應符合 `UniversalTableHttpResponse`：

```json
{
  "schema": {
    "version": "1.0",
    "component": "UniversalTable",
    "id": "orders",
    "title": "訂單明細",
    "columns": [
      { "key": "orderNo", "title": "訂單編號", "type": "text" },
      { "key": "amount", "title": "金額", "type": "currency" }
    ],
    "features": {
      "search": true,
      "sorting": true,
      "pagination": true,
      "pageSize": 10
    }
  },
  "rows": [
    { "orderNo": "BK-001", "amount": 1200 }
  ]
}
```

### ResourceLoader 組合 UI 元件，以 UniversalTable 為例

```tsx
import {
  ResourceLoader,
  UniversalTable,
  validateTableHttpResponse,
  type UniversalTableHttpResponse,
} from "@team/analytics-ui";
import "@team/analytics-ui/styles.css";

export function OrdersTable() {
  return (
    <ResourceLoader<UniversalTableHttpResponse>
      endpoint="/api/table-sources/orders"
      validate={validateTableHttpResponse}
      cache={{ ttlMs: 30_000 }}
      retry={{ retries: 2 }}
    >
      {(state) => (
        <UniversalTable
          state={state}
          schema={state.data?.schema}
          rows={state.data?.rows}
        />
      )}
    </ResourceLoader>
  );
}
```

這種用法下，外部專案通常不用直接操作 `DataState`。例如 endpoint 回傳 `403`，`ResourceLoader` 會轉成 `status: "forbidden"`，`UniversalTable` 會依 shared state 呈現權限不足。

### useResource 組合 UI 元件，以 UniversalTable 為例

需要在頁面中拿到 `reload` 或 `clearCache` 時，可以使用 hook：

```tsx
import {
  UniversalTable,
  useResource,
  validateTableHttpResponse,
  type UniversalTableHttpResponse,
} from "@team/analytics-ui";

export function OrdersTable() {
  const state = useResource<UniversalTableHttpResponse>("/api/table-sources/orders", {
    validate: validateTableHttpResponse,
    cache: { ttlMs: 30_000 },
    retry: { retries: 2 },
  });

  return (
    <UniversalTable
      state={state}
      schema={state.data?.schema}
      rows={state.data?.rows}
    />
  );
}
```

### Resource Policy Options

`ResourceLoader` 和 `useResource` 都可以帶入常用資源政策：

| option | 用途 |
| --- | --- |
| `validate` | 驗證 JSON response 是否符合元件 contract |
| `cache.ttlMs` | 啟用 in-memory TTL cache |
| `cache.key` | 指定 cache/dedupe key |
| `retry.retries` | GET request retry 次數 |
| `retry.retryStatuses` | 可 retry 的 HTTP status |
| `timeoutMs` | request timeout |
| `clientConfig.baseUrl` | relative endpoint 的 base URL |
| `clientConfig.allowedProtocols` | 允許的 URL protocol，例如 `["https:"]` |

如果多個元件要共用同一套 policy，可以先建立 shared client：

```tsx
import {
  UniversalTable,
  createResourceClient,
  useResource,
  validateTableHttpResponse,
} from "@team/analytics-ui";

const resourceClient = createResourceClient({
  baseUrl: "https://api.example.com",
  allowedProtocols: ["https:"],
  timeoutMs: 8_000,
  cache: { ttlMs: 30_000 },
  retry: { retries: 2 },
});

export function OrdersTable() {
  const state = useResource("/table-sources/orders", {
    client: resourceClient,
    validate: validateTableHttpResponse,
  });

  return (
    <UniversalTable
      state={state}
      schema={state.data?.schema}
      rows={state.data?.rows}
    />
  );
}
```

## 使用方式二：自建資料獲取機制

外部專案也可以不用 `ResourceLoader` / `useResource`。如果專案已經有自己的 API client、auth、cache 或 retry 機制，只要最後組出符合 `DataState<T>` 的物件，就能控制 UI 元件。

成功狀態：

```tsx
import {
  UniversalTable,
  type DataState,
  type UniversalTableHttpResponse,
} from "@team/analytics-ui";

const state: DataState<UniversalTableHttpResponse> = {
  status: "success",
  data: tableResponse,
  loading: false,
  error: null,
};

export function OrdersTable() {
  return (
    <UniversalTable
      state={state}
      schema={state.data?.schema}
      rows={state.data?.rows}
    />
  );
}
```

權限不足狀態：

```tsx
import {
  UniversalTable,
  type DataState,
  type UniversalTableHttpResponse,
} from "@team/analytics-ui";

const state: DataState<UniversalTableHttpResponse> = {
  status: "forbidden",
  data: null,
  loading: false,
  error: null,
};

export function OrdersTable() {
  return <UniversalTable state={state} schema={null} rows={[]} />;
}
```

這種用法適合外部專案已經有自己的 resource layer，但仍希望沿用 analytics-ui 的 UI 狀態語言與呈現規則。

## 直接使用 UI 元件

如果資料已經在頁面層準備好，也可以不使用 resource 或 `DataState`，直接傳 `schema` 與 `rows`：

```tsx
import { UniversalTable } from "@team/analytics-ui";

export function OrdersTable({ schema, rows }) {
  return <UniversalTable schema={schema} rows={rows} />;
}
```

## UI 元件 Contract，以 UniversalTable 為例

`UniversalTable` 的最小 schema：

```ts
const schema = {
  version: "1.0",
  component: "UniversalTable",
  id: "orders",
  title: "訂單明細",
  columns: [
    { key: "orderNo", title: "訂單編號", type: "text" },
    { key: "amount", title: "金額", type: "currency" },
  ],
  features: {
    search: true,
    sorting: true,
    pagination: true,
    pageSize: 10,
  },
};
```

目前支援：

| 類型 | 支援項目 |
| --- | --- |
| column type | `text`、`number`、`currency`、`percent`、`date`、`datetime`、`badge`、`rowNumber` |
| feature | `search`、`sorting`、`pagination` |
| feature option | `pageSize` |
| alignment | `left`、`center`、`right` |
| table state | loading、error、empty state、schema validation warning/error |
| responsive | 桌面表格，手機轉為 label/value rows |

## Public API

主要 export：

```ts
import {
  UniversalTable,
  ResourceLoader,
  useResource,
  createResourceClient,
  DataStateView,
  validateTableHttpResponse,
  validateTableSchema,
  type DataState,
  type DataStatus,
  type UniversalTableHttpResponse,
  type UniversalTableSchema,
} from "@team/analytics-ui";
```

Resource error classes：

```ts
import {
  ResourceAbortError,
  ResourceHttpError,
  ResourceNetworkError,
  ResourcePolicyError,
  ResourceTimeoutError,
  ResourceValidationError,
} from "@team/analytics-ui";
```

## 本地開發

開發規則與新增元件 checklist 請參考 [`DEVELOPER_GUIDE.md`](./DEVELOPER_GUIDE.md)。

安裝依賴：

```bash
npm install
```

啟動 playground：

```bash
npm run dev
```

預設網址：

```text
http://localhost:5174/
```

檢查與建置：

```bash
npm run typecheck
npm run build:lib
npm run build:playground
```

完整 build：

```bash
npm run build
```

`build:lib` 產出 `dist/`，供 package exports 使用。`build:playground` 產出 `dist-playground/`，避免覆蓋 library build。

## Source Layout

| 路徑 | 定位 |
| --- | --- |
| `src/lib/index.ts` | package root export |
| `src/lib/styles.css` | library CSS entry |
| `src/lib/dataState` | shared data state contract、預設訊息、`DataStateView` |
| `src/lib/resource` | resource client、hook、loader、error mapping |
| `src/lib/ui` | UI 元件分類，放表格、圖表、指標卡等分析呈現元件 |
| `src/lib/ui/UniversalTable` | UI 元件範例，包含 table component、contract、formatter、schema validation、theme、styles |
| `src/playground` | playground app、fixture、mock HTTP、JSON editor、layout |

外部專案只應透過 `@team/analytics-ui` 與 `@team/analytics-ui/styles.css` 使用 library，不應直接依賴 `src/lib` 內部檔案。
