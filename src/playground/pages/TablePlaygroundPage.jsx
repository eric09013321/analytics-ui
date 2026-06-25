import React from "react";
import { ContractEditor } from "../components/ContractEditor/ContractEditor";
import { UniversalTable } from "../../lib";

export function TablePlaygroundPage({ loadError, isLoading, isLoaded, tableContract, editors }) {
  return (
    <section className="workspace">
      {loadError ? <div className="source-error">{loadError}</div> : null}
      {isLoading ? (
        <div className="source-loading">Loading table source</div>
      ) : isLoaded ? (
        <UniversalTable
          schema={tableContract.schema}
          rows={tableContract.rows}
          theme={tableContract.theme}
        />
      ) : (
        <div className="source-loading">No table source loaded</div>
      )}

      <section className="contract-grid" aria-label="Editable contracts">
        <ContractEditor
          title="Schema"
          value={editors.schema.text}
          error={editors.schema.error}
          onChange={editors.schema.update}
          onReset={editors.schema.reset}
        />
        <ContractEditor
          title="Rows"
          value={editors.rows.text}
          error={editors.rows.error}
          onChange={editors.rows.update}
          onReset={editors.rows.reset}
        />
        <ContractEditor
          title="Theme config"
          value={editors.theme.text}
          error={editors.theme.error}
          onChange={editors.theme.update}
          onReset={editors.theme.reset}
        />
      </section>

    </section>
  );
}
