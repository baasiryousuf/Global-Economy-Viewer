import React, { useMemo, useState, useEffect, useCallback } from "react";
import {
  StyleSheet,
  View,
  ScrollView,
  Pressable,
  InteractionManager,
} from "react-native";
import * as Linking from "expo-linking";
import Animated, { FadeInDown } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useHeaderHeight } from "@react-navigation/elements";
import { useRoute, RouteProp, useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { Feather } from "@expo/vector-icons";

import { ThemedText } from "@/components/ThemedText";
import { GDPChart } from "@/components/GDPChart";
import { useTheme } from "@/hooks/useTheme";
import {
  Spacing,
  BorderRadius,
  Colors,
  IncomeColors,
  RegionColors,
  ChartColors,
} from "@/constants/theme";
import {
  countries,
  formatCurrency,
  formatPercentage,
  formatHDI,
  getHDICategory,
  dataSources,
} from "@/data/countries";
import { toggleFavorite, isFavorite, addRecentlyViewed } from "@/lib/favorites";
import { RootStackParamList } from "@/navigation/RootStackNavigator";

function getCountrySourceUrl(
  sourceName: string,
  country: { id: string; code: string },
): string {
  const iso3 = country.id.toUpperCase(); // e.g. "USA", "GBR"
  const iso2 = country.code; // e.g. "US", "GB"
  switch (sourceName) {
    case "IMF WEO":
      return `https://www.imf.org/en/countries/${iso3}`;
    case "World Bank":
      return `https://data.worldbank.org/country/${iso2}`;
    case "OECD":
      return "https://data.oecd.org/";
    case "UNDP HDR":
      return "https://hdr.undp.org/data-center";
    default:
      return "https://data.worldbank.org/";
  }
}

type DetailRoute = RouteProp<RootStackParamList, "CountryDetail">;
type NavProp = NativeStackNavigationProp<RootStackParamList>;

function IndicatorItem({
  label,
  value,
  icon,
  valueColor,
  theme,
  subtext,
}: {
  label: string;
  value: string;
  icon: keyof typeof Feather.glyphMap;
  valueColor?: string;
  theme: typeof Colors.dark;
  subtext?: string;
}) {
  return (
    <View style={[iStyles.item, { backgroundColor: theme.surface }]}>
      <View
        style={[
          iStyles.iconBox,
          { backgroundColor: (valueColor ?? theme.primary) + "18" },
        ]}
      >
        <Feather name={icon} size={16} color={valueColor ?? theme.primary} />
      </View>
      <ThemedText style={[iStyles.label, { color: theme.textSecondary }]}>
        {label}
      </ThemedText>
      <ThemedText style={[iStyles.value, { color: valueColor ?? theme.text }]}>
        {value}
      </ThemedText>
      {subtext ? (
        <ThemedText style={[iStyles.subtext, { color: theme.textTertiary }]}>
          {subtext}
        </ThemedText>
      ) : null}
    </View>
  );
}

const iStyles = StyleSheet.create({
  item: {
    flex: 1,
    minWidth: "46%",
    padding: Spacing.md,
    borderRadius: BorderRadius.lg,
    gap: 4,
  },
  iconBox: {
    width: 34,
    height: 34,
    borderRadius: BorderRadius.sm,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 4,
  },
  label: { fontSize: 11, letterSpacing: 0.3 },
  value: { fontSize: 16, fontWeight: "700" },
  subtext: { fontSize: 10, marginTop: 1 },
});

function TradeBar({
  exports,
  imports,
  theme,
  colors,
}: {
  exports: number;
  imports: number;
  theme: typeof Colors.dark;
  colors: typeof Colors.dark;
}) {
  const total = exports + imports || 1;
  const expW = (exports / total) * 100;
  const impW = (imports / total) * 100;
  return (
    <View style={tradeStyles.container}>
      <View style={tradeStyles.row}>
        <View
          style={[
            tradeStyles.block,
            { flex: exports, backgroundColor: colors.success + "30" },
          ]}
        >
          <ThemedText
            style={[tradeStyles.blockLabel, { color: colors.success }]}
          >
            Exp ${exports}B
          </ThemedText>
        </View>
        <View
          style={[
            tradeStyles.block,
            { flex: imports, backgroundColor: colors.error + "20" },
          ]}
        >
          <ThemedText style={[tradeStyles.blockLabel, { color: colors.error }]}>
            Imp ${imports}B
          </ThemedText>
        </View>
      </View>
    </View>
  );
}

const tradeStyles = StyleSheet.create({
  container: { marginTop: Spacing.sm },
  row: {
    flexDirection: "row",
    height: 32,
    borderRadius: 8,
    overflow: "hidden",
    gap: 2,
  },
  block: { alignItems: "center", justifyContent: "center" },
  blockLabel: { fontSize: 11, fontWeight: "600" },
});

function HDIGauge({
  hdi,
  theme,
  colors,
}: {
  hdi: number;
  theme: typeof Colors.dark;
  colors: typeof Colors.dark;
}) {
  const pct = hdi;
  const getColor = () => {
    if (hdi >= 0.8) return colors.success;
    if (hdi >= 0.7) return colors.primary;
    if (hdi >= 0.55) return colors.warning;
    return colors.error;
  };
  const color = getColor();
  return (
    <View style={hdiStyles.container}>
      <View style={hdiStyles.track}>
        <View
          style={[
            hdiStyles.fill,
            { width: `${pct * 100}%` as any, backgroundColor: color },
          ]}
        />
        <View
          style={[
            hdiStyles.marker,
            { left: `${pct * 100}%` as any, backgroundColor: color },
          ]}
        />
      </View>
      <View style={hdiStyles.labels}>
        <ThemedText style={[hdiStyles.label, { color: theme.textSecondary }]}>
          0
        </ThemedText>
        <ThemedText style={[hdiStyles.label, { color: theme.textSecondary }]}>
          0.5
        </ThemedText>
        <ThemedText style={[hdiStyles.label, { color: theme.textSecondary }]}>
          1.0
        </ThemedText>
      </View>
      <View style={hdiStyles.categoryRow}>
        <View
          style={[hdiStyles.categoryBadge, { backgroundColor: color + "20" }]}
        >
          <ThemedText style={[hdiStyles.categoryText, { color }]}>
            {getHDICategory(hdi)} Development
          </ThemedText>
        </View>
      </View>
    </View>
  );
}

const hdiStyles = StyleSheet.create({
  container: { marginTop: Spacing.sm },
  track: {
    height: 10,
    backgroundColor: "rgba(128,128,128,0.15)",
    borderRadius: 5,
    overflow: "visible",
    position: "relative",
  },
  fill: { height: 10, borderRadius: 5 },
  marker: {
    position: "absolute",
    top: -3,
    width: 16,
    height: 16,
    borderRadius: 8,
    marginLeft: -8,
    borderWidth: 2,
    borderColor: "#fff",
  },
  labels: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 6,
  },
  label: { fontSize: 10 },
  categoryRow: { marginTop: Spacing.sm },
  categoryBadge: {
    alignSelf: "flex-start",
    paddingHorizontal: Spacing.sm,
    paddingVertical: 3,
    borderRadius: BorderRadius.xs,
  },
  categoryText: { fontSize: 11, fontWeight: "600" },
});

export default function CountryDetailScreen() {
  const { theme, isDark } = useTheme();
  const colors = isDark ? Colors.dark : Colors.light;
  const route = useRoute<DetailRoute>();
  const navigation = useNavigation<NavProp>();
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();

  const [chartReady, setChartReady] = useState(false);
  const [favorited, setFavorited] = useState(false);

  useEffect(() => {
    const task = InteractionManager.runAfterInteractions(() =>
      setChartReady(true),
    );
    return () => task.cancel();
  }, []);

  const country = useMemo(
    () => countries.find((c) => c.id === route.params.countryId),
    [route.params.countryId],
  );

  useEffect(() => {
    if (!country) return;
    addRecentlyViewed(country.id);
    isFavorite(country.id).then(setFavorited);
  }, [country]);

  const gdpRank = useMemo(() => {
    if (!country) return 0;
    return (
      [...countries]
        .sort((a, b) => b.gdp - a.gdp)
        .findIndex((c) => c.id === country.id) + 1
    );
  }, [country]);

  const hdiRank = useMemo(() => {
    if (!country) return 0;
    return (
      [...countries]
        .sort((a, b) => b.hdi - a.hdi)
        .findIndex((c) => c.id === country.id) + 1
    );
  }, [country]);

  const handleFavorite = useCallback(async () => {
    if (!country) return;
    const next = await toggleFavorite(country.id);
    setFavorited(next.includes(country.id));
  }, [country]);

  const handleCompare = useCallback(() => {
    navigation.navigate("Compare");
  }, [navigation]);

  if (!country) {
    return (
      <View style={[styles.center, { backgroundColor: theme.backgroundRoot }]}>
        <Feather name="alert-circle" size={32} color={theme.textSecondary} />
        <ThemedText
          style={[{ color: theme.textSecondary, marginTop: Spacing.md }]}
        >
          Country not found
        </ThemedText>
      </View>
    );
  }

  const incomeColor = IncomeColors[country.incomeGroup] ?? colors.primary;
  const regionColor = RegionColors[country.region] ?? colors.primary;
  const tradeColor = country.tradeBalance >= 0 ? colors.success : colors.error;
  const growthColor = country.gdpGrowth >= 0 ? colors.success : colors.error;
  const inflationColor =
    country.inflation <= 5
      ? colors.success
      : country.inflation <= 10
        ? colors.warning
        : colors.error;
  const uneColor =
    country.unemployment <= 5
      ? colors.success
      : country.unemployment <= 10
        ? colors.warning
        : colors.error;
  const debtColor =
    country.governmentDebt <= 60
      ? colors.success
      : country.governmentDebt <= 100
        ? colors.warning
        : colors.error;

  return (
    <ScrollView
      style={[styles.root, { backgroundColor: theme.backgroundRoot }]}
      contentContainerStyle={[
        styles.content,
        {
          paddingTop: headerHeight + Spacing.md,
          paddingBottom: insets.bottom + Spacing["3xl"],
        },
      ]}
      showsVerticalScrollIndicator={false}
    >
      <Animated.View
        entering={FadeInDown.duration(350).springify()}
        style={[styles.heroCard, { backgroundColor: theme.surface }]}
      >
        <View style={styles.heroTop}>
          <View
            style={[styles.flagLarge, { backgroundColor: regionColor + "15" }]}
          >
            <ThemedText style={styles.flagEmoji}>{country.flag}</ThemedText>
          </View>
          <View style={styles.heroInfo}>
            <ThemedText style={[styles.heroName, { color: theme.text }]}>
              {country.name}
            </ThemedText>
            <ThemedText
              style={[styles.heroSub, { color: theme.textSecondary }]}
            >
              {country.subRegion} · {country.code}
            </ThemedText>
            <View style={styles.badgeRow}>
              <View
                style={[styles.badge, { backgroundColor: regionColor + "20" }]}
              >
                <ThemedText style={[styles.badgeText, { color: regionColor }]}>
                  {country.region}
                </ThemedText>
              </View>
              <View
                style={[styles.badge, { backgroundColor: incomeColor + "20" }]}
              >
                <ThemedText style={[styles.badgeText, { color: incomeColor }]}>
                  {country.incomeGroup} Income
                </ThemedText>
              </View>
            </View>
          </View>
        </View>

        <View style={[styles.heroStats, { borderTopColor: theme.border }]}>
          <View style={styles.heroStat}>
            <ThemedText
              style={[styles.heroStatValue, { color: colors.primary }]}
            >
              {country.gdpFormatted}
            </ThemedText>
            <ThemedText
              style={[styles.heroStatLabel, { color: theme.textSecondary }]}
            >
              GDP (#{gdpRank})
            </ThemedText>
          </View>
          <View
            style={[styles.heroStatDiv, { backgroundColor: theme.border }]}
          />
          <View style={styles.heroStat}>
            <ThemedText style={[styles.heroStatValue, { color: theme.text }]}>
              {country.perCapitaFormatted}
            </ThemedText>
            <ThemedText
              style={[styles.heroStatLabel, { color: theme.textSecondary }]}
            >
              Per Capita
            </ThemedText>
          </View>
          <View
            style={[styles.heroStatDiv, { backgroundColor: theme.border }]}
          />
          <View style={styles.heroStat}>
            <ThemedText style={[styles.heroStatValue, { color: theme.text }]}>
              {country.populationFormatted}
            </ThemedText>
            <ThemedText
              style={[styles.heroStatLabel, { color: theme.textSecondary }]}
            >
              Population
            </ThemedText>
          </View>
        </View>

        <View style={styles.actionRow}>
          <Pressable
            onPress={handleFavorite}
            style={({ pressed }) => [
              styles.actionBtn,
              {
                backgroundColor: favorited
                  ? colors.warning + "20"
                  : theme.backgroundSecondary,
                borderColor: favorited ? colors.warning + "50" : theme.border,
                opacity: pressed ? 0.8 : 1,
                flex: 1,
              },
            ]}
            testID="button-favorite"
          >
            <Feather
              name={favorited ? "star" : "star"}
              size={16}
              color={favorited ? colors.warning : theme.textSecondary}
            />
            <ThemedText
              style={[
                styles.actionBtnText,
                { color: favorited ? colors.warning : theme.textSecondary },
              ]}
            >
              {favorited ? "Saved" : "Save"}
            </ThemedText>
          </Pressable>
          <Pressable
            onPress={handleCompare}
            style={({ pressed }) => [
              styles.actionBtn,
              {
                backgroundColor: colors.primaryLight,
                borderColor: colors.primary + "40",
                opacity: pressed ? 0.8 : 1,
                flex: 1,
              },
            ]}
            testID="button-compare"
          >
            <Feather name="columns" size={16} color={colors.primary} />
            <ThemedText
              style={[styles.actionBtnText, { color: colors.primary }]}
            >
              Compare
            </ThemedText>
          </Pressable>
        </View>
      </Animated.View>

      <Animated.View entering={FadeInDown.duration(350).delay(60).springify()}>
        <ThemedText
          style={[styles.sectionLabel, { color: theme.textSecondary }]}
        >
          GDP HISTORY
        </ThemedText>
        <View style={[styles.chartCard, { backgroundColor: theme.surface }]}>
          {chartReady ? (
            <GDPChart data={country.gdpHistory} />
          ) : (
            <View style={styles.chartPlaceholder}>
              <Feather
                name="bar-chart-2"
                size={28}
                color={theme.textSecondary}
              />
            </View>
          )}
        </View>
      </Animated.View>

      <Animated.View entering={FadeInDown.duration(350).delay(120).springify()}>
        <ThemedText
          style={[styles.sectionLabel, { color: theme.textSecondary }]}
        >
          ECONOMIC INDICATORS
        </ThemedText>
        <View style={styles.indicatorGrid}>
          <IndicatorItem
            label="GDP Growth"
            value={formatPercentage(country.gdpGrowth)}
            icon="trending-up"
            valueColor={growthColor}
            theme={colors}
            subtext="Annual rate"
          />
          <IndicatorItem
            label="Inflation"
            value={`${country.inflation.toFixed(1)}%`}
            icon="percent"
            valueColor={inflationColor}
            theme={colors}
            subtext="CPI annual"
          />
          <IndicatorItem
            label="Unemployment"
            value={`${country.unemployment.toFixed(1)}%`}
            icon="users"
            valueColor={uneColor}
            theme={colors}
            subtext="% labor force"
          />
          <IndicatorItem
            label="Fiscal Balance"
            value={formatPercentage(country.fiscalDeficit)}
            icon="credit-card"
            valueColor={
              country.fiscalDeficit >= 0 ? colors.success : colors.warning
            }
            theme={colors}
            subtext="% of GDP"
          />
          <IndicatorItem
            label="Gov. Debt"
            value={`${country.governmentDebt.toFixed(0)}% GDP`}
            icon="archive"
            valueColor={debtColor}
            theme={colors}
            subtext="Total outstanding"
          />
          <IndicatorItem
            label="Interest Rate"
            value={`${country.interestRate.toFixed(2)}%`}
            icon="activity"
            valueColor={colors.primary}
            theme={colors}
            subtext="Central bank rate"
          />
          <IndicatorItem
            label="Current Account"
            value={formatPercentage(country.currentAccount)}
            icon="globe"
            valueColor={
              country.currentAccount >= 0 ? colors.success : colors.error
            }
            theme={colors}
            subtext="% of GDP"
          />
          <IndicatorItem
            label="Trade Balance"
            value={`$${country.tradeBalance.toFixed(0)}B`}
            icon="shuffle"
            valueColor={tradeColor}
            theme={colors}
            subtext={country.tradeBalance >= 0 ? "Surplus" : "Deficit"}
          />
        </View>
      </Animated.View>

      <Animated.View entering={FadeInDown.duration(350).delay(180).springify()}>
        <ThemedText
          style={[styles.sectionLabel, { color: theme.textSecondary }]}
        >
          TRADE
        </ThemedText>
        <View style={[styles.sectionCard, { backgroundColor: theme.surface }]}>
          <View style={styles.tradeHeaderRow}>
            <View>
              <ThemedText style={[styles.cardTitle, { color: theme.text }]}>
                Exports vs Imports
              </ThemedText>
              <ThemedText
                style={[styles.cardSub, { color: theme.textSecondary }]}
              >
                Trade balance:{" "}
                {country.tradeBalance >= 0 ? "Surplus" : "Deficit"} $
                {Math.abs(country.tradeBalance).toFixed(0)}B
              </ThemedText>
            </View>
            <View
              style={[
                styles.tradeBadge,
                { backgroundColor: tradeColor + "18" },
              ]}
            >
              <Feather
                name={
                  country.tradeBalance >= 0
                    ? "arrow-up-right"
                    : "arrow-down-right"
                }
                size={14}
                color={tradeColor}
              />
              <ThemedText
                style={[styles.tradeBadgeText, { color: tradeColor }]}
              >
                ${Math.abs(country.tradeBalance).toFixed(0)}B
              </ThemedText>
            </View>
          </View>
          <TradeBar
            exports={country.exports}
            imports={country.imports}
            theme={colors}
            colors={colors}
          />
          <View style={styles.tradeDetails}>
            <View style={styles.tradeDetail}>
              <View
                style={[
                  styles.tradeColorDot,
                  { backgroundColor: colors.success },
                ]}
              />
              <ThemedText
                style={[
                  styles.tradeDetailLabel,
                  { color: theme.textSecondary },
                ]}
              >
                Exports
              </ThemedText>
              <ThemedText
                style={[styles.tradeDetailValue, { color: theme.text }]}
              >
                ${country.exports.toFixed(0)}B
              </ThemedText>
            </View>
            <View style={styles.tradeDetail}>
              <View
                style={[
                  styles.tradeColorDot,
                  { backgroundColor: colors.error },
                ]}
              />
              <ThemedText
                style={[
                  styles.tradeDetailLabel,
                  { color: theme.textSecondary },
                ]}
              >
                Imports
              </ThemedText>
              <ThemedText
                style={[styles.tradeDetailValue, { color: theme.text }]}
              >
                ${country.imports.toFixed(0)}B
              </ThemedText>
            </View>
          </View>
        </View>
      </Animated.View>

      <Animated.View entering={FadeInDown.duration(350).delay(240).springify()}>
        <ThemedText
          style={[styles.sectionLabel, { color: theme.textSecondary }]}
        >
          HUMAN DEVELOPMENT
        </ThemedText>
        <View style={[styles.sectionCard, { backgroundColor: theme.surface }]}>
          <View style={styles.hdiRow}>
            <View>
              <ThemedText style={[styles.cardTitle, { color: theme.text }]}>
                HDI Score
              </ThemedText>
              <ThemedText
                style={[styles.cardSub, { color: theme.textSecondary }]}
              >
                Rank #{hdiRank} globally
              </ThemedText>
            </View>
            <View>
              <ThemedText style={[styles.hdiNumber, { color: theme.text }]}>
                {formatHDI(country.hdi)}
              </ThemedText>
            </View>
          </View>
          <HDIGauge hdi={country.hdi} theme={colors} colors={colors} />
        </View>
      </Animated.View>

      <Animated.View entering={FadeInDown.duration(350).delay(300).springify()}>
        <ThemedText
          style={[styles.sectionLabel, { color: theme.textSecondary }]}
        >
          DATA SOURCES
        </ThemedText>
        <View style={[styles.sectionCard, { backgroundColor: theme.surface }]}>
          {dataSources.map((ds, i) => (
            <Pressable
              key={ds.name}
              onPress={() => {
                Linking.openURL(getCountrySourceUrl(ds.name, country)).catch(
                  () => {},
                );
              }}
              style={({ pressed }) => [
                styles.sourceRow,
                i > 0 && {
                  borderTopWidth: StyleSheet.hairlineWidth,
                  borderTopColor: colors.border,
                },
                { opacity: pressed ? 0.7 : 1 },
              ]}
            >
              <View
                style={[
                  styles.sourceDot,
                  { backgroundColor: ChartColors[i % ChartColors.length] },
                ]}
              />
              <View style={styles.sourceInfo}>
                <ThemedText style={[styles.sourceName, { color: theme.text }]}>
                  {ds.name}
                </ThemedText>
                <ThemedText
                  style={[styles.sourceType, { color: theme.textSecondary }]}
                >
                  {ds.type}
                </ThemedText>
              </View>
              <Feather
                name="external-link"
                size={14}
                color={theme.textSecondary}
              />
            </Pressable>
          ))}
        </View>
      </Animated.View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { paddingHorizontal: Spacing.lg },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  sectionLabel: {
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 0.8,
    marginBottom: Spacing.sm,
    marginTop: Spacing.lg,
  },
  heroCard: { borderRadius: BorderRadius.xl, overflow: "hidden" },
  heroTop: {
    flexDirection: "row",
    padding: Spacing.lg,
    gap: Spacing.md,
    alignItems: "flex-start",
  },
  flagLarge: {
    width: 64,
    height: 64,
    borderRadius: BorderRadius.md,
    alignItems: "center",
    justifyContent: "center",
  },
  flagEmoji: { fontSize: 36 },
  heroInfo: { flex: 1 },
  heroName: { fontSize: 22, fontWeight: "700" },
  heroSub: { fontSize: 13, marginTop: 2 },
  badgeRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
    marginTop: Spacing.sm,
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: BorderRadius.xs,
  },
  badgeText: { fontSize: 11, fontWeight: "600" },
  heroStats: {
    flexDirection: "row",
    borderTopWidth: 1,
    paddingVertical: Spacing.md,
  },
  heroStat: { flex: 1, alignItems: "center", gap: 3 },
  heroStatValue: { fontSize: 15, fontWeight: "700" },
  heroStatLabel: { fontSize: 11 },
  heroStatDiv: { width: 1, height: 32, alignSelf: "center" },
  actionRow: {
    flexDirection: "row",
    gap: Spacing.sm,
    padding: Spacing.md,
    paddingTop: 0,
  },
  actionBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    gap: 6,
  },
  actionBtnText: { fontSize: 14, fontWeight: "600" },
  chartCard: { borderRadius: BorderRadius.xl, padding: Spacing.lg },
  chartPlaceholder: {
    height: 160,
    alignItems: "center",
    justifyContent: "center",
  },
  indicatorGrid: { flexDirection: "row", flexWrap: "wrap", gap: Spacing.sm },
  sectionCard: { borderRadius: BorderRadius.xl, padding: Spacing.lg },
  cardTitle: { fontSize: 16, fontWeight: "700" },
  cardSub: { fontSize: 12, marginTop: 3 },
  tradeHeaderRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
  },
  tradeBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: BorderRadius.sm,
  },
  tradeBadgeText: { fontSize: 13, fontWeight: "700" },
  tradeDetails: {
    flexDirection: "row",
    marginTop: Spacing.md,
    gap: Spacing.xl,
  },
  tradeDetail: { flexDirection: "row", alignItems: "center", gap: 6 },
  tradeColorDot: { width: 8, height: 8, borderRadius: 4 },
  tradeDetailLabel: { fontSize: 12 },
  tradeDetailValue: { fontSize: 13, fontWeight: "700" },
  hdiRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
  },
  hdiNumber: { fontSize: 28, fontWeight: "700" },
  sourceRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: Spacing.sm,
    gap: Spacing.md,
  },
  sourceDot: { width: 8, height: 8, borderRadius: 4 },
  sourceInfo: { flex: 1 },
  sourceName: { fontSize: 14, fontWeight: "600" },
  sourceType: { fontSize: 12 },
});
