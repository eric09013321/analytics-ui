# Developer Guide

這份文件定義 analytics-ui 的開發一致性規則。目標是讓新的 UI 元件、resource policy、contract、樣式與 public API 都維持同一套邊界，避免外部專案接入後出現不一致的使用方式。

## 核心原則

- 外部專案只從 `@team/analytics-ui` 與 `@team/analytics-ui/styles.css` 使用 library，不引用 `src/lib/...` 內部路徑。
- `resource` 負責資料獲取政策，包含 URL policy、timeout、GET retry、cache、dedupe、JSON parse、response validation 與 error mapping。
- `dataState` 是跨元件的資料狀態語言。UI 元件與 `resource` 只透過 `DataState` 對齊狀態，不互相依賴。
- UI 元件只處理 component contract、raw data、theme/config、可選的 `DataState` 與自己的互動狀態。
- UI 元件不得處理產品 API、登入流程、權限流程、業務 adapter 或頁面 workflow。
- 新功能預設要能被 playground 驗證，並能透過 package root export 使用。

依賴方向必須維持：

```text
resource -> dataState <- UI component
```

## 新增 UI 元件規則

新增 UI 元件時，放在 `src/lib/ui/<ComponentName>`，並優先沿用 `UniversalTable` 的模組形狀：

- `<ComponentName>.tsx`：React component 與局部互動邏輯。
- `contract.ts`：schema、data、theme、HTTP response、render contract 與基礎 validator。
- `schemaValidation.ts`：component schema 的 runtime validation。
- `theme.ts`：default theme 與 theme normalization。
- `formatters.ts`：純資料格式化邏輯，只有需要時新增。
- `styles.css`：component scoped CSS。
- `index.ts`：元件內部 export。

新增元件後要同步更新：

- `src/lib/ui/index.ts`
- `src/lib/index.ts`
- `src/lib/styles.css`
- `src/playground` 的範例、fixture 或 registry
- `README.md` 的 public API 與使用範例，若元件已準備給外部使用

## Component Props

UI 元件的 props 要清楚分離資料、狀態與外觀：

- `schema` / `rows` / `data`：元件渲染需要的 raw data。
- `theme`：可選外觀 token，進 component 前要 normalize。
- `state?: DataState<T>`：resource lifecycle 狀態，例如 loading、forbidden、timeout、validationError。
- `locale?: string`：格式化需要地區設定時提供，預設以目前產品主要語系為準。

當元件同時支援直接資料與 resource state 時，使用 union props 表達有效組合。例如：

```ts
type ComponentDataProps =
  | {
      schema: ComponentSchema;
      rows: ComponentRows;
      state?: DataState<unknown>;
    }
  | {
      schema?: ComponentSchema | null;
      rows?: ComponentRows | null;
      state: DataState<unknown>;
    };
```

`state` 一旦存在，就應該是 resource lifecycle 的主要來源：

- loading 狀態從 `state.status === "loading"` 推導。
- error 類訊息從 `DataState.status` 與 `getDataStateMessage` 推導。
- 不為每一種狀態新增獨立 boolean prop，例如 `isForbidden`、`isTimeout`、`hasNetworkError`。
- 若元件保留 `loading` 或 `error` prop，只能作為不使用 `state` 時的簡易入口，不能覆蓋整套狀態語言。
- 元件自己的互動狀態，例如 search、sort、pagination、selected tab，維持在 component 內部，除非有明確跨頁共享需求。

## DataState 規則

所有資料載入狀態都使用 `DataState<T>`：

```ts
type DataState<TData = unknown> = {
  status: DataStatus;
  data: TData | null;
  loading: boolean;
  error: Error | null;
};
```

新增或調整 `DataStatus` 時，要同步更新：

- `DATA_STATUS_MESSAGES`
- `getResourceErrorStatus`
- `DataStateView`
- 相關 UI 元件 fallback 呈現
- README 與本文件

UI 元件不應自己定義另一套 loading/error/empty 狀態語言。empty state 是資料成功載入後沒有內容；不是 request error，也不是 validation error。

## Contract 與 Validation

每個 UI 元件都要有明確 contract：

- schema 需要有 `version`、`component`、`id` 與元件必需欄位。
- `component` 必須是固定字串，例如 `"UniversalTable"`，用來避免 endpoint 回錯元件 contract。
- HTTP response type 與 render contract 要分開命名，例如 `ComponentHttpResponse` 與 `ComponentRenderContract`。
- validator 回傳錯誤字串或空字串，不直接 throw，讓 `resource` 能轉成 `validationError`。
- schema validation 要區分 `errors` 與 `warnings`。缺少必需欄位是 error；未知但可忽略的設定是 warning。
- 未支援的 enum 值要有安全 fallback，例如未知 column type fallback 成 text。

當 endpoint response 是給 `ResourceLoader` 或 `useResource` 使用時，必須提供對應 validator，並在文件範例中示範：

```tsx
<ResourceLoader<ComponentHttpResponse>
  endpoint="/api/component-source"
  validate={validateComponentHttpResponse}
>
  {(state) => <Component state={state} data={state.data?.data} />}
</ResourceLoader>
```

## Resource 規則

`resource` 模組只能處理通用資料獲取政策：

- 允許的 URL protocol 與 base URL。
- timeout 與 abort。
- GET retry。
- GET cache 與 same-key request dedupe。
- JSON parse。
- response validation。
- resource error 到 `DataState.status` 的 mapping。

`resource` 不應加入任何元件特定邏輯，例如 table schema、chart schema 或某個產品 endpoint 的特殊 adapter。

`retry` 與 `cache` 預設只對 GET 啟用。若未來支援其他 method，需要先寫清楚 idempotency 規則。

## Public API 規則

任何希望外部專案使用的功能，都要從 package root export：

```ts
import { UniversalTable, useResource } from "@team/analytics-ui";
```

不要要求外部專案引用內部路徑：

```ts
// 不允許作為文件化用法
import { UniversalTable } from "@team/analytics-ui/src/lib/ui/UniversalTable";
```

新增 export 時要確認：

- runtime value export 與 type export 分開整理。
- CSS 必須透過 `@team/analytics-ui/styles.css` 可用。
- package exports 不需要為每個內部模組開子路徑，除非有明確版本化需求。

## Styling 規則

- library CSS entry 是 `src/lib/styles.css`。
- 元件樣式放在自己的 `styles.css`，再由 library CSS entry import。
- class name 要以元件語意命名並避免過度通用，降低外部專案樣式碰撞。
- theme 只能透過允許的 token 進入 CSS variables，不能把任意物件直接展開到 DOM style。
- 預設樣式要支援 loading、error、empty、validation warning/error 與 responsive layout。
- icon 優先使用 `lucide-react`，互動按鈕要有 `type="button"`，純裝飾 icon 加上 `aria-hidden="true"`。
- fallback 或狀態訊息要有適合的 semantic role，例如 `role="status"` 或 `role="alert"`。

## Playground 與文件規則

新增可公開的 UI 元件或重要行為時，要補 playground：

- 至少一個成功資料範例。
- loading/error/empty 或 validation case，視元件風險補齊。
- 若支援 endpoint 使用方式，要補 mock HTTP 範例。
- 若有 contract editor，要使用 library export 的 validator，不從內部檔案繞路引用。

README 要保持外部使用者視角：

- 安裝與 import。
- endpoint response contract。
- `ResourceLoader` / `useResource` 用法。
- 不使用 resource layer 時如何手動提供 `DataState`。
- public API list。

本文件則保持開發者視角，說明新增或修改程式時必須遵守的規則。

## 驗證 Checklist

提交前至少執行：

```bash
npm run typecheck
npm run build:lib
npm run build:playground
```

若改動範圍包含 package export、CSS entry、resource policy 或 shared `DataState`，建議執行完整 build：

```bash
npm run build
```

目前專案尚未建立自動化測試架構。新增高風險邏輯時，應優先補純函式測試，例如 formatter、schema validation、resource error mapping，再補 component 行為測試。

## Code Review Checklist

Review 新增或修改 UI 元件時，至少確認：

- 是否維持 `resource -> dataState <- UI component` 的依賴方向。
- 外部使用方式是否都從 package root import。
- props 是否把 data、theme、state 分清楚。
- `state` 是否是 loading/error/permission/timeout 等 resource lifecycle 的主要來源。
- empty state 是否只代表 success 但資料為空。
- validator 是否能把錯誤交給 `resource` 轉成 `validationError`。
- schema validation 是否對未知設定給出 warning 或安全 fallback。
- CSS 是否已接到 `src/lib/styles.css`。
- playground 是否能展示主要成功與失敗狀態。
- README 是否只描述已準備公開支援的 API。
