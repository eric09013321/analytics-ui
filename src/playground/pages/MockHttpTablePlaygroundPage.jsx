import React, { useEffect, useMemo, useState } from "react";
import { Send } from "lucide-react";
import { ContractEditor } from "../components/ContractEditor/ContractEditor";
import { UniversalTable, validateTableHttpResponse } from "../../lib";

const statusOptions = [
  { value: 200, label: "200 OK" },
  { value: 400, label: "400 Bad Request" },
  { value: 401, label: "401 Unauthorized" },
  { value: 403, label: "403 Forbidden" },
  { value: 404, label: "404 Not Found" },
  { value: 500, label: "500 Internal Server Error" },
  { value: 503, label: "503 Service Unavailable" },
];

const formatJson = (value) => JSON.stringify(value, null, 2);

const cloneResponse = (value) => JSON.parse(JSON.stringify(value));

const parseResponseText = (text) => {
  try {
    const value = JSON.parse(text);
    const error = validateTableHttpResponse(value);
    return error ? { value: null, error } : { value, error: "" };
  } catch (error) {
    return { value: null, error: error.message };
  }
};

export function MockHttpTablePlaygroundPage({
  title,
  client,
  sourceKey,
  defaultResponse,
  theme,
}) {
  const defaultResponseText = useMemo(() => formatJson(defaultResponse), [defaultResponse]);
  const [selectedStatus, setSelectedStatus] = useState(200);
  const [responseText, setResponseText] = useState(defaultResponseText);
  const [responseValue, setResponseValue] = useState(() => cloneResponse(defaultResponse));
  const [responseError, setResponseError] = useState("");
  const [tableContract, setTableContract] = useState(() => cloneResponse(defaultResponse));
  const [requestError, setRequestError] = useState("");
  const [requestMessage, setRequestMessage] = useState(
    `GET /api/table-sources/${sourceKey} -> 200 OK`
  );
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    const nextResponse = cloneResponse(defaultResponse);
    client.setMockResponse(sourceKey, nextResponse);
    setResponseText(formatJson(nextResponse));
    setResponseValue(nextResponse);
    setResponseError("");
    setTableContract(nextResponse);
    setRequestError("");
    setRequestMessage(`GET /api/table-sources/${sourceKey} -> 200 OK`);
  }, [client, defaultResponse, sourceKey]);

  const updateResponseText = (nextText) => {
    setResponseText(nextText);
    const result = parseResponseText(nextText);
    setResponseError(result.error);
    if (!result.error) {
      setResponseValue(result.value);
      client.setMockResponse(sourceKey, result.value);
    }
  };

  const resetResponse = () => {
    const nextResponse = cloneResponse(defaultResponse);
    client.setMockResponse(sourceKey, nextResponse);
    setResponseText(formatJson(nextResponse));
    setResponseValue(nextResponse);
    setResponseError("");
  };

  const sendMockRequest = async () => {
    if (selectedStatus < 400 && responseError) return;

    setIsLoading(true);
    setRequestError("");
    setRequestMessage("");

    try {
      if (selectedStatus < 400) {
        client.setMockResponse(sourceKey, responseValue);
      }

      const response = await client.getTableContract(sourceKey, {
        mockStatus: selectedStatus,
      });
      setTableContract(response);
      setRequestMessage(`GET /api/table-sources/${sourceKey} -> ${selectedStatus} OK`);
    } catch (error) {
      setTableContract(null);
      setRequestError(error.message || "Mock request failed");
      setRequestMessage("");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <section className="workspace">
      <section className="mock-http-panel" aria-label="Mock HTTP controls">
        <header>
          <h2>{title}</h2>
        </header>
        <div className="mock-http-controls">
          <label className="mock-status-select">
            <span>HTTP status</span>
            <select
              value={selectedStatus}
              onChange={(event) => setSelectedStatus(Number(event.target.value))}
            >
              {statusOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>
          <button
            type="button"
            onClick={sendMockRequest}
            disabled={isLoading || (selectedStatus < 400 && Boolean(responseError))}
          >
            <Send size={16} aria-hidden="true" />
            Send
          </button>
        </div>
      </section>

      {isLoading ? <div className="source-loading">Loading mock request</div> : null}
      {requestError ? <div className="source-error">{requestError}</div> : null}
      {requestMessage ? <div className="source-loading">{requestMessage}</div> : null}

      {tableContract ? (
        <UniversalTable
          schema={tableContract.schema}
          rows={tableContract.rows}
          theme={theme}
        />
      ) : null}

      <section className="contract-grid single" aria-label="Editable mock response">
        <ContractEditor
          title="Success response"
          value={responseText}
          error={responseError}
          onChange={updateResponseText}
          onReset={resetResponse}
          minRows={24}
        />
      </section>
    </section>
  );
}
