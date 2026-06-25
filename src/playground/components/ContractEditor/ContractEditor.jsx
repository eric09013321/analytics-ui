import React from "react";
import { Code2 } from "lucide-react";

export function ContractEditor({ title, value, error, onChange, onReset, minRows = 16 }) {
  return (
    <article className="contract-editor">
      <header>
        <div>
          <Code2 size={16} aria-hidden="true" />
          <h2>{title}</h2>
        </div>
        <button type="button" onClick={onReset}>
          Reset
        </button>
      </header>
      <textarea
        spellCheck="false"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        rows={minRows}
        aria-label={`${title} JSON editor`}
      />
      <div className={`editor-status ${error ? "has-error" : ""}`}>
        {error ? `JSON error: ${error}` : "Valid JSON, applied to table"}
      </div>
    </article>
  );
}
