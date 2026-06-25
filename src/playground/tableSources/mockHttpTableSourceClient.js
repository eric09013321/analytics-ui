const MOCK_HTTP_DELAY_MS = 180;
const DEFAULT_SUCCESS_STATUS = 200;

const HTTP_STATUS_TEXT = {
  400: "Bad Request",
  401: "Unauthorized",
  403: "Forbidden",
  404: "Not Found",
  500: "Internal Server Error",
  502: "Bad Gateway",
  503: "Service Unavailable",
};

const cloneResponse = (value) => JSON.parse(JSON.stringify(value));

const hasOwn = (value, key) => Object.prototype.hasOwnProperty.call(value, key);

const waitForMockHttp = (delayMs) =>
  new Promise((resolve) => {
    globalThis.setTimeout(resolve, delayMs);
  });

const createMockHttpError = ({ path, status }) => {
  const statusText = HTTP_STATUS_TEXT[status] || "HTTP Error";
  const error = new Error(`GET ${path} returned ${status} ${statusText}`);
  error.status = status;
  error.statusText = statusText;
  error.path = path;
  return error;
};

const validateMockStatus = (status) => {
  if (Number.isInteger(status) && status >= 100 && status <= 599) return status;
  throw new Error(`mockStatus must be an HTTP status code from 100 to 599, received: ${status}`);
};

const createDefaultPath = (sourceKey) => `/api/table-sources/${sourceKey}`;

export const createMockHttpTableSourceClient = ({
  defaultResponsesBySourceKey = {},
  delayMs = MOCK_HTTP_DELAY_MS,
  defaultStatus = DEFAULT_SUCCESS_STATUS,
  createPath = createDefaultPath,
} = {}) => {
  const initialResponsesBySourceKey = cloneResponse(defaultResponsesBySourceKey);
  let responsesBySourceKey = cloneResponse(initialResponsesBySourceKey);
  const statusBySourceKey = {};

  return {
    async getTableContract(sourceKey, options = {}) {
      const path = options.path ?? createPath(sourceKey);
      const mockStatus = validateMockStatus(
        options.mockStatus ?? statusBySourceKey[sourceKey] ?? defaultStatus
      );

      await waitForMockHttp(delayMs);

      if (mockStatus >= 400) {
        throw createMockHttpError({ path, status: mockStatus });
      }

      if (!hasOwn(responsesBySourceKey, sourceKey)) {
        throw createMockHttpError({ path, status: 404 });
      }

      return cloneResponse(responsesBySourceKey[sourceKey]);
    },

    getMockResponse(sourceKey) {
      return hasOwn(responsesBySourceKey, sourceKey)
        ? cloneResponse(responsesBySourceKey[sourceKey])
        : null;
    },

    setMockResponse(sourceKey, response) {
      responsesBySourceKey = {
        ...responsesBySourceKey,
        [sourceKey]: cloneResponse(response),
      };
    },

    patchMockResponse(sourceKey, partialResponse) {
      const currentResponse = hasOwn(responsesBySourceKey, sourceKey)
        ? responsesBySourceKey[sourceKey]
        : {};
      responsesBySourceKey = {
        ...responsesBySourceKey,
        [sourceKey]: {
          ...currentResponse,
          ...cloneResponse(partialResponse),
        },
      };
    },

    resetMockResponse(sourceKey) {
      if (hasOwn(initialResponsesBySourceKey, sourceKey)) {
        responsesBySourceKey = {
          ...responsesBySourceKey,
          [sourceKey]: cloneResponse(initialResponsesBySourceKey[sourceKey]),
        };
        return;
      }

      const { [sourceKey]: _removed, ...nextResponsesBySourceKey } = responsesBySourceKey;
      responsesBySourceKey = nextResponsesBySourceKey;
    },

    resetAllMockResponses() {
      responsesBySourceKey = cloneResponse(initialResponsesBySourceKey);
    },

    setMockStatus(sourceKey, status) {
      statusBySourceKey[sourceKey] = validateMockStatus(status);
    },

    resetMockStatus(sourceKey) {
      delete statusBySourceKey[sourceKey];
    },

    getMockStatus(sourceKey) {
      return statusBySourceKey[sourceKey] ?? defaultStatus;
    },
  };
};

export const createMockHttpTableSource = ({
  sourceKey,
  label,
  mockStatus,
  client,
}) => ({
  label,
  async load(options = {}) {
    return client.getTableContract(sourceKey, {
      ...options,
      mockStatus: options.mockStatus ?? mockStatus,
    });
  },
});

export const createMockHttpTableSources = ({
  sourceConfigs,
  client,
  mockStatusBySourceKey = {},
}) =>
  Object.fromEntries(
    sourceConfigs.map((sourceConfig) => [
      sourceConfig.sourceKey,
      createMockHttpTableSource({
        sourceKey: sourceConfig.sourceKey,
        label: sourceConfig.label,
        mockStatus: mockStatusBySourceKey[sourceConfig.sourceKey],
        client,
      }),
    ])
  );
