import {
  isPlainObject,
  SUPPORTED_ALIGNMENTS,
  SUPPORTED_COLUMN_TYPES,
  SUPPORTED_FEATURES,
} from "./tableContract";

const SUPPORTED_SCHEMA_FEATURE_KEYS = [...SUPPORTED_FEATURES, "pageSize"] as const;

export type TableSchemaValidationResult = {
  valid: boolean;
  errors: string[];
  warnings: string[];
};

export const validateTableSchema = (schema: unknown): TableSchemaValidationResult => {
  const errors: string[] = [];
  const warnings: string[] = [];

  if (!isPlainObject(schema)) {
    return {
      valid: false,
      errors: ["schema must be an object"],
      warnings,
    };
  }

  if (!schema.version) errors.push("version is required");
  if (schema.component !== "UniversalTable") {
    errors.push('component must be "UniversalTable"');
  }
  if (!schema.id) errors.push("id is required");
  if (!Array.isArray(schema.columns) || schema.columns.length === 0) {
    errors.push("columns must be a non-empty array");
  }

  const columns = Array.isArray(schema.columns) ? schema.columns : [];
  columns.forEach((column, index) => {
    if (!isPlainObject(column)) {
      errors.push(`columns[${index}] must be an object`);
      return;
    }

    if (!column.key) errors.push(`columns[${index}].key is required`);
    if (!column.title) errors.push(`columns[${index}].title is required`);
    if (!column.type) errors.push(`columns[${index}].type is required`);
    if (
      typeof column.type === "string" &&
      !(SUPPORTED_COLUMN_TYPES as readonly string[]).includes(column.type)
    ) {
      warnings.push(`columns[${index}].type "${column.type}" is unsupported and will render as text`);
    }
    if (
      typeof column.align === "string" &&
      !(SUPPORTED_ALIGNMENTS as readonly string[]).includes(column.align)
    ) {
      warnings.push(`columns[${index}].align "${column.align}" is unsupported and will use left`);
    }
  });

  const features = isPlainObject(schema.features) ? schema.features : {};
  Object.keys(features).forEach((featureName) => {
    if (!(SUPPORTED_SCHEMA_FEATURE_KEYS as readonly string[]).includes(featureName)) {
      warnings.push(`feature "${featureName}" is unsupported and will be ignored`);
    }
  });

  return {
    valid: errors.length === 0,
    errors,
    warnings,
  };
};
