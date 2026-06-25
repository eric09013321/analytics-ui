import { useEffect, useMemo, useState } from "react";
import {
  validateTableRows,
  validateTableSchemaInput,
  validateTableThemeInput,
} from "../../lib";

const formatJson = (value) => JSON.stringify(value, null, 2);

const parseEditorValue = (text, validator) => {
  try {
    const nextValue = JSON.parse(text);
    const validationError = validator(nextValue);
    if (validationError) {
      return { value: null, error: validationError };
    }
    return { value: nextValue, error: "" };
  } catch (error) {
    return { value: null, error: error.message };
  }
};

export function useTableSourceContract({ sources, defaultSourceKey }) {
  const sourceEntries = useMemo(() => Object.entries(sources), [sources]);
  const [activeSourceKey, setActiveSourceKey] = useState(defaultSourceKey);
  const [loadedContract, setLoadedContract] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [schemaText, setSchemaText] = useState("");
  const [rowsText, setRowsText] = useState("");
  const [themeText, setThemeText] = useState("");
  const [schemaValue, setSchemaValue] = useState(null);
  const [rowsValue, setRowsValue] = useState([]);
  const [themeValue, setThemeValue] = useState(null);
  const [schemaError, setSchemaError] = useState("");
  const [rowsError, setRowsError] = useState("");
  const [themeError, setThemeError] = useState("");

  useEffect(() => {
    let isCurrent = true;
    const selectedSource = sources[activeSourceKey];

    const loadSource = async () => {
      setIsLoading(true);
      setLoadError("");
      setLoadedContract(null);
      setSchemaValue(null);
      setRowsValue([]);
      setThemeValue(null);
      try {
        if (!selectedSource) {
          throw new Error(`Unknown table source: ${activeSourceKey}`);
        }
        const contract = await selectedSource.load();
        if (!isCurrent) return;
        setLoadedContract(contract);
        setSchemaText(formatJson(contract.schema));
        setRowsText(formatJson(contract.rows));
        setThemeText(formatJson(contract.theme));
        setSchemaValue(contract.schema);
        setRowsValue(contract.rows);
        setThemeValue(contract.theme);
        setSchemaError("");
        setRowsError("");
        setThemeError("");
      } catch (error) {
        if (!isCurrent) return;
        setLoadError(error.message || "Failed to load table source");
        setLoadedContract(null);
        setSchemaValue(null);
        setRowsValue([]);
        setThemeValue(null);
      } finally {
        if (isCurrent) {
          setIsLoading(false);
        }
      }
    };

    loadSource();

    return () => {
      isCurrent = false;
    };
  }, [activeSourceKey, sources]);

  const updateSchemaText = (nextText) => {
    setSchemaText(nextText);
    const result = parseEditorValue(nextText, validateTableSchemaInput);
    setSchemaError(result.error);
    if (!result.error) setSchemaValue(result.value);
  };

  const updateRowsText = (nextText) => {
    setRowsText(nextText);
    const result = parseEditorValue(nextText, validateTableRows);
    setRowsError(result.error);
    if (!result.error) setRowsValue(result.value);
  };

  const updateThemeText = (nextText) => {
    setThemeText(nextText);
    const result = parseEditorValue(nextText, validateTableThemeInput);
    setThemeError(result.error);
    if (!result.error) setThemeValue(result.value);
  };

  return {
    sourceEntries,
    activeSourceKey,
    setActiveSourceKey,
    loadError,
    isLoading,
    isLoaded: Boolean(schemaValue && themeValue),
    tableContract: {
      schema: schemaValue,
      rows: rowsValue,
      theme: themeValue,
    },
    editors: {
      schema: {
        text: schemaText,
        error: schemaError,
        update: updateSchemaText,
        reset: () => updateSchemaText(formatJson(loadedContract?.schema || {})),
      },
      rows: {
        text: rowsText,
        error: rowsError,
        update: updateRowsText,
        reset: () => updateRowsText(formatJson(loadedContract?.rows || [])),
      },
      theme: {
        text: themeText,
        error: themeError,
        update: updateThemeText,
        reset: () => updateThemeText(formatJson(loadedContract?.theme || {})),
      },
    },
  };
}
