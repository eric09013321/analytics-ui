import React from "react";
import { ListChecks, Table2 } from "lucide-react";

const contractHighlights = [
  "allowlist 欄位 type",
  "raw data formatter",
  "受控 theme token",
  "schema validation",
];

export function SideNav({ navEntries, activeNavKey, onNavChange }) {
  return (
    <aside className="side-panel">
      <div className="brand-row">
        <Table2 size={22} aria-hidden="true" />
        <div>
          <h1>UniversalTable PoC</h1>
          <p>schema + rows + theme</p>
        </div>
      </div>

      <div className="control-group" aria-label="範例切換">
        {navEntries.map(([key, item]) => (
          <button
            key={key}
            className={activeNavKey === key ? "is-active" : ""}
            type="button"
            onClick={() => onNavChange(key)}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div className="contract-list">
        {contractHighlights.map((label) => (
          <div key={label}>
            <ListChecks size={17} aria-hidden="true" />
            <span>{label}</span>
          </div>
        ))}
      </div>
    </aside>
  );
}
