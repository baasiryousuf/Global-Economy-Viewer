import React, { useMemo, useState } from "react";
import { StyleSheet, View, Pressable, ScrollView } from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";
import Svg, { Rect, Text as SvgText, Line, G } from "react-native-svg";
import { useHeaderHeight } from "@react-navigation/elements";
import { useBottomTabBarHeight } from "@react-navigation/bottom-tabs";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { Feather } from "@expo/vector-icons";

import { ThemedText } from "@/components/ThemedText";
import { useTheme } from "@/hooks/useTheme";
import {
  Spacing,
  BorderRadius,
  Colors,
  ChartColors,
  RegionColors,
} from "@/constants/theme";
import { countries, formatCurrency, Country } from "@/data/countries";
import { RootStackParamList } from "@/navigation/RootStackNavigator";

type NavProp = NativeStackNavigationProp<RootStackParamList>;

type IndicatorKey =
  | "gdp"
  | "gdpGrowth"
  | "perCapita"
  | "inflation"
  | "unemployment"
  | "governmentDebt"
  | "hdi"
  | "tradeBalance"
  | "currentAccount";

interface IndicatorDef {
  key: IndicatorKey;
  label: string;
  shortLabel: string;
  icon: keyof typeof Feather.glyphMap;
  format: (c: Country) => string;
  getValue: (c: Country) => number;
  higherIsBetter: boolean;
  unit: string;
}

const INDICATORS: IndicatorDef[] = [
  {
    key: "gdp",
    label: "GDP",
    shortLabel: "GDP",
    icon: "bar-chart-2",
    format: (c) => c.gdpFormatted,
    getValue: (c) => c.gdp / 1e9,
    higherIsBetter: true,
    unit: "B USD",
  },
  {
    key: "gdpGrowth",
    label: "GDP Growth",
    shortLabel: "Growth",
    icon: "trending-up",
    format: (c) => `${c.gdpGrowth > 0 ? "+" : ""}${c.gdpGrowth.toFixed(1)}%`,
    getValue: (c) => c.gdpGrowth,
    higherIsBetter: true,
    unit: "%",
  },
  {
    key: "perCapita",
    label: "GDP Per Capita",
    shortLabel: "Per Cap.",
    icon: "dollar-sign",
    format: (c) => c.perCapitaFormatted,
    getValue: (c) => c.perCapita,
    higherIsBetter: true,
    unit: "USD",
  },
  {
    key: "inflation",
    label: "Inflation",
    shortLabel: "Inflation",
    icon: "percent",
    format: (c) => `${c.inflation.toFixed(1)}%`,
    getValue: (c) => c.inflation,
    higherIsBetter: false,
    unit: "%",
  },
  {
    key: "unemployment",
    label: "Unemployment",
    shortLabel: "Unemp.",
    icon: "users",
    format: (c) => `${c.unemployment.toFixed(1)}%`,
    getValue: (c) => c.unemployment,
    higherIsBetter: false,
    unit: "%",
  },
  {
    key: "governmentDebt",
    label: "Government Debt",
    shortLabel: "Gov. Debt",
    icon: "credit-card",
    format: (c) => `${c.governmentDebt.toFixed(0)}%`,
    getValue: (c) => c.governmentDebt,
    higherIsBetter: false,
    unit: "% GDP",
  },
  {
    key: "hdi",
    label: "Human Dev. Index",
    shortLabel: "HDI",
    icon: "award",
    format: (c) => c.hdi.toFixed(3),
    getValue: (c) => c.hdi,
    higherIsBetter: true,
    unit: "0-1",
  },
  {
    key: "tradeBalance",
    label: "Trade Balance",
    shortLabel: "Trade",
    icon: "shuffle",
    format: (c) => `$${c.tradeBalance.toFixed(0)}B`,
    getValue: (c) => c.tradeBalance,
    higherIsBetter: true,
    unit: "$B",
  },
  {
    key: "currentAccount",
    label: "Current Account",
    shortLabel: "C. Acct",
    icon: "globe",
    format: (c) =>
      `${c.currentAccount > 0 ? "+" : ""}${c.currentAccount.toFixed(1)}%`,
    getValue: (c) => c.currentAccount,
    higherIsBetter: true,
    unit: "% GDP",
  },
];

const TOP_N = 12;

function HorizontalBarChart({
  data,
  color,
  isDark,
  theme,
}: {
  data: { label: string; value: number; flag: string; label2?: string }[];
  color: string;
  isDark: boolean;
  theme: typeof Colors.dark;
}) {
  const maxVal = Math.max(...data.map((d) => Math.abs(d.value)));
  const barH = 22;
  const gap = 4;
  const leftPad = 64;
  const rightPad = 60;
  const totalW = 320;
  const barW = totalW - leftPad - rightPad;
  const height = data.length * (barH + gap);
  const gridColor = isDark ? "rgba(255,255,255,0.07)" : "rgba(0,0,0,0.05)";

  return (
    <Svg width={totalW} height={height + 4}>
      {data.map((d, i) => {
        const y = i * (barH + gap);
        const ratio = maxVal > 0 ? Math.abs(d.value) / maxVal : 0;
        const w = Math.max(ratio * barW, 2);
        const isPos = d.value >= 0;
        const barColor = isPos
          ? color
          : isDark
            ? Colors.dark.error
            : Colors.light.error;
        return (
          <G key={d.label} y={y}>
            <SvgText
              x={leftPad - 6}
              y={barH / 2 + 4}
              fontSize={11}
              fill={theme.text}
              textAnchor="end"
            >
              {d.flag} {d.label.length > 7 ? d.label.slice(0, 7) : d.label}
            </SvgText>
            <Rect
              x={leftPad}
              y={2}
              width={w}
              height={barH - 4}
              rx={3}
              fill={barColor}
              fillOpacity={0.85}
            />
            <SvgText
              x={leftPad + w + 5}
              y={barH / 2 + 4}
              fontSize={10}
              fill={barColor}
              fontWeight="600"
            >
              {d.label2 ?? String(d.value.toFixed(1))}
            </SvgText>
          </G>
        );
      })}
    </Svg>
  );
}

function GlobalStatRow({
  label,
  value,
  icon,
  color,
  theme,
}: {
  label: string;
  value: string;
  icon: keyof typeof Feather.glyphMap;
  color: string;
  theme: typeof Colors.dark;
}) {
  return (
    <View style={[gStatStyles.row, { backgroundColor: theme.surface }]}>
      <View style={[gStatStyles.iconBox, { backgroundColor: color + "20" }]}>
        <Feather name={icon} size={16} color={color} />
      </View>
      <View style={gStatStyles.info}>
        <ThemedText style={[gStatStyles.label, { color: theme.textSecondary }]}>
          {label}
        </ThemedText>
        <ThemedText style={[gStatStyles.value, { color: theme.text }]}>
          {value}
        </ThemedText>
      </View>
    </View>
  );
}

const gStatStyles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    padding: Spacing.md,
    borderRadius: BorderRadius.lg,
    gap: Spacing.md,
    flex: 1,
  },
  iconBox: {
    width: 36,
    height: 36,
    borderRadius: BorderRadius.sm,
    alignItems: "center",
    justifyContent: "center",
  },
  label: { fontSize: 11, letterSpacing: 0.3 },
  value: { fontSize: 15, fontWeight: "700", marginTop: 2 },
  info: { flex: 1 },
});

function RankingRow({
  rank,
  country,
  indicator,
  onPress,
  theme,
  colors,
  isDark,
}: {
  rank: number;
  country: Country;
  indicator: IndicatorDef;
  onPress: () => void;
  theme: typeof Colors.dark;
  colors: typeof Colors.dark;
  isDark: boolean;
}) {
  const val = indicator.getValue(country);
  const valueColor = rank <= 3 ? ChartColors[rank - 1] : theme.text;

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        rankStyles.row,
        { borderBottomColor: theme.border, opacity: pressed ? 0.7 : 1 },
      ]}
    >
      <View
        style={[
          rankStyles.rankBox,
          {
            backgroundColor:
              rank <= 3
                ? ChartColors[rank - 1] + "25"
                : theme.backgroundSecondary,
          },
        ]}
      >
        <ThemedText
          style={[
            rankStyles.rankNum,
            {
              color: rank <= 3 ? ChartColors[rank - 1] : theme.textSecondary,
            },
          ]}
        >
          {rank}
        </ThemedText>
      </View>
      <ThemedText style={rankStyles.flag}>{country.flag}</ThemedText>
      <View style={rankStyles.info}>
        <ThemedText
          style={[rankStyles.name, { color: theme.text }]}
          numberOfLines={1}
        >
          {country.name}
        </ThemedText>
        <ThemedText style={[rankStyles.region, { color: theme.textSecondary }]}>
          {country.region}
        </ThemedText>
      </View>
      <ThemedText style={[rankStyles.value, { color: valueColor }]}>
        {indicator.format(country)}
      </ThemedText>
    </Pressable>
  );
}

const rankStyles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    gap: Spacing.sm,
  },
  rankBox: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: "center",
    justifyContent: "center",
  },
  rankNum: { fontSize: 11, fontWeight: "700" },
  flag: { fontSize: 18 },
  info: { flex: 1 },
  name: { fontSize: 14, fontWeight: "600" },
  region: { fontSize: 11 },
  value: { fontSize: 14, fontWeight: "700", flexShrink: 0 },
});

export default function TrendsScreen() {
  const { theme, isDark } = useTheme();
  const colors = isDark ? Colors.dark : Colors.light;
  const headerHeight = useHeaderHeight();
  const tabBarHeight = useBottomTabBarHeight();
  const navigation = useNavigation<NavProp>();

  const [selectedIndicator, setSelectedIndicator] = useState(0);
  const indicator = INDICATORS[selectedIndicator];

  const globalStats = useMemo(() => {
    const total = countries.reduce((s, c) => s + c.gdp, 0);
    const avgGrowth =
      countries.reduce((s, c) => s + c.gdpGrowth, 0) / countries.length;
    const avgInflation =
      countries.reduce((s, c) => s + c.inflation, 0) / countries.length;
    const avgUnemployment =
      countries.reduce((s, c) => s + c.unemployment, 0) / countries.length;
    const highestHDI = [...countries].sort((a, b) => b.hdi - a.hdi)[0];
    const fastestGrowing = [...countries].sort(
      (a, b) => b.gdpGrowth - a.gdpGrowth,
    )[0];
    return {
      total,
      avgGrowth,
      avgInflation,
      avgUnemployment,
      highestHDI,
      fastestGrowing,
    };
  }, []);

  const ranked = useMemo(() => {
    const sorted = [...countries].sort((a, b) => {
      const va = indicator.getValue(a);
      const vb = indicator.getValue(b);
      return indicator.higherIsBetter ? vb - va : va - vb;
    });
    return sorted.slice(0, TOP_N);
  }, [indicator]);

  const barData = useMemo(
    () =>
      ranked.map((c) => ({
        label: c.name.length > 9 ? c.name.slice(0, 8) : c.name,
        value: indicator.getValue(c),
        flag: c.flag,
        label2: indicator.format(c),
      })),
    [ranked, indicator],
  );

  const regionBreakdown = useMemo(() => {
    const byRegion: Record<string, number[]> = {};
    countries.forEach((c) => {
      if (!byRegion[c.region]) byRegion[c.region] = [];
      byRegion[c.region].push(indicator.getValue(c));
    });
    return Object.entries(byRegion)
      .map(([region, vals]) => ({
        region,
        avg: vals.reduce((s, v) => s + v, 0) / vals.length,
        count: vals.length,
        color: RegionColors[region] ?? ChartColors[0],
      }))
      .sort((a, b) =>
        indicator.higherIsBetter ? b.avg - a.avg : a.avg - b.avg,
      );
  }, [indicator]);

  return (
    <ScrollView
      style={[styles.root, { backgroundColor: theme.backgroundRoot }]}
      contentContainerStyle={[
        styles.content,
        {
          paddingTop: headerHeight + Spacing.lg,
          paddingBottom: tabBarHeight + Spacing["2xl"],
        },
      ]}
      showsVerticalScrollIndicator={false}
    >
      <Animated.View entering={FadeInDown.duration(350).springify()}>
        <ThemedText
          style={[styles.sectionLabel, { color: theme.textSecondary }]}
        >
          GLOBAL SNAPSHOT
        </ThemedText>
        <View style={styles.statsGrid}>
          <View style={styles.statsRow}>
            <GlobalStatRow
              label="World GDP"
              value={formatCurrency(globalStats.total)}
              icon="globe"
              color={colors.primary}
              theme={colors}
            />
            <GlobalStatRow
              label="Avg. Growth"
              value={`${globalStats.avgGrowth > 0 ? "+" : ""}${globalStats.avgGrowth.toFixed(1)}%`}
              icon="trending-up"
              color={colors.success}
              theme={colors}
            />
          </View>
          <View style={styles.statsRow}>
            <GlobalStatRow
              label="Avg. Inflation"
              value={`${globalStats.avgInflation.toFixed(1)}%`}
              icon="percent"
              color={colors.warning}
              theme={colors}
            />
            <GlobalStatRow
              label="Avg. Unemployment"
              value={`${globalStats.avgUnemployment.toFixed(1)}%`}
              icon="users"
              color={colors.error}
              theme={colors}
            />
          </View>
          <View style={styles.statsRow}>
            <GlobalStatRow
              label="Highest HDI"
              value={`${globalStats.highestHDI.flag} ${globalStats.highestHDI.name}`}
              icon="award"
              color={colors.accent}
              theme={colors}
            />
            <GlobalStatRow
              label="Fastest Growing"
              value={`${globalStats.fastestGrowing.flag} ${globalStats.fastestGrowing.name}`}
              icon="zap"
              color={colors.secondary}
              theme={colors}
            />
          </View>
        </View>
      </Animated.View>

      <Animated.View entering={FadeInDown.duration(350).delay(60).springify()}>
        <ThemedText
          style={[styles.sectionLabel, { color: theme.textSecondary }]}
        >
          INDICATOR
        </ThemedText>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={{ marginBottom: Spacing.md }}
        >
          <View
            style={{
              flexDirection: "row",
              gap: Spacing.xs,
              paddingRight: Spacing.lg,
            }}
          >
            {INDICATORS.map((ind, i) => {
              const sel = i === selectedIndicator;
              return (
                <Pressable
                  key={ind.key}
                  onPress={() => setSelectedIndicator(i)}
                  style={({ pressed }) => [
                    {
                      flexDirection: "row",
                      alignItems: "center",
                      paddingHorizontal: 12,
                      paddingVertical: 8,
                      borderRadius: BorderRadius.full,
                      borderWidth: 1,
                      backgroundColor: sel ? colors.primary : theme.surface,
                      borderColor: sel ? colors.primary : theme.border,
                      gap: 5,
                      opacity: pressed ? 0.8 : 1,
                    },
                  ]}
                >
                  <Feather
                    name={ind.icon}
                    size={12}
                    color={sel ? "#fff" : theme.textSecondary}
                  />
                  <ThemedText
                    style={{
                      fontSize: 12,
                      fontWeight: "600",
                      color: sel ? "#fff" : theme.textSecondary,
                    }}
                  >
                    {ind.shortLabel}
                  </ThemedText>
                </Pressable>
              );
            })}
          </View>
        </ScrollView>
      </Animated.View>

      <Animated.View entering={FadeInDown.duration(350).delay(120).springify()}>
        <View style={[styles.card, { backgroundColor: theme.surface }]}>
          <View style={styles.cardHeader}>
            <View style={{ flex: 1 }}>
              <ThemedText style={[styles.cardTitle, { color: theme.text }]}>
                Top {TOP_N} — {indicator.label}
              </ThemedText>
              <ThemedText
                style={[styles.cardSub, { color: theme.textSecondary }]}
              >
                {indicator.higherIsBetter ? "Highest first" : "Lowest first"} ·
                Unit: {indicator.unit}
              </ThemedText>
            </View>
            <View
              style={[
                styles.indicatorBadge,
                {
                  backgroundColor: indicator.higherIsBetter
                    ? colors.successLight
                    : colors.errorLight,
                },
              ]}
            >
              <Feather
                name={indicator.higherIsBetter ? "arrow-up" : "arrow-down"}
                size={12}
                color={indicator.higherIsBetter ? colors.success : colors.error}
              />
              <ThemedText
                style={{
                  fontSize: 10,
                  fontWeight: "600",
                  color: indicator.higherIsBetter
                    ? colors.success
                    : colors.error,
                }}
              >
                {indicator.higherIsBetter ? "Higher Better" : "Lower Better"}
              </ThemedText>
            </View>
          </View>

          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <HorizontalBarChart
              data={barData}
              color={colors.primary}
              isDark={isDark}
              theme={colors}
            />
          </ScrollView>
        </View>
      </Animated.View>

      <Animated.View entering={FadeInDown.duration(350).delay(180).springify()}>
        <ThemedText
          style={[styles.sectionLabel, { color: theme.textSecondary }]}
        >
          FULL RANKINGS — {indicator.label.toUpperCase()}
        </ThemedText>
        <View
          style={[
            styles.card,
            { backgroundColor: theme.surface, padding: 0, overflow: "hidden" },
          ]}
        >
          {ranked.map((c, i) => (
            <RankingRow
              key={c.id}
              rank={i + 1}
              country={c}
              indicator={indicator}
              onPress={() =>
                navigation.navigate("CountryDetail", { countryId: c.id })
              }
              theme={colors}
              colors={colors}
              isDark={isDark}
            />
          ))}
        </View>
      </Animated.View>

      <Animated.View entering={FadeInDown.duration(350).delay(240).springify()}>
        <ThemedText
          style={[styles.sectionLabel, { color: theme.textSecondary }]}
        >
          BY REGION — {indicator.shortLabel.toUpperCase()}
        </ThemedText>
        <View style={[styles.card, { backgroundColor: theme.surface }]}>
          {regionBreakdown.map((rb, i) => {
            const maxAvg = Math.max(
              ...regionBreakdown.map((r) => Math.abs(r.avg)),
            );
            const barRatio = maxAvg > 0 ? Math.abs(rb.avg) / maxAvg : 0;
            return (
              <View
                key={rb.region}
                style={[
                  styles.regionBar,
                  i > 0 && {
                    borderTopColor: theme.border,
                    borderTopWidth: StyleSheet.hairlineWidth,
                  },
                ]}
              >
                <ThemedText
                  style={[
                    styles.regionBarLabel,
                    { color: theme.text, width: 100 },
                  ]}
                  numberOfLines={1}
                >
                  {rb.region}
                </ThemedText>
                <View style={styles.regionBarTrack}>
                  <View
                    style={[
                      styles.regionBarFill,
                      {
                        width: `${barRatio * 100}%` as any,
                        backgroundColor: rb.color,
                      },
                    ]}
                  />
                </View>
                <ThemedText
                  style={[styles.regionBarValue, { color: rb.color }]}
                >
                  {rb.avg >= 100 ? rb.avg.toFixed(0) : rb.avg.toFixed(1)}
                  {indicator.unit.includes("%") ? "%" : ""}
                </ThemedText>
              </View>
            );
          })}
        </View>
      </Animated.View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { paddingHorizontal: Spacing.lg },
  sectionLabel: {
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 0.8,
    marginBottom: Spacing.sm,
    marginTop: Spacing.lg,
  },
  statsGrid: { gap: Spacing.sm },
  statsRow: { flexDirection: "row", gap: Spacing.sm },
  card: {
    borderRadius: BorderRadius.xl,
    padding: Spacing.lg,
    marginBottom: Spacing.sm,
  },
  cardHeader: {
    flexDirection: "row",
    alignItems: "flex-start",
    marginBottom: Spacing.lg,
    gap: Spacing.sm,
  },
  cardTitle: { fontSize: 16, fontWeight: "700" },
  cardSub: { fontSize: 12, marginTop: 3 },
  indicatorBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: BorderRadius.sm,
  },
  regionBar: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: Spacing.sm,
    gap: Spacing.md,
  },
  regionBarLabel: { fontSize: 12, fontWeight: "600" },
  regionBarTrack: {
    flex: 1,
    height: 8,
    backgroundColor: "rgba(128,128,128,0.12)",
    borderRadius: 4,
    overflow: "hidden",
  },
  regionBarFill: { height: 8, borderRadius: 4 },
  regionBarValue: {
    fontSize: 12,
    fontWeight: "700",
    width: 50,
    textAlign: "right",
  },
});
