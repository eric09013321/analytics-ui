import type { UniversalTableThemeInput, UniversalTableThemeTokens } from "./tableContract";

type NormalizedTableTheme = Required<UniversalTableThemeTokens>;

const ALLOWED_TABLE_THEME_KEYS = new Set<keyof UniversalTableThemeTokens>([
  "density",
  "fontFamily",
  "titleFontSize",
  "headerBackgroundColor",
  "headerTextColor",
  "rowBorderColor",
  "cardBorderColor",
  "rankHighlightColor",
  "valueFontWeight",
  "accentColor",
]);

export const defaultTableTheme = {
  density: "compact",
  fontFamily: "inherit",
  titleFontSize: "0.95rem",
  headerBackgroundColor: "#F7FAFD",
  headerTextColor: "#344054",
  rowBorderColor: "#E7EEF5",
  cardBorderColor: "#DCE5ED",
  rankHighlightColor: "#A05C00",
  valueFontWeight: 700,
  accentColor: "#0A4C96",
} satisfies NormalizedTableTheme;

const resolveThemeTokens = (theme: UniversalTableThemeInput): UniversalTableThemeTokens => {
  if ("table" in theme && theme.table) return theme.table;
  return theme as UniversalTableThemeTokens;
};

export const normalizeTableTheme = (
  theme: UniversalTableThemeInput = {}
): NormalizedTableTheme => {
  const input = resolveThemeTokens(theme);
  const safeTheme: NormalizedTableTheme = { ...defaultTableTheme };

  Object.entries(input || {}).forEach(([key, value]) => {
    if (ALLOWED_TABLE_THEME_KEYS.has(key as keyof UniversalTableThemeTokens)) {
      (safeTheme as Record<string, string | number>)[key] = value as string | number;
    }
  });

  return safeTheme;
};
