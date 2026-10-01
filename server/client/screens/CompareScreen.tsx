import React, { useMemo, useState, useCallback } from "react";
import {
  View,
  StyleSheet,
  ScrollView,
  Pressable,
  FlatList,
  TextInput,
  Modal,
} from "react-native";
import Svg, {
  Path,
  Defs,
  LinearGradient,
  Stop,
  Line,
  Text as SvgText,
} from "react-native-svg";
import Animated, { FadeInDown, FadeIn } from "react-native-reanimated";
import { useHeaderHeight } from "@react-navigation/elements";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";

import { ThemedText } from "@/components/ThemedText";
import { useTheme } from "@/hooks/useTheme";
import { Spacing, BorderRadius, Colors, ChartColors } from "@/constants/theme";
import {
  countries,
  Country,
  formatCurrency,
  formatPercentage,
} from "@/data/countries";

const MAX_COMPARE = 3;

interface IndicatorDef {
  key: keyof Country;
  label: string;
  format: (c: Country) => string;
  icon: string;
  higherIsBetter: boolean;
}

const INDICATORS: IndicatorDef[] = [
  {
    key: "gdp",
    label: "GDP",
    format: (c) => c.gdpFormatted,
    icon: "bar-chart-2",
    higherIsBetter: true,
  },
  {
    key: "gdpGrowth",
    label: "GDP Growth",
    format: (c) => formatPercentage(c.gdpGrowth),
    icon: "trending-up",
    higherIsBetter: true,
  },
  {
    key: "perCapita",
    label: "GDP Per Capita",
    format: (c) => c.perCapitaFormatted,
    icon: "dollar-sign",
    higherIsBetter: true,
  },
  {
    key: "inflation",
    label: "Inflation",
    format: (c) => `${c.inflation.toFixed(1)}%`,
    icon: "percent",
    higherIsBetter: false,
  },
  {
    key: "unemployment",
    label: "Unemployment",
    format: (c) => `${c.unemployment.toFixed(1)}%`,
    icon: "users",
    higherIsBetter: false,
  },
  {
    key: "fiscalDeficit",
    label: "Fiscal Balance",
    format: (c) => formatPercentage(c.fiscalDeficit),
    icon: "credit-card",
    higherIsBetter: true,
  },
  {
    key: "governmentDebt",
    label: "Gov. Debt",
    format: (c) => `${c.governmentDebt.toFixed(1)}%`,
    icon: "archive",
    higherIsBetter: false,
  },
  {
    key: "currentAccount",
    label: "Current Account",
    format: (c) => formatPercentage(c.currentAccount),
    icon: "globe",
    higherIsBetter: true,
  },
  {
    key: "interestRate",
    label: "Interest Rate",
    format: (c) => `${c.interestRate.toFixed(2)}%`,
    icon: "activity",
    higherIsBetter: false,
  },
  {
    key: "hdi",
    label: "HDI",
    format: (c) => c.hdi.toFixed(3),
    icon: "award",
    higherIsBetter: true,
  },
  {
    key: "tradeBalance",
    label: "Trade Balance",
    format: (c) => `$${c.tradeBalance.toFixed(0)}B`,
    icon: "shuffle",
    higherIsBetter: true,
  },
];

const PAD = { top: 20, right: 16, bottom: 28, left: 48 };

function MultiLineChart({
  selected,
  colors: themeColors,
  isDark,
}: {
  selected: Country[];
  colors: typeof Colors.dark;
  isDark: boolean;
}) {
  const width = 320;
  const height = 160;
  const chartW = width - PAD.left - PAD.right;
  const chartH = height - PAD.top - PAD.bottom;

  const { paths, xs, ys, allYears } = useMemo(() => {
    if (selected.length === 0 || selected[0].gdpHistory.length < 2)
      return { paths: [], xs: () => 0, ys: () => 0, allYears: [] };

    const allValues = selected.flatMap((c) => c.gdpHistory.map((h) => h.value));
    const minV = Math.min(...allValues) * 0.9;
    const maxV = Math.max(...allValues) * 1.05;
    const years = selected[0].gdpHistory.map((h) => h.year);

    const xsFn = (i: number) => PAD.left + (i / (years.length - 1)) * chartW;
    const ysFn = (v: number) =>
      PAD.top + chartH - ((v - minV) / (maxV - minV)) * chartH;

    const ps = selected.map((c, ci) => {
      const lp = c.gdpHistory
        .map(
          (h, i) =>
            `${i === 0 ? "M" : "L"} ${xsFn(i).toFixed(1)} ${ysFn(h.value).toFixed(1)}`,
        )
        .join(" ");
      const ap =
        lp +
        ` L ${xsFn(years.length - 1).toFixed(1)} ${(PAD.top + chartH).toFixed(1)}` +
        ` L ${PAD.left.toFixed(1)} ${(PAD.top + chartH).toFixed(1)} Z`;
      return { linePath: lp, areaPath: ap, color: ChartColors[ci] };
    });

    return { paths: ps, xs: xsFn, ys: ysFn, allYears: years };
  }, [selected]);

  const labelStep = Math.ceil(allYears.length / 5);
  const gridColor = isDark ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.06)";

  if (selected.length === 0) {
    return (
      <View
        style={[
          multiStyles.chartEmpty,
          { backgroundColor: themeColors.surfaceVariant },
        ]}
      >
        <Feather
          name="bar-chart-2"
          size={28}
          color={themeColors.textSecondary}
        />
        <ThemedText
          style={[
            multiStyles.chartEmptyText,
            { color: themeColors.textSecondary },
          ]}
        >
          Select countries to compare
        </ThemedText>
      </View>
    );
  }

  return (
    <View style={{ alignItems: "flex-start" }}>
      <Svg width={width} height={height}>
        <Defs>
          {paths.map((p, i) => (
            <LinearGradient key={i} id={`cg${i}`} x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor={p.color} stopOpacity={0.18} />
              <Stop offset="1" stopColor={p.color} stopOpacity={0.01} />
            </LinearGradient>
          ))}
        </Defs>

        {[0, 0.5, 1].map((ratio, i) => {
          const y = PAD.top + chartH * (1 - ratio);
          return (
            <Line
              key={i}
              x1={PAD.left}
              y1={y}
              x2={width - PAD.right}
              y2={y}
              stroke={gridColor}
              strokeWidth={0.8}
            />
          );
        })}

        {paths.map((p, i) => (
          <React.Fragment key={i}>
            <Path d={p.areaPath} fill={`url(#cg${i})`} />
            <Path
              d={p.linePath}
              stroke={p.color}
              strokeWidth={2}
              fill="none"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </React.Fragment>
        ))}

        {allYears.map((yr, i) => {
          if (i !== 0 && i !== allYears.length - 1 && i % labelStep !== 0)
            return null;
          return (
            <SvgText
              key={yr}
              x={xs(i)}
              y={height - 6}
              fontSize={9}
              fill={themeColors.textSecondary}
              textAnchor="middle"
            >
              {yr}
            </SvgText>
          );
        })}
      </Svg>

      <View style={multiStyles.legend}>
        {selected.map((c, i) => (
          <View key={c.id} style={multiStyles.legendItem}>
            <View
              style={[
                multiStyles.legendDot,
                { backgroundColor: ChartColors[i] },
              ]}
            />
            <ThemedText
              style={[multiStyles.legendText, { color: themeColors.text }]}
            >
              {c.flag} {c.name}
            </ThemedText>
          </View>
        ))}
      </View>
    </View>
  );
}

const multiStyles = StyleSheet.create({
  chartEmpty: {
    width: 320,
    height: 140,
    borderRadius: BorderRadius.lg,
    alignItems: "center",
    justifyContent: "center",
    gap: Spacing.sm,
  },
  chartEmptyText: { fontSize: 13 },
  legend: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: Spacing.sm,
    marginTop: Spacing.sm,
  },
  legendItem: { flexDirection: "row", alignItems: "center", gap: 5 },
  legendDot: { width: 10, height: 10, borderRadius: 5 },
  legendText: { fontSize: 12 },
});

export default function CompareScreen() {
  const { theme, isDark } = useTheme();
  const headerHeight = useHeaderHeight();
  const insets = useSafeAreaInsets();
  const colors = isDark ? Colors.dark : Colors.light;

  const [selected, setSelected] = useState<Country[]>([]);
  const [showPicker, setShowPicker] = useState(false);
  const [search, setSearch] = useState("");

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    return countries.filter(
      (c) =>
        !selected.some((s) => s.id === c.id) &&
        (c.name.toLowerCase().includes(q) || c.code.toLowerCase().includes(q)),
    );
  }, [search, selected]);

  const handleAdd = useCallback(
    (c: Country) => {
      if (selected.length >= MAX_COMPARE) return;
      setSelected((prev) => [...prev, c]);
      setSearch("");
      if (selected.length + 1 >= MAX_COMPARE) setShowPicker(false);
    },
    [selected],
  );

  const handleRemove = useCallback((id: string) => {
    setSelected((prev) => prev.filter((c) => c.id !== id));
  }, []);

  const getBestIdx = useCallback(
    (ind: IndicatorDef) => {
      if (selected.length < 2) return -1;
      const vals = selected.map((c) => Number(c[ind.key]));
      const best = ind.higherIsBetter ? Math.max(...vals) : Math.min(...vals);
      return vals.indexOf(best);
    },
    [selected],
  );

  return (
    <View style={[styles.container, { backgroundColor: theme.backgroundRoot }]}>
      <ScrollView
        contentContainerStyle={[
          styles.content,
          {
            paddingTop: headerHeight + Spacing.lg,
            paddingBottom: insets.bottom + Spacing["3xl"],
          },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <Animated.View entering={FadeInDown.duration(350).springify()}>
          <ThemedText
            style={[styles.sectionLabel, { color: theme.textSecondary }]}
          >
            COUNTRIES ({selected.length}/{MAX_COMPARE})
          </ThemedText>

          <View style={styles.selectedRow}>
            {selected.map((c, i) => (
              <View
                key={c.id}
                style={[
                  styles.selectedPill,
                  {
                    backgroundColor: ChartColors[i] + "22",
                    borderColor: ChartColors[i] + "60",
                  },
                ]}
              >
                <ThemedText style={styles.selectedFlag}>{c.flag}</ThemedText>
                <ThemedText
                  style={[styles.selectedName, { color: theme.text }]}
                  numberOfLines={1}
                >
                  {c.name}
                </ThemedText>
                <Pressable onPress={() => handleRemove(c.id)} hitSlop={8}>
                  <Feather name="x" size={14} color={theme.textSecondary} />
                </Pressable>
              </View>
            ))}
            {selected.length < MAX_COMPARE ? (
              <Pressable
                onPress={() => setShowPicker(true)}
                style={({ pressed }) => [
                  styles.addPill,
                  {
                    backgroundColor: theme.surface,
                    borderColor: theme.border,
                    opacity: pressed ? 0.7 : 1,
                  },
                ]}
              >
                <Feather name="plus" size={16} color={colors.primary} />
                <ThemedText
                  style={[styles.addPillText, { color: colors.primary }]}
                >
                  Add
                </ThemedText>
              </Pressable>
            ) : null}
          </View>
        </Animated.View>

        <Animated.View
          entering={FadeInDown.duration(350).delay(80).springify()}
          style={styles.chartCard}
        >
          <View style={[styles.chartBg, { backgroundColor: theme.surface }]}>
            <ThemedText style={styles.chartTitle}>
              GDP Trend Comparison (2010–2025)
            </ThemedText>
            <MultiLineChart
              selected={selected}
              colors={colors}
              isDark={isDark}
            />
          </View>
        </Animated.View>

        {selected.length > 0 ? (
          <Animated.View entering={FadeIn.duration(300).delay(150)}>
            <ThemedText
              style={[styles.sectionLabel, { color: theme.textSecondary }]}
            >
              INDICATOR COMPARISON
            </ThemedText>
            <View
              style={[styles.tableCard, { backgroundColor: theme.surface }]}
            >
              <View
                style={[
                  styles.tableHeader,
                  { borderBottomColor: theme.border },
                ]}
              >
                <ThemedText
                  style={[
                    styles.tableHeaderCell,
                    { color: theme.textSecondary, flex: 1.4 },
                  ]}
                >
                  INDICATOR
                </ThemedText>
                {selected.map((c, i) => (
                  <ThemedText
                    key={c.id}
                    style={[
                      styles.tableHeaderCell,
                      { color: ChartColors[i], flex: 1, textAlign: "center" },
                    ]}
                    numberOfLines={1}
                  >
                    {c.flag} {c.code}
                  </ThemedText>
                ))}
              </View>

              {INDICATORS.map((ind, rowIdx) => {
                const bestIdx = getBestIdx(ind);
                return (
                  <View
                    key={ind.key as string}
                    style={[
                      styles.tableRow,
                      { borderBottomColor: theme.border },
                      rowIdx === INDICATORS.length - 1 && {
                        borderBottomWidth: 0,
                      },
                    ]}
                  >
                    <View style={[styles.indicatorCell, { flex: 1.4 }]}>
                      <Feather
                        name={ind.icon as any}
                        size={13}
                        color={theme.textSecondary}
                      />
                      <ThemedText
                        style={[
                          styles.indicatorLabel,
                          { color: theme.textSecondary },
                        ]}
                      >
                        {ind.label}
                      </ThemedText>
                    </View>
                    {selected.map((c, ci) => {
                      const isBest = ci === bestIdx;
                      return (
                        <View
                          key={c.id}
                          style={[
                            styles.valueCell,
                            { flex: 1 },
                            isBest && {
                              backgroundColor: ChartColors[ci] + "18",
                            },
                          ]}
                        >
                          <ThemedText
                            style={[
                              styles.valueCellText,
                              { color: isBest ? ChartColors[ci] : theme.text },
                              isBest && { fontWeight: "700" },
                            ]}
                          >
                            {ind.format(c)}
                          </ThemedText>
                          {isBest && selected.length > 1 ? (
                            <Feather
                              name={
                                ind.higherIsBetter ? "arrow-up" : "arrow-down"
                              }
                              size={10}
                              color={ChartColors[ci]}
                            />
                          ) : null}
                        </View>
                      );
                    })}
                  </View>
                );
              })}
            </View>
          </Animated.View>
        ) : (
          <Animated.View
            entering={FadeIn.duration(400)}
            style={[styles.emptyState, { backgroundColor: theme.surface }]}
          >
            <Feather name="columns" size={36} color={theme.textSecondary} />
            <ThemedText style={[styles.emptyTitle, { color: theme.text }]}>
              Compare Economies
            </ThemedText>
            <ThemedText
              style={[styles.emptySubtitle, { color: theme.textSecondary }]}
            >
              Select up to 3 countries to compare their economic indicators side
              by side
            </ThemedText>
          </Animated.View>
        )}
      </ScrollView>

      <Modal
        visible={showPicker}
        animationType="slide"
        presentationStyle="pageSheet"
      >
        <View
          style={[styles.modal, { backgroundColor: theme.backgroundDefault }]}
        >
          <View
            style={[styles.modalHeader, { borderBottomColor: theme.border }]}
          >
            <ThemedText style={styles.modalTitle}>Select Country</ThemedText>
            <Pressable onPress={() => setShowPicker(false)} hitSlop={12}>
              <Feather name="x" size={22} color={theme.text} />
            </Pressable>
          </View>
          <View
            style={[
              styles.searchBox,
              {
                backgroundColor: theme.backgroundSecondary,
                borderColor: theme.border,
              },
            ]}
          >
            <Feather name="search" size={16} color={theme.textSecondary} />
            <TextInput
              value={search}
              onChangeText={setSearch}
              placeholder="Search countries"
              placeholderTextColor={theme.textSecondary}
              style={[styles.searchInput, { color: theme.text }]}
              autoFocus
            />
          </View>
          <FlatList
            data={filtered}
            keyExtractor={(c) => c.id}
            renderItem={({ item: c }) => (
              <Pressable
                onPress={() => handleAdd(c)}
                style={({ pressed }) => [
                  styles.pickerRow,
                  {
                    borderBottomColor: theme.border,
                    opacity: pressed ? 0.7 : 1,
                  },
                ]}
              >
                <ThemedText style={styles.pickerFlag}>{c.flag}</ThemedText>
                <View style={styles.pickerInfo}>
                  <ThemedText
                    style={[styles.pickerName, { color: theme.text }]}
                  >
                    {c.name}
                  </ThemedText>
                  <ThemedText
                    style={[styles.pickerSub, { color: theme.textSecondary }]}
                  >
                    {c.region} · {c.gdpFormatted}
                  </ThemedText>
                </View>
                <Feather name="plus" size={18} color={colors.primary} />
              </Pressable>
            )}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{ paddingBottom: 40 }}
          />
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { paddingHorizontal: Spacing.lg },
  sectionLabel: {
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 0.8,
    marginBottom: Spacing.sm,
    marginTop: Spacing.lg,
  },
  selectedRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: Spacing.sm,
  },
  selectedPill: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.full,
    borderWidth: 1,
    gap: Spacing.xs,
    maxWidth: 160,
  },
  selectedFlag: { fontSize: 16 },
  selectedName: { fontSize: 13, fontWeight: "600", flexShrink: 1 },
  addPill: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.full,
    borderWidth: 1,
    gap: 4,
  },
  addPillText: { fontSize: 13, fontWeight: "600" },
  chartCard: { marginTop: Spacing.lg },
  chartBg: {
    padding: Spacing.lg,
    borderRadius: BorderRadius.xl,
    alignItems: "flex-start",
  },
  chartTitle: { fontSize: 14, fontWeight: "600", marginBottom: Spacing.md },
  tableCard: {
    borderRadius: BorderRadius.xl,
    overflow: "hidden",
    marginTop: Spacing.sm,
  },
  tableHeader: {
    flexDirection: "row",
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderBottomWidth: 1,
  },
  tableHeaderCell: { fontSize: 10, fontWeight: "700", letterSpacing: 0.5 },
  tableRow: {
    flexDirection: "row",
    paddingHorizontal: Spacing.md,
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    alignItems: "center",
  },
  indicatorCell: { flexDirection: "row", alignItems: "center", gap: 6 },
  indicatorLabel: { fontSize: 12 },
  valueCell: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 3,
    paddingVertical: 2,
    borderRadius: 4,
  },
  valueCellText: { fontSize: 12, textAlign: "center" },
  emptyState: {
    marginTop: Spacing["2xl"],
    padding: Spacing["3xl"],
    borderRadius: BorderRadius.xl,
    alignItems: "center",
    gap: Spacing.md,
  },
  emptyTitle: { fontSize: 18, fontWeight: "700" },
  emptySubtitle: { fontSize: 14, textAlign: "center", lineHeight: 20 },
  modal: { flex: 1 },
  modalHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.lg,
    borderBottomWidth: 1,
  },
  modalTitle: { fontSize: 18, fontWeight: "700" },
  searchBox: {
    flexDirection: "row",
    alignItems: "center",
    margin: Spacing.lg,
    borderRadius: BorderRadius.lg,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderWidth: 1,
    gap: Spacing.sm,
  },
  searchInput: { flex: 1, fontSize: 16 },
  pickerRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    gap: Spacing.md,
  },
  pickerFlag: { fontSize: 24 },
  pickerInfo: { flex: 1 },
  pickerName: { fontSize: 16, fontWeight: "600" },
  pickerSub: { fontSize: 13 },
});
