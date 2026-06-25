# TODO: Visual Design Spec

## Goal

把 `DEVELOPER_GUIDE.md` 中偏工程接線的 styling 規則，補強成可 review、可實作、可驗收的 UI 樣貌規格，避免後續新增元件時只符合架構但視覺風格分裂。

## Tasks

- [ ] 定義全域 design tokens
  - [ ] Color：text、muted text、surface、border、accent、success、warning、danger、neutral。
  - [ ] Spacing：component padding、section gap、toolbar gap、table cell padding。
  - [ ] Radius：container、input/button、badge 等級。
  - [ ] Shadow：card/surface shadow 的使用情境與預設值。
  - [ ] Typography：title、subtitle、body、caption、table header、numeric value。
  - [ ] Z-index：popover、modal、sticky header 等層級規則。

- [ ] 定義元件結構規格
  - [ ] Container：外框、背景、border、radius、shadow、overflow 規則。
  - [ ] Header：title、subtitle、actions 的排列與間距。
  - [ ] Toolbar：search、filter、sort、action button 的密度與對齊。
  - [ ] Content：主要資料區的 padding、scroll、空間分配。
  - [ ] Footer：pagination、summary、secondary actions 的排列。
  - [ ] State block：loading、error、empty、validation warning/error 的高度、文字、顏色與 semantic role。

- [ ] 定義互動狀態
  - [ ] Hover：button、sortable header、row、link-like control。
  - [ ] Focus-visible：鍵盤操作時的 outline/ring 規格。
  - [ ] Active：按下狀態與 selected 狀態的差異。
  - [ ] Disabled：文字、背景、border、cursor、opacity 規則。
  - [ ] Selected：tab、row、filter chip、menu item 的樣式。
  - [ ] Loading：局部 loading 與整體 loading 的呈現方式。

- [ ] 定義響應式規則
  - [ ] Breakpoints：library 使用的固定斷點與命名。
  - [ ] Table mobile：thead 隱藏、cell label、column stacking、最小可讀寬度。
  - [ ] Minimum width：工具列、輸入框、按鈕、badge、table cell 的最小尺寸。
  - [ ] Text wrapping：title、subtitle、button label、badge、cell content 的換行或截斷策略。
  - [ ] Overflow：水平 scroll、sticky area、long word、numeric value 的處理方式。

- [ ] 定義 theme 規則
  - [ ] 區分 library-level tokens 與 component-level tokens。
  - [ ] 定義 token 命名方式，例如 `--aui-color-text`、`--aui-radius-control`、`--aui-table-header-bg`。
  - [ ] 定義預設值位置與 import 方式。
  - [ ] 規定 component token 是否必須 map 到 global token。
  - [ ] 規定哪些 token 可由外部 theme 覆蓋，哪些只能由 library 內部使用。
  - [ ] 補上 theme normalization 與 CSS variables 的範例。

- [ ] 補 visual review checklist
  - [ ] Playground 至少展示 default、dense/compact、loading、error、empty、validation warning/error。
  - [ ] 手動檢查 desktop、tablet、mobile viewport。
  - [ ] 檢查 hover、focus-visible、disabled、selected、loading 狀態。
  - [ ] 檢查長文字、長數字、空值、多語系文字是否溢出或重疊。
  - [ ] 檢查元件是否只使用允許的 design tokens 與 scoped class names。
  - [ ] 若有視覺變更，PR description 要列出 playground 驗收路徑或截圖。

## Suggested Follow-up

- [ ] 更新 `DEVELOPER_GUIDE.md`，新增 `Visual Design 規格` 章節。
- [ ] 視需要新增 `src/lib/designTokens.css` 或等效的 global token entry。
- [ ] 將 `UniversalTable` 目前的硬編碼色彩、spacing、radius、shadow 對齊到新的 token 規格。
