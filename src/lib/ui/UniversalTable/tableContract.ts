export const SUPPORTED_COLUMN_TYPES = [
  "text",
  "number",
  "currency",
  "percent",
  "date",
  "datetime",
  "badge",
  "rowNumber",
] as const;

export const SUPPORTED_FEATURES = ["pagination", "sorting", "search"] as const;
export const SUPPORTED_ALIGNMENTS = ["left", "center", "right"] as const;

export type UniversalTableColumnType = (typeof SUPPORTED_COLUMN_TYPES)[number];
export type UniversalTableFeature = (typeof SUPPORTED_FEATURES)[number];
export type UniversalTableAlignment = (typeof SUPPORTED_ALIGNMENTS)[number];

export type UniversalTableBadgeTone = "success" | "warning" | "danger" | "neutral";

export type UniversalTableBadgeConfig = {
  label: string;
  tone?: UniversalTableBadgeTone | string;
};

export type UniversalTableColumn = {
  key: string;
  title: string;
  type: UniversalTableColumnType;
  width?: number | string;
  minWidth?: number | string;
  align?: UniversalTableAlignment;
  emptyValue?: string;
  emphasis?: boolean;
  digits?: number;
  currency?: string;
  valueScale?: "ratio" | "percent";
  badgeMap?: Record<string, UniversalTableBadgeConfig>;
};

export type UniversalTableSchema = {
  version: string;
  component: "UniversalTable";
  id: string;
  title: string;
  subtitle?: string;
  dataKey?: string;
  emptyText?: string;
  columns: UniversalTableColumn[];
  features?: Partial<Record<UniversalTableFeature, boolean>> & {
    pageSize?: number;
  };
};

export type UniversalTableRow = Record<string, unknown>;
export type UniversalTableRows = UniversalTableRow[];

export type UniversalTableThemeTokens = {
  density?: "compact" | string;
  fontFamily?: string;
  titleFontSize?: string;
  headerBackgroundColor?: string;
  headerTextColor?: string;
  rowBorderColor?: string;
  cardBorderColor?: string;
  rankHighlightColor?: string;
  valueFontWeight?: number | string;
  accentColor?: string;
};

export type UniversalTableThemeInput =
  | UniversalTableThemeTokens
  | {
      table?: UniversalTableThemeTokens;
    };

export type UniversalTableRenderContract = {
  schema: UniversalTableSchema;
  rows: UniversalTableRows;
  theme: UniversalTableThemeInput;
};

export type UniversalTableHttpResponse = {
  schema: UniversalTableSchema;
  rows: UniversalTableRows;
};

export const isPlainObject = (value: unknown): value is Record<string, unknown> =>
  Boolean(value) && typeof value === "object" && !Array.isArray(value);

export const validateTableSchemaInput = (value: unknown): string =>
  isPlainObject(value) ? "" : "Schema must be an object";

export const validateTableRows = (value: unknown): string =>
  Array.isArray(value) ? "" : "Rows must be an array";

export const validateTableThemeInput = (value: unknown): string =>
  isPlainObject(value) ? "" : "Theme config must be an object";

export const validateTableHttpResponse = (value: unknown): string => {
  if (!isPlainObject(value)) return "Response must be an object";
  if (!isPlainObject(value.schema)) return "response.schema must be an object";
  if (!Array.isArray(value.rows)) return "response.rows must be an array";
  return "";
};

export const validateTableRenderContract = (value: unknown): string => {
  if (!isPlainObject(value)) return "Table contract must be an object";
  if (!isPlainObject(value.schema)) return "contract.schema must be an object";
  if (!Array.isArray(value.rows)) return "contract.rows must be an array";
  if (!isPlainObject(value.theme)) return "contract.theme must be an object";
  return "";
};
