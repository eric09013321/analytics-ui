import React, { useMemo, useState } from "react";
import { AppLayout } from "../layouts/AppLayout";
import { MockHttpTablePlaygroundPage } from "../pages/MockHttpTablePlaygroundPage";
import { TablePlaygroundPage } from "../pages/TablePlaygroundPage";
import { useTableSourceContract } from "../tableSources/useTableSourceContract";
import {
  appTableSources,
  defaultAppTableSourceKey,
  mockHttpPlaygroundConfig,
} from "./tableSourceRegistry";

export function TablePlaygroundApp() {
  const [activeNavKey, setActiveNavKey] = useState(defaultAppTableSourceKey);
  const tableSourceState = useTableSourceContract({
    sources: appTableSources,
    defaultSourceKey: defaultAppTableSourceKey,
  });

  const navEntries = useMemo(
    () => [
      ...tableSourceState.sourceEntries,
      [mockHttpPlaygroundConfig.key, { label: mockHttpPlaygroundConfig.label }],
    ],
    [tableSourceState.sourceEntries]
  );

  const handleNavChange = (nextKey) => {
    setActiveNavKey(nextKey);
    if (appTableSources[nextKey]) {
      tableSourceState.setActiveSourceKey(nextKey);
    }
  };

  const isMockHttpPage = activeNavKey === mockHttpPlaygroundConfig.key;

  return (
    <AppLayout
      navEntries={navEntries}
      activeNavKey={activeNavKey}
      onNavChange={handleNavChange}
    >
      {isMockHttpPage ? (
        <MockHttpTablePlaygroundPage
          title={mockHttpPlaygroundConfig.title}
          client={mockHttpPlaygroundConfig.client}
          sourceKey={mockHttpPlaygroundConfig.sourceKey}
          defaultResponse={mockHttpPlaygroundConfig.defaultResponse}
          theme={mockHttpPlaygroundConfig.theme}
        />
      ) : (
        <TablePlaygroundPage
          loadError={tableSourceState.loadError}
          isLoading={tableSourceState.isLoading}
          isLoaded={tableSourceState.isLoaded}
          tableContract={tableSourceState.tableContract}
          editors={tableSourceState.editors}
        />
      )}
    </AppLayout>
  );
}
