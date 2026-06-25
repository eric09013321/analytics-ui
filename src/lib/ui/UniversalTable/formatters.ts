import type { UniversalTableColumn } from "./tableContract";

type CellDisplayValue = string | number;

type FormatCellValueInput = {
  value: unknown;
  rowIndex: number;
  column: UniversalTableColumn;
  locale: string;
};

const numberFormatterCache = new Map<string, Intl.NumberFormat>();

const getNumberFormatter = (
  locale: string,
  options: Intl.NumberFormatOptions
): Intl.NumberFormat => {
  const cacheKey = JSON.stringify([locale, options]);
  if (!numberFormatterCache.has(cacheKey)) {
    numberFormatterCache.set(cacheKey, new Intl.NumberFormat(locale, options));
  }
  return numberFormatterCache.get(cacheKey) as Intl.NumberFormat;
};

const toNumber = (value: unknown): number | null => {
  const numeric = Number(value);
  return Number.isFinite(numeric) ? numeric : null;
};

const getEmptyValue = (column: UniversalTableColumn): string => column.emptyValue ?? "-";

const formatNumber = (
  value: unknown,
  column: UniversalTableColumn,
  locale: string
): string => {
  const numeric = toNumber(value);
  if (numeric === null) return getEmptyValue(column);
  return getNumberFormatter(locale, {
    minimumFractionDigits: column.digits ?? 0,
    maximumFractionDigits: column.digits ?? 0,
  }).format(numeric);
};

const formatCurrency = (
  value: unknown,
  column: UniversalTableColumn,
  locale: string
): string => {
  const numeric = toNumber(value);
  if (numeric === null) return getEmptyValue(column);
  return getNumberFormatter(locale, {
    style: "currency",
    currency: column.currency || "TWD",
    minimumFractionDigits: column.digits ?? 0,
    maximumFractionDigits: column.digits ?? 0,
  }).format(numeric);
};

const formatPercent = (
  value: unknown,
  column: UniversalTableColumn,
  locale: string
): string => {
  const numeric = toNumber(value);
  if (numeric === null) return getEmptyValue(column);
  const normalized = column.valueScale === "ratio" ? numeric : numeric / 100;
  return getNumberFormatter(locale, {
    style: "percent",
    minimumFractionDigits: column.digits ?? 0,
    maximumFractionDigits: column.digits ?? 0,
  }).format(normalized);
};

const formatDateValue = (
  value: unknown,
  column: UniversalTableColumn,
  locale: string
): string => {
  if (!value) return getEmptyValue(column);
  const date = new Date(String(value));
  if (Number.isNaN(date.getTime())) return getEmptyValue(column);
  return new Intl.DateTimeFormat(locale, {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
};

const formatDateTimeValue = (
  value: unknown,
  column: UniversalTableColumn,
  locale: string
): string => {
  if (!value) return getEmptyValue(column);
  const date = new Date(String(value));
  if (Number.isNaN(date.getTime())) return getEmptyValue(column);
  return new Intl.DateTimeFormat(locale, {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
};

export const formatCellValue = ({
  value,
  rowIndex,
  column,
  locale,
}: FormatCellValueInput): CellDisplayValue => {
  switch (column.type) {
    case "rowNumber":
      return rowIndex + 1;
    case "number":
      return formatNumber(value, column, locale);
    case "currency":
      return formatCurrency(value, column, locale);
    case "percent":
      return formatPercent(value, column, locale);
    case "date":
      return formatDateValue(value, column, locale);
    case "datetime":
      return formatDateTimeValue(value, column, locale);
    case "badge":
    case "text":
    default:
      return value === null || value === undefined || value === ""
        ? getEmptyValue(column)
        : String(value);
  }
};
