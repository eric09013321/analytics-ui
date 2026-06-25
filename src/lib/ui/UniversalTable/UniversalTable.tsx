import React, { useEffect, useMemo, useState } from "react";
import { ArrowDown, ArrowUp, ChevronsUpDown, Search } from "lucide-react";
import {
  DATA_STATUS_ABORTED,
  DATA_STATUS_ERROR,
  DATA_STATUS_FORBIDDEN,
  DATA_STATUS_IDLE,
  DATA_STATUS_LOADING,
  DATA_STATUS_NETWORK_ERROR,
  DATA_STATUS_NOT_FOUND,
  DATA_STATUS_SERVER_ERROR,
  DATA_STATUS_SUCCESS,
  DATA_STATUS_TIMEOUT,
  DATA_STATUS_UNAUTHORIZED,
  DATA_STATUS_VALIDATION_ERROR,
  getDataStateMessage,
  type DataState,
  type DataStatus,
} from "../../dataState";
import { formatCellValue } from "./formatters";
import { normalizeTableTheme } from "./theme";
import { validateTableSchema, type TableSchemaValidationResult } from "./schemaValidation";
import {
  SUPPORTED_COLUMN_TYPES,
  type UniversalTableAlignment,
  type UniversalTableColumn,
  type UniversalTableColumnType,
  type UniversalTableRows,
  type UniversalTableSchema,
  type UniversalTableThemeInput,
} from "./tableContract";

type UniversalTableDataProps =
  | {
      schema: UniversalTableSchema;
      rows: UniversalTableRows;
      state?: DataState<unknown>;
    }
  | {
      schema?: UniversalTableSchema | null;
      rows?: UniversalTableRows | null;
      state: DataState<unknown>;
    };

type UniversalTableProps = UniversalTableDataProps & {
  theme?: UniversalTableThemeInput;
  loading?: boolean;
  error?: string;
  locale?: string;
};

type SortState = {
  key: string;
  direction: "asc" | "desc";
} | null;

type TableCssProperties = React.CSSProperties & Record<`--${string}`, string | number>;
type NormalizedTableTheme = ReturnType<typeof normalizeTableTheme>;
type TableDataStatusView = "message" | "loading" | "ready" | "error";
type TableStateTone = "neutral" | "error";

type UniversalTableRendererProps = {
  schema: UniversalTableSchema;
  rows: UniversalTableRows;
  tableTheme: NormalizedTableTheme;
  stateMessage: string;
  stateTone: TableStateTone;
  locale: string;
};

const TABLE_DATA_STATUS_VIEW: Record<DataStatus, TableDataStatusView> = {
  [DATA_STATUS_IDLE]: "message",
  [DATA_STATUS_LOADING]: "loading",
  [DATA_STATUS_SUCCESS]: "ready",
  [DATA_STATUS_UNAUTHORIZED]: "error",
  [DATA_STATUS_FORBIDDEN]: "error",
  [DATA_STATUS_NOT_FOUND]: "error",
  [DATA_STATUS_TIMEOUT]: "error",
  [DATA_STATUS_NETWORK_ERROR]: "error",
  [DATA_STATUS_SERVER_ERROR]: "error",
  [DATA_STATUS_VALIDATION_ERROR]: "error",
  [DATA_STATUS_ABORTED]: "message",
  [DATA_STATUS_ERROR]: "error",
};

const NUMERIC_COLUMN_TYPES: UniversalTableColumnType[] = ["number", "currency", "percent"];

const getColumnType = (column: UniversalTableColumn): UniversalTableColumnType =>
  (SUPPORTED_COLUMN_TYPES as readonly string[]).includes(column.type) ? column.type : "text";

const getAlignment = (column: UniversalTableColumn): UniversalTableAlignment => {
  if (column.align && ["left", "center", "right"].includes(column.align)) return column.align;
  if (NUMERIC_COLUMN_TYPES.includes(getColumnType(column))) return "right";
  return "left";
};

const getComparableValue = (
  row: Record<string, unknown>,
  column: UniversalTableColumn
): string | number => {
  if (column.type === "rowNumber") return 0;
  const value = row[column.key];
  if (NUMERIC_COLUMN_TYPES.includes(getColumnType(column))) {
    const numeric = Number(value);
    return Number.isFinite(numeric) ? numeric : Number.NEGATIVE_INFINITY;
  }
  return String(value ?? "").toLocaleLowerCase();
};

const getBadgeClassName = (column: UniversalTableColumn, value: unknown): string => {
  const normalized = String(value ?? "").trim();
  return column.badgeMap?.[normalized]?.tone || "neutral";
};

const getRowKey = (
  row: Record<string, unknown>,
  schema: UniversalTableSchema,
  absoluteRowIndex: number
): React.Key => {
  if (typeof row.id === "string" || typeof row.id === "number") return row.id;
  return `${schema.id}-${absoluteRowIndex}`;
};

function SchemaNotice({ validation }: { validation: TableSchemaValidationResult }) {
  if (validation.valid && validation.warnings.length === 0) return null;

  return (
    <div className="schema-notice" role={validation.valid ? "status" : "alert"}>
      {!validation.valid ? (
        <div>
          <strong>Schema validation failed</strong>
          <ul>
            {validation.errors.map((error) => (
              <li key={error}>{error}</li>
            ))}
          </ul>
        </div>
      ) : null}
      {validation.warnings.length ? (
        <div>
          <strong>Schema warnings</strong>
          <ul>
            {validation.warnings.map((warning) => (
              <li key={warning}>{warning}</li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}

function UniversalTableRenderer({
  schema,
  rows,
  tableTheme,
  stateMessage,
  stateTone,
  locale,
}: UniversalTableRendererProps) {
  const validation = useMemo(() => validateTableSchema(schema), [schema]);
  const [query, setQuery] = useState("");
  const [sortState, setSortState] = useState<SortState>(null);
  const [page, setPage] = useState(1);

  const features = {
    pagination: Boolean(schema.features?.pagination),
    sorting: Boolean(schema.features?.sorting),
    search: Boolean(schema.features?.search),
  };
  const pageSize = Math.max(1, Number(schema.features?.pageSize) || 6);
  const columns = schema.columns;

  const filteredRows = useMemo(() => {
    if (!features.search || !query.trim()) return rows;
    const loweredQuery = query.trim().toLocaleLowerCase();
    return rows.filter((row) =>
      columns.some((column) => {
        if (column.type === "rowNumber") return false;
        return String(row[column.key] ?? "")
          .toLocaleLowerCase()
          .includes(loweredQuery);
      })
    );
  }, [columns, features.search, query, rows]);

  const sortedRows = useMemo(() => {
    if (!features.sorting || !sortState) return filteredRows;
    const column = columns.find((item) => item.key === sortState.key);
    if (!column || column.type === "rowNumber") return filteredRows;

    return [...filteredRows].sort((left, right) => {
      const leftValue = getComparableValue(left, column);
      const rightValue = getComparableValue(right, column);
      if (leftValue > rightValue) return sortState.direction === "asc" ? 1 : -1;
      if (leftValue < rightValue) return sortState.direction === "asc" ? -1 : 1;
      return 0;
    });
  }, [columns, features.sorting, filteredRows, sortState]);

  const pageCount = features.pagination ? Math.max(1, Math.ceil(sortedRows.length / pageSize)) : 1;
  const visibleRows = features.pagination
    ? sortedRows.slice((page - 1) * pageSize, page * pageSize)
    : sortedRows;

  useEffect(() => {
    setPage((currentPage) => Math.min(currentPage, pageCount));
  }, [pageCount]);

  const handleSort = (column: UniversalTableColumn) => {
    if (!features.sorting || column.type === "rowNumber") return;
    setPage(1);
    setSortState((current) => {
      if (!current || current.key !== column.key) return { key: column.key, direction: "asc" };
      if (current.direction === "asc") return { key: column.key, direction: "desc" };
      return null;
    });
  };

  const renderSortIcon = (column: UniversalTableColumn) => {
    if (!features.sorting || column.type === "rowNumber") return null;
    if (sortState?.key !== column.key) return <ChevronsUpDown size={14} aria-hidden="true" />;
    if (sortState.direction === "asc") return <ArrowUp size={14} aria-hidden="true" />;
    return <ArrowDown size={14} aria-hidden="true" />;
  };

  if (!validation.valid) {
    return (
      <section
        className="universal-table"
        style={{ "--accent-color": tableTheme.accentColor } as TableCssProperties}
      >
        <SchemaNotice validation={validation} />
      </section>
    );
  }

  return (
    <section
      className={`universal-table density-${tableTheme.density}`}
      style={
        {
          "--table-font-family": tableTheme.fontFamily,
          "--table-title-font-size": tableTheme.titleFontSize,
          "--table-header-bg": tableTheme.headerBackgroundColor,
          "--table-header-text": tableTheme.headerTextColor,
          "--table-row-border": tableTheme.rowBorderColor,
          "--table-card-border": tableTheme.cardBorderColor,
          "--rank-highlight": tableTheme.rankHighlightColor,
          "--value-font-weight": tableTheme.valueFontWeight,
          "--accent-color": tableTheme.accentColor,
        } as TableCssProperties
      }
    >
      <div className="table-shell">
        <div className="table-heading">
          <div>
            <h2>{schema.title}</h2>
            {schema.subtitle ? <p>{schema.subtitle}</p> : null}
          </div>
          {features.search ? (
            <label className="table-search">
              <Search size={16} aria-hidden="true" />
              <input
                value={query}
                onChange={(event) => {
                  setQuery(event.target.value);
                  setPage(1);
                }}
                placeholder="搜尋資料"
                type="search"
              />
            </label>
          ) : null}
        </div>

        <SchemaNotice validation={validation} />

        {stateMessage ? (
          <div className={`state-row ${stateTone === "error" ? "error" : ""}`.trim()}>
            {stateMessage}
          </div>
        ) : null}

        {!stateMessage ? (
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  {columns.map((column) => (
                    <th
                      key={column.key}
                      style={{
                        width: column.width,
                        minWidth: column.minWidth,
                        textAlign: getAlignment(column),
                      }}
                    >
                      <button
                        className="column-header"
                        type="button"
                        onClick={() => handleSort(column)}
                        disabled={!features.sorting || column.type === "rowNumber"}
                        title={features.sorting ? `排序 ${column.title}` : column.title}
                      >
                        <span>{column.title}</span>
                        {renderSortIcon(column)}
                      </button>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {visibleRows.length ? (
                  visibleRows.map((row, rowIndex) => {
                    const absoluteRowIndex = features.pagination
                      ? (page - 1) * pageSize + rowIndex
                      : rowIndex;
                    return (
                      <tr key={getRowKey(row, schema, absoluteRowIndex)}>
                        {columns.map((column) => {
                          const normalizedColumn = { ...column, type: getColumnType(column) };
                          const rawValue = row[column.key];
                          const value = formatCellValue({
                            value: rawValue,
                            rowIndex: absoluteRowIndex,
                            column: normalizedColumn,
                            locale,
                          });
                          const isBadge = normalizedColumn.type === "badge";

                          return (
                            <td
                              key={column.key}
                              style={{ textAlign: getAlignment(column) }}
                              data-label={column.title}
                            >
                              {normalizedColumn.type === "rowNumber" ? (
                                <span className={`row-number ${absoluteRowIndex < 3 ? "highlight" : ""}`}>
                                  {value}
                                </span>
                              ) : isBadge ? (
                                <span className={`badge tone-${getBadgeClassName(column, rawValue)}`}>
                                  {column.badgeMap?.[String(rawValue)]?.label || value}
                                </span>
                              ) : (
                                <span className={column.emphasis ? "cell-emphasis" : undefined}>{value}</span>
                              )}
                            </td>
                          );
                        })}
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan={columns.length}>
                      <div className="empty-state">{schema.emptyText || "目前沒有資料"}</div>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        ) : null}

        {features.pagination && !stateMessage ? (
          <div className="table-footer">
            <span>
              第 {page} / {pageCount} 頁，共 {sortedRows.length} 筆
            </span>
            <div className="pager">
              <button type="button" onClick={() => setPage((value) => Math.max(1, value - 1))} disabled={page <= 1}>
                上一頁
              </button>
              <button
                type="button"
                onClick={() => setPage((value) => Math.min(pageCount, value + 1))}
                disabled={page >= pageCount}
              >
                下一頁
              </button>
            </div>
          </div>
        ) : null}
      </div>
    </section>
  );
}

export function UniversalTable({
  theme = {},
  loading = false,
  error = "",
  locale = "zh-TW",
  ...dataProps
}: UniversalTableProps) {
  const tableTheme = useMemo(() => normalizeTableTheme(theme), [theme]);
  const state = dataProps.state;
  const schema = dataProps.schema ?? null;
  const rows = dataProps.rows ?? [];
  const stateView = state ? TABLE_DATA_STATUS_VIEW[state.status] : null;
  const stateStatusMessage =
    state && stateView !== "ready" ? getDataStateMessage(state.status, state.error) : "";
  const loadingMessage = !state && loading ? getDataStateMessage(DATA_STATUS_LOADING) : "";
  const stateMessage = error || stateStatusMessage || loadingMessage;
  const stateTone: TableStateTone = error || stateView === "error" ? "error" : "neutral";

  if (!schema) {
    return (
      <section
        className={`universal-table density-${tableTheme.density}`}
        style={
          {
            "--table-font-family": tableTheme.fontFamily,
            "--table-title-font-size": tableTheme.titleFontSize,
            "--table-header-bg": tableTheme.headerBackgroundColor,
            "--table-header-text": tableTheme.headerTextColor,
            "--table-row-border": tableTheme.rowBorderColor,
            "--table-card-border": tableTheme.cardBorderColor,
            "--rank-highlight": tableTheme.rankHighlightColor,
            "--value-font-weight": tableTheme.valueFontWeight,
            "--accent-color": tableTheme.accentColor,
          } as TableCssProperties
        }
      >
        <div className="table-shell">
          <div className={`state-row ${stateTone === "error" ? "error" : ""}`.trim()}>
            {stateMessage || getDataStateMessage(DATA_STATUS_IDLE)}
          </div>
        </div>
      </section>
    );
  }

  return (
    <UniversalTableRenderer
      schema={schema}
      rows={rows}
      tableTheme={tableTheme}
      stateMessage={stateMessage}
      stateTone={stateTone}
      locale={locale}
    />
  );
}
