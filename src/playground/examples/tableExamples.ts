import type {
  UniversalTableRows,
  UniversalTableSchema,
  UniversalTableThemeInput,
} from "../../lib";

export const rankingSchema = {
  version: "1.0",
  component: "UniversalTable",
  id: "topVenues",
  title: "場域 TOP5",
  subtitle: "依銷售額排序，資料保持 raw value，由元件格式化",
  dataKey: "topVenues",
  emptyText: "目前沒有符合條件的場域資料。",
  columns: [
    { key: "rank", title: "排名", type: "rowNumber", width: 64, align: "left" },
    { key: "name", title: "場域", type: "text", minWidth: 180, align: "left" },
    {
      key: "amount",
      title: "銷售額",
      type: "currency",
      currency: "TWD",
      width: 136,
      align: "right",
      emphasis: true,
    },
    { key: "conversionRate", title: "轉換率", type: "percent", digits: 1, width: 112, align: "right" },
  ],
  features: {
    pagination: false,
    sorting: true,
    search: false,
  },
} satisfies UniversalTableSchema;

export const orderSchema = {
  version: "1.0",
  component: "UniversalTable",
  id: "orders",
  title: "訂單明細",
  subtitle: "展示搜尋、排序、分頁與 badge formatter",
  dataKey: "orders",
  emptyText: "沒有符合搜尋條件的訂單。",
  columns: [
    { key: "orderNo", title: "訂單編號", type: "text", minWidth: 150 },
    { key: "venue", title: "場域", type: "text", minWidth: 160 },
    { key: "amount", title: "金額", type: "currency", currency: "TWD", align: "right", emphasis: true },
    {
      key: "status",
      title: "狀態",
      type: "badge",
      align: "center",
      badgeMap: {
        paid: { label: "已付款", tone: "success" },
        pending: { label: "待處理", tone: "warning" },
        refunded: { label: "已退款", tone: "danger" },
      },
    },
    { key: "createdAt", title: "建立時間", type: "datetime", minWidth: 170 },
  ],
  features: {
    pagination: true,
    pageSize: 5,
    sorting: true,
    search: true,
  },
} satisfies UniversalTableSchema;

export const topVenueRows = [
  { id: "venue-001", name: "台北信義店", amount: 128900, conversionRate: 18.2 },
  { id: "venue-002", name: "新竹巨城店", amount: 113420, conversionRate: 15.8 },
  { id: "venue-003", name: "台中公益店", amount: 98220, conversionRate: 14.3 },
  { id: "venue-004", name: "高雄夢時代店", amount: 87200, conversionRate: 12.7 },
  { id: "venue-005", name: "台南西門店", amount: 75430, conversionRate: 11.9 },
] satisfies UniversalTableRows;

export const orderRows = [
  { id: "order-001", orderNo: "BK-20260624-001", venue: "台北信義店", amount: 1280, status: "paid", createdAt: "2026-06-24T09:22:00+08:00" },
  { id: "order-002", orderNo: "BK-20260624-002", venue: "新竹巨城店", amount: 890, status: "pending", createdAt: "2026-06-24T10:08:00+08:00" },
  { id: "order-003", orderNo: "BK-20260624-003", venue: "台中公益店", amount: 3100, status: "paid", createdAt: "2026-06-24T10:41:00+08:00" },
  { id: "order-004", orderNo: "BK-20260624-004", venue: "高雄夢時代店", amount: 560, status: "refunded", createdAt: "2026-06-24T11:18:00+08:00" },
  { id: "order-005", orderNo: "BK-20260624-005", venue: "台南西門店", amount: 1480, status: "paid", createdAt: "2026-06-24T12:07:00+08:00" },
  { id: "order-006", orderNo: "BK-20260624-006", venue: "台北信義店", amount: 2280, status: "paid", createdAt: "2026-06-24T13:16:00+08:00" },
  { id: "order-007", orderNo: "BK-20260624-007", venue: "新竹巨城店", amount: 760, status: "pending", createdAt: "2026-06-24T14:32:00+08:00" },
  { id: "order-008", orderNo: "BK-20260624-008", venue: "台中公益店", amount: 990, status: "paid", createdAt: "2026-06-24T15:01:00+08:00" },
  { id: "order-009", orderNo: "BK-20260624-009", venue: "高雄夢時代店", amount: 1810, status: "paid", createdAt: "2026-06-24T15:45:00+08:00" },
  { id: "order-010", orderNo: "BK-20260624-010", venue: "台南西門店", amount: 420, status: "refunded", createdAt: "2026-06-24T16:20:00+08:00" },
  { id: "order-011", orderNo: "BK-20260624-011", venue: "台北信義店", amount: 3360, status: "paid", createdAt: "2026-06-24T16:55:00+08:00" },
] satisfies UniversalTableRows;

export const tableTheme = {
  table: {
    density: "compact",
    fontFamily: "inherit",
    titleFontSize: "0.95rem",
    headerBackgroundColor: "#F7FAFD",
    headerTextColor: "#344054",
    rowBorderColor: "#EEF3F7",
    cardBorderColor: "#DCE5ED",
    rankHighlightColor: "#A05C00",
    valueFontWeight: 700,
    accentColor: "#0A4C96",
  },
} satisfies UniversalTableThemeInput;
