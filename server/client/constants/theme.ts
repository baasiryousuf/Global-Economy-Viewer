import { Platform } from "react-native";

const tintColorLight = "#1565C0";
const tintColorDark = "#3B82F6";

export const Colors = {
  light: {
    text: "#0F1419",
    textSecondary: "#5C6370",
    textTertiary: "#9CA3AF",
    buttonText: "#FFFFFF",
    tabIconDefault: "#687076",
    tabIconSelected: tintColorLight,
    link: "#1565C0",
    backgroundRoot: "#F0F4F8",
    backgroundDefault: "#FFFFFF",
    backgroundSecondary: "#E8EEF4",
    backgroundTertiary: "#D1DCE8",
    primary: "#1565C0",
    primaryLight: "#E3F0FF",
    secondary: "#0D7A3E",
    secondaryLight: "#E0F5EC",
    accent: "#7C3AED",
    accentLight: "#EDE9FE",
    border: "#D1DCE8",
    borderLight: "#E8EEF4",
    error: "#DC2626",
    errorLight: "#FEE2E2",
    warning: "#D97706",
    warningLight: "#FEF3C7",
    success: "#059669",
    successLight: "#D1FAE5",
    surface: "#FFFFFF",
    surfaceVariant: "#F0F4F8",
    surfaceElevated: "#FFFFFF",
    overlay: "rgba(0,0,0,0.5)",
  },
  dark: {
    text: "#E8EAF0",
    textSecondary: "#9BA3B4",
    textTertiary: "#6B7280",
    buttonText: "#FFFFFF",
    tabIconDefault: "#9BA1A6",
    tabIconSelected: tintColorDark,
    link: "#3B82F6",
    backgroundRoot: "#070C14",
    backgroundDefault: "#101827",
    backgroundSecondary: "#182032",
    backgroundTertiary: "#1E2940",
    primary: "#3B82F6",
    primaryLight: "#1E3A5F",
    secondary: "#10B981",
    secondaryLight: "#064E3B",
    accent: "#A78BFA",
    accentLight: "#2E1065",
    border: "#1E2940",
    borderLight: "#182032",
    error: "#EF4444",
    errorLight: "#450A0A",
    warning: "#F59E0B",
    warningLight: "#451A03",
    success: "#10B981",
    successLight: "#064E3B",
    surface: "#101827",
    surfaceVariant: "#182032",
    surfaceElevated: "#182032",
    overlay: "rgba(0,0,0,0.75)",
  },
};

export const ChartColors = [
  "#3B82F6",
  "#10B981",
  "#F59E0B",
  "#EF4444",
  "#A78BFA",
  "#F97316",
  "#06B6D4",
  "#EC4899",
  "#84CC16",
  "#6366F1",
];

export const RegionColors: Record<string, string> = {
  "North America": "#3B82F6",
  "Europe": "#A78BFA",
  "Asia": "#F59E0B",
  "South America": "#10B981",
  "Africa": "#EF4444",
  "Middle East": "#F97316",
  "Oceania": "#06B6D4",
};

export const IncomeColors: Record<string, string> = {
  "High": "#3B82F6",
  "Upper-Middle": "#10B981",
  "Lower-Middle": "#F59E0B",
  "Low": "#EF4444",
};

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  "2xl": 24,
  "3xl": 32,
  "4xl": 40,
  "5xl": 48,
  inputHeight: 48,
  buttonHeight: 52,
};

export const BorderRadius = {
  xs: 6,
  sm: 10,
  md: 14,
  lg: 18,
  xl: 24,
  "2xl": 32,
  "3xl": 44,
  full: 9999,
};

export const Typography = {
  display: {
    fontSize: 32,
    lineHeight: 40,
    fontWeight: "700" as const,
  },
  h1: {
    fontSize: 28,
    lineHeight: 36,
    fontWeight: "700" as const,
  },
  h2: {
    fontSize: 24,
    lineHeight: 32,
    fontWeight: "700" as const,
  },
  h3: {
    fontSize: 20,
    lineHeight: 28,
    fontWeight: "600" as const,
  },
  h4: {
    fontSize: 18,
    lineHeight: 26,
    fontWeight: "600" as const,
  },
  body: {
    fontSize: 16,
    lineHeight: 24,
    fontWeight: "400" as const,
  },
  label: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: "500" as const,
  },
  small: {
    fontSize: 13,
    lineHeight: 18,
    fontWeight: "400" as const,
  },
  caption: {
    fontSize: 11,
    lineHeight: 16,
    fontWeight: "400" as const,
  },
  overline: {
    fontSize: 10,
    lineHeight: 14,
    fontWeight: "600" as const,
    letterSpacing: 1.0,
  },
  link: {
    fontSize: 16,
    lineHeight: 24,
    fontWeight: "400" as const,
  },
};

export const Fonts = Platform.select({
  ios: {
    sans: "system-ui",
    serif: "ui-serif",
    rounded: "ui-rounded",
    mono: "ui-monospace",
  },
  default: {
    sans: "normal",
    serif: "serif",
    rounded: "normal",
    mono: "monospace",
  },
  web: {
    sans: "system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif",
    serif: "Georgia, 'Times New Roman', serif",
    rounded: "'SF Pro Rounded', 'Hiragino Maru Gothic ProN', Meiryo, 'MS PGothic', sans-serif",
    mono: "SFMono-Regular, Menlo, Monaco, Consolas, 'Liberation Mono', 'Courier New', monospace",
  },
});

export const Shadows = {
  bottomSheet: {
    shadowColor: "#000",
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.18,
    shadowRadius: 16,
    elevation: 10,
  },
  card: {
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  elevated: {
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 12,
    elevation: 6,
  },
};
