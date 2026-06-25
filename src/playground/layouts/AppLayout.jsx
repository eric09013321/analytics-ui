import React from "react";
import { SideNav } from "./AppShell/SideNav";

export function AppLayout({ navEntries, activeNavKey, onNavChange, children }) {
  return (
    <main className="app-shell">
      <SideNav
        navEntries={navEntries}
        activeNavKey={activeNavKey}
        onNavChange={onNavChange}
      />
      {children}
    </main>
  );
}
