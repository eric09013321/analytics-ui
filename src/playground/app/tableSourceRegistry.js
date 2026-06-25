import {
  createMockHttpTableSourceClient,
  createMockHttpTableSources,
} from "../tableSources/mockHttpTableSourceClient";
import {
  orderRows,
  orderSchema,
  rankingSchema,
  tableTheme,
  topVenueRows,
} from "../examples/tableExamples";

const defaultResponsesBySourceKey = {
  ranking: {
    schema: rankingSchema,
    rows: topVenueRows,
    theme: tableTheme,
  },
  orders: {
    schema: orderSchema,
    rows: orderRows,
    theme: tableTheme,
  },
};

const sourceConfigs = [
  { sourceKey: "ranking", label: "排行表格" },
  { sourceKey: "orders", label: "明細表格" },
];

const mockHttpPlaygroundSourceKey = "mock-http-table";
const mockHttpPlaygroundDefaultResponse = {
  schema: rankingSchema,
  rows: topVenueRows,
};

export const appMockHttpClient = createMockHttpTableSourceClient({
  defaultResponsesBySourceKey,
});

export const appTableSources = createMockHttpTableSources({
  sourceConfigs,
  client: appMockHttpClient,
});

export const mockHttpPlaygroundConfig = {
  key: "mock-http-playground",
  label: "Mock HTTP 模擬",
  title: "Mock HTTP 訪問模擬",
  sourceKey: mockHttpPlaygroundSourceKey,
  defaultResponse: mockHttpPlaygroundDefaultResponse,
  theme: tableTheme,
  client: createMockHttpTableSourceClient({
    defaultResponsesBySourceKey: {
      [mockHttpPlaygroundSourceKey]: mockHttpPlaygroundDefaultResponse,
    },
  }),
};

export const defaultAppTableSourceKey = "ranking";
