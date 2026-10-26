import React, { useState, useCallback, useRef, useEffect } from "react";
import {
  StyleSheet,
  View,
  Pressable,
  ScrollView,
  Platform,
} from "react-native";
import {
  useNavigation,
  CompositeNavigationProp,
} from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { BottomTabNavigationProp } from "@react-navigation/bottom-tabs";
import { useBottomTabBarHeight } from "@react-navigation/bottom-tabs";
import { useHeaderHeight } from "@react-navigation/elements";
import { Feather } from "@expo/vector-icons";
import { BlurView } from "expo-blur";
import * as Haptics from "expo-haptics";

import { GlobeWebView, GlobeWebViewHandle } from "@/components/GlobeWebView";
import { CountryBottomSheet } from "@/components/CountryBottomSheet";
import { ThemedText } from "@/components/ThemedText";
import { useTheme } from "@/hooks/useTheme";
import { Spacing, BorderRadius, Colors } from "@/constants/theme";
import { Country, countries } from "@/data/countries";
import { RootStackParamList } from "@/navigation/RootStackNavigator";
import { MainTabParamList } from "@/navigation/MainTabNavigator";

type GlobeScreenNavigationProp = CompositeNavigationProp<
  BottomTabNavigationProp<MainTabParamList, "HomeTab">,
  NativeStackNavigationProp<RootStackParamList>
>;

// ── Metric Types ─────────────────────────────────────────────────────────────
type GlobeMetric =
  | "none"
  | "gdp"
  | "gdpGrowth"
  | "inflation"
  | "hdi"
  | "population";

interface MetricOption {
  key: GlobeMetric;
  label: string;
  icon: keyof typeof Feather.glyphMap;
  invert: boolean; // true = higher value is worse (red)
}

const METRICS: MetricOption[] = [
  { key: "none", label: "Default", icon: "globe", invert: false },
  { key: "gdp", label: "GDP", icon: "bar-chart-2", invert: false },
  { key: "gdpGrowth", label: "Growth", icon: "trending-up", invert: false },
  { key: "inflation", label: "Inflation", icon: "percent", invert: true },
  { key: "hdi", label: "HDI", icon: "award", invert: false },
  { key: "population", label: "Pop.", icon: "users", invert: false },
];

function getMetricValue(c: Country, key: GlobeMetric): number {
  switch (key) {
    case "gdp":
      return c.gdp;
    case "gdpGrowth":
      return c.gdpGrowth;
    case "inflation":
      return c.inflation;
    case "hdi":
      return c.hdi;
    case "population":
      return c.population;
    default:
      return 0;
  }
}

// ── ZoomButton ────────────────────────────────────────────────────────────────
interface ZoomButtonProps {
  icon: keyof typeof Feather.glyphMap;
  onPress: () => void;
  testID: string;
  isDark: boolean;
  borderColor: string;
  textColor: string;
}

function ZoomButton({
  icon,
  onPress,
  testID,
  isDark,
  borderColor,
  textColor,
}: ZoomButtonProps) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.zoomButton,
        {
          backgroundColor: isDark
            ? "rgba(26,31,41,0.85)"
            : "rgba(255,255,255,0.9)",
          borderColor,
          opacity: pressed ? 0.7 : 1,
          transform: [{ scale: pressed ? 0.92 : 1 }],
        },
      ]}
      testID={testID}
    >
      <Feather name={icon} size={20} color={textColor} />
    </Pressable>
  );
}

// ── MetricChip ────────────────────────────────────────────────────────────────
interface MetricChipProps {
  option: MetricOption;
  isSelected: boolean;
  onPress: () => void;
  isDark: boolean;
  theme: typeof Colors.dark;
}

function MetricChip({
  option,
  isSelected,
  onPress,
  isDark,
  theme,
}: MetricChipProps) {
  const selBg = isDark ? "rgba(59,130,246,0.28)" : "rgba(21,101,192,0.18)";
  const defBg = isDark ? "rgba(16,24,39,0.82)" : "rgba(255,255,255,0.88)";
  const selBdr = isDark ? "#3B82F6" : "#1565C0";
  const defBdr = isDark ? "rgba(255,255,255,0.14)" : "rgba(0,0,0,0.12)";
  const selClr = isDark ? "#3B82F6" : "#1565C0";
  const defClr = theme.textSecondary;

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        chipStyles.chip,
        {
          backgroundColor: isSelected ? selBg : defBg,
          borderColor: isSelected ? selBdr : defBdr,
          opacity: pressed ? 0.72 : 1,
        },
      ]}
      testID={`chip-metric-${option.key}`}
    >
      <Feather
        name={option.icon}
        size={11}
        color={isSelected ? selClr : defClr}
      />
      <ThemedText
        style={[chipStyles.label, { color: isSelected ? selClr : defClr }]}
      >
        {option.label}
      </ThemedText>
    </Pressable>
  );
}

const chipStyles = StyleSheet.create({
  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 7,
    borderRadius: BorderRadius.full,
    borderWidth: 1,
  },
  label: { fontSize: 11, fontWeight: "600" },
});

// ── GlobeScreen ───────────────────────────────────────────────────────────────
export default function GlobeScreen() {
  const { theme, isDark } = useTheme();
  const navigation = useNavigation<GlobeScreenNavigationProp>();
  const headerHeight = useHeaderHeight();
  const tabBarHeight = useBottomTabBarHeight();
  const globeRef = useRef<GlobeWebViewHandle>(null);
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [selectedCountry, setSelectedCountry] = useState<Country | null>(null);
  const [showSheet, setShowSheet] = useState(false);
  const [metricKey, setMetricKey] = useState<GlobeMetric>("none");

  useEffect(() => {
    return () => {
      if (closeTimerRef.current !== null) clearTimeout(closeTimerRef.current);
    };
  }, []);

  // Apply metric coloring whenever metricKey changes
  useEffect(() => {
    if (metricKey === "none") {
      globeRef.current?.setMetric(null);
      return;
    }
    const option = METRICS.find((m) => m.key === metricKey);
    if (!option) return;
    const values: Record<string, number> = {};
    countries.forEach((c) => {
      values[c.code] = getMetricValue(c, metricKey);
    });
    globeRef.current?.setMetric({ values, invert: option.invert });
  }, [metricKey]);

  const handleCountrySelect = useCallback((country: Country | null) => {
    setSelectedCountry(country);
    setShowSheet(!!country);
    if (country && Platform.OS !== "web") {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    }
  }, []);

  const handleClose = useCallback(() => {
    setShowSheet(false);
    if (closeTimerRef.current !== null) clearTimeout(closeTimerRef.current);
    closeTimerRef.current = setTimeout(() => {
      setSelectedCountry(null);
      closeTimerRef.current = null;
    }, 300);
  }, []);

  const handleViewDetails = useCallback(
    (country: Country) => {
      setShowSheet(false);
      navigation.navigate("CountryDetail", { countryId: country.id });
    },
    [navigation],
  );

  const handleZoom = useCallback((action: "in" | "out" | "reset") => {
    if (Platform.OS !== "web") Haptics.selectionAsync().catch(() => {});
    if (action === "in") globeRef.current?.zoomIn();
    else if (action === "out") globeRef.current?.zoomOut();
    else globeRef.current?.resetZoom();
  }, []);

  const handleMetricChange = useCallback((key: GlobeMetric) => {
    if (Platform.OS !== "web") Haptics.selectionAsync().catch(() => {});
    setMetricKey((prev) => (prev === key ? "none" : key));
  }, []);

  const activeMetric = METRICS.find((m) => m.key === metricKey);
  const hintText =
    metricKey === "none"
      ? "Drag to rotate  ·  Two fingers to adjust  ·  Tap a country"
      : `Showing ${activeMetric?.label ?? "metric"}  ·  Two fingers to adjust`;

  return (
    <View style={[styles.container, { backgroundColor: theme.backgroundRoot }]}>
      <GlobeWebView
        ref={globeRef}
        onCountrySelect={handleCountrySelect}
        selectedCountryId={selectedCountry?.code}
        paused={showSheet}
      />

      {/* Hint pill */}
      <View
        style={[
          styles.hintContainer,
          { top: headerHeight + Spacing.md, pointerEvents: "none" },
        ]}
      >
        <View style={styles.hintWrap}>
          {Platform.OS === "ios" ? (
            <BlurView
              intensity={60}
              tint={isDark ? "dark" : "light"}
              style={styles.hintBlur}
            >
              <ThemedText
                style={[styles.hintText, { color: theme.textSecondary }]}
              >
                {hintText}
              </ThemedText>
            </BlurView>
          ) : (
            <View
              style={[
                styles.hintBlur,
                {
                  backgroundColor: isDark
                    ? "rgba(26,31,41,0.80)"
                    : "rgba(255,255,255,0.85)",
                },
              ]}
            >
              <ThemedText
                style={[styles.hintText, { color: theme.textSecondary }]}
              >
                {hintText}
              </ThemedText>
            </View>
          )}
        </View>
      </View>

      {/* Metric selector chips row */}
      <View style={[styles.metricRow, { bottom: tabBarHeight + Spacing.sm }]}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={{ pointerEvents: "box-none" }}
          contentContainerStyle={styles.metricScroll}
        >
          {METRICS.map((m) => (
            <MetricChip
              key={m.key}
              option={m}
              isSelected={metricKey === m.key}
              onPress={() => handleMetricChange(m.key)}
              isDark={isDark}
              theme={theme}
            />
          ))}
        </ScrollView>
      </View>

      {/* Zoom controls */}
      <View
        style={[
          styles.zoomControls,
          { bottom: tabBarHeight + Spacing.lg + 56, right: Spacing.lg },
        ]}
      >
        <ZoomButton
          icon="plus"
          onPress={() => handleZoom("in")}
          testID="button-zoom-in"
          isDark={isDark}
          borderColor={theme.border}
          textColor={theme.text}
        />
        <View style={[styles.zoomDivider, { backgroundColor: theme.border }]} />
        <ZoomButton
          icon="minus"
          onPress={() => handleZoom("out")}
          testID="button-zoom-out"
          isDark={isDark}
          borderColor={theme.border}
          textColor={theme.text}
        />
        <View style={[styles.zoomDivider, { backgroundColor: theme.border }]} />
        <ZoomButton
          icon="maximize-2"
          onPress={() => handleZoom("reset")}
          testID="button-zoom-reset"
          isDark={isDark}
          borderColor={theme.border}
          textColor={theme.text}
        />
      </View>

      <CountryBottomSheet
        country={selectedCountry}
        onClose={handleClose}
        onViewDetails={handleViewDetails}
        isVisible={showSheet}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  hintContainer: {
    position: "absolute",
    left: 0,
    right: 0,
    alignItems: "center",
  },
  hintWrap: { borderRadius: BorderRadius.full, overflow: "hidden" },
  hintBlur: { paddingHorizontal: Spacing.lg, paddingVertical: Spacing.sm },
  hintText: { fontSize: 12, fontWeight: "500" },
  metricRow: {
    position: "absolute",
    left: 0,
    right: 0,
  },
  metricScroll: {
    paddingHorizontal: Spacing.md,
    gap: Spacing.xs,
  },
  zoomControls: {
    position: "absolute",
    borderRadius: BorderRadius.lg,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "rgba(128,128,128,0.18)",
  },
  zoomButton: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
  },
  zoomDivider: {
    height: 1,
    width: "100%",
    opacity: 0.3,
  },
});
