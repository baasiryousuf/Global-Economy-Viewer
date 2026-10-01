import React, { useMemo } from "react";
import { View, StyleSheet, ScrollView, Pressable } from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";
import { useHeaderHeight } from "@react-navigation/elements";
import { useBottomTabBarHeight } from "@react-navigation/bottom-tabs";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { Feather } from "@expo/vector-icons";

import { ThemedText } from "@/components/ThemedText";
import { useTheme } from "@/hooks/useTheme";
import { Spacing, BorderRadius, Colors, RegionColors } from "@/constants/theme";
import { countries, Country } from "@/data/countries";
import { RootStackParamList } from "@/navigation/RootStackNavigator";

type NavProp = NativeStackNavigationProp<RootStackParamList>;

interface Insight {
  icon: keyof typeof Feather.glyphMap;
  color: string;
  title: string;
  text: string;
}

function buildInsights(list: Country[]): Insight[] {
  const byGrowth = [...list].sort((a, b) => b.gdpGrowth - a.gdpGrowth);
  const leader = byGrowth[0];
  const highInfl = list
    .filter((c) => c.inflation > 15)
    .sort((a, b) => b.inflation - a.inflation);
  const tradeLeader = [...list].sort(
    (a, b) => b.tradeBalance - a.tradeBalance,
  )[0];
  const hdiLeader = [...list].sort((a, b) => b.hdi - a.hdi)[0];
  const debtRisk = [...list]
    .filter((c) => c.governmentDebt > 100)
    .sort((a, b) => b.governmentDebt - a.governmentDebt);

  const base: Insight[] = [
    {
      icon: "trending-up",
      color: "#10B981",
      title: "Growth Leaders",
      text: `${leader.name} leads global growth at ${leader.gdpGrowth > 0 ? "+" : ""}${leader.gdpGrowth.toFixed(1)}%, driven by strong domestic investment and export momentum.`,
    },
    {
      icon: "shuffle",
      color: "#3B82F6",
      title: "Trade Dynamics",
      text: `${tradeLeader.name} holds the largest trade surplus at $${tradeLeader.tradeBalance.toFixed(0)}B, reflecting robust export competitiveness.`,
    },
    {
      icon: "award",
      color: "#A78BFA",
      title: "Human Development",
      text: `${hdiLeader.name} ranks highest in human development at HDI ${hdiLeader.hdi.toFixed(3)}, excelling in health, education, and quality of life.`,
    },
  ];

  if (highInfl.length > 0) {
    base.splice(1, 0, {
      icon: "alert-triangle",
      color: "#EF4444",
      title: "Inflation Pressure",
      text: `${highInfl.length} ${highInfl.length === 1 ? "economy faces" : "economies face"} inflation above 15%. ${highInfl[0].name} leads at ${highInfl[0].inflation.toFixed(1)}%, demanding aggressive monetary policy.`,
    });
  } else if (debtRisk.length > 0) {
    base.splice(2, 0, {
      icon: "credit-card",
      color: "#F59E0B",
      title: "Debt Watch",
      text: `${debtRisk.length} ${debtRisk.length === 1 ? "country has" : "countries have"} government debt above 100% of GDP. ${debtRisk[0].name} leads at ${debtRisk[0].governmentDebt.toFixed(0)}%.`,
    });
  }

  return base.slice(0, 4);
}

function SectionHeader({
  title,
  subtitle,
  color,
}: {
  title: string;
  subtitle?: string;
  color?: string;
}) {
  const { theme } = useTheme();
  return (
    <View style={[secStyles.wrap, { borderLeftColor: color ?? theme.primary }]}>
      <ThemedText style={secStyles.title}>{title}</ThemedText>
      {subtitle ? (
        <ThemedText style={[secStyles.sub, { color: theme.textSecondary }]}>
          {subtitle}
        </ThemedText>
      ) : null}
    </View>
  );
}

const secStyles = StyleSheet.create({
  wrap: {
    paddingLeft: Spacing.md,
    borderLeftWidth: 3,
    marginBottom: Spacing.md,
  },
  title: {
    fontSize: 12,
    fontWeight: "700",
    letterSpacing: 0.9,
    textTransform: "uppercase",
  },
  sub: { fontSize: 11, marginTop: 2 },
});

function KPICard({
  label,
  value,
  sub,
  icon,
  color,
  theme,
}: {
  label: string;
  value: string;
  sub: string;
  icon: keyof typeof Feather.glyphMap;
  color: string;
  theme: typeof Colors.dark;
}) {
  return (
    <View style={[kpiStyles.card, { backgroundColor: theme.surface }]}>
      <View style={[kpiStyles.icon, { backgroundColor: color + "22" }]}>
        <Feather name={icon} size={15} color={color} />
      </View>
      <ThemedText style={[kpiStyles.value, { color: theme.text }]}>
        {value}
      </ThemedText>
      <ThemedText style={[kpiStyles.label, { color: theme.textSecondary }]}>
        {label}
      </ThemedText>
      <ThemedText style={[kpiStyles.sub, { color: theme.textTertiary }]}>
        {sub}
      </ThemedText>
    </View>
  );
}

const kpiStyles = StyleSheet.create({
  card: { flex: 1, borderRadius: BorderRadius.lg, padding: Spacing.md, gap: 2 },
  icon: {
    width: 30,
    height: 30,
    borderRadius: BorderRadius.sm,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: Spacing.xs,
  },
  value: { fontSize: 17, fontWeight: "800" },
  label: { fontSize: 10, fontWeight: "600", marginTop: 1 },
  sub: { fontSize: 9, marginTop: 1 },
});

function MoverCard({
  country,
  onPress,
  colors,
}: {
  country: Country;
  onPress: () => void;
  colors: typeof Colors.light;
}) {
  const { theme } = useTheme();
  const isPos = country.gdpGrowth >= 0;
  const gc = isPos ? colors.success : colors.error;
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        moverStyles.card,
        { backgroundColor: theme.surface, opacity: pressed ? 0.82 : 1 },
      ]}
      testID={`card-mover-${country.id}`}
    >
      <ThemedText style={moverStyles.flag}>{country.flag}</ThemedText>
      <ThemedText
        style={[moverStyles.name, { color: theme.text }]}
        numberOfLines={1}
      >
        {country.name}
      </ThemedText>
      <View style={[moverStyles.badge, { backgroundColor: gc + "22" }]}>
        <Feather
          name={isPos ? "arrow-up-right" : "arrow-down-right"}
          size={9}
          color={gc}
        />
        <ThemedText style={[moverStyles.rate, { color: gc }]}>
          {isPos ? "+" : ""}
          {country.gdpGrowth.toFixed(1)}%
        </ThemedText>
      </View>
      <ThemedText style={[moverStyles.gdp, { color: theme.textSecondary }]}>
        {country.gdpFormatted}
      </ThemedText>
    </Pressable>
  );
}

const moverStyles = StyleSheet.create({
  card: {
    width: 114,
    borderRadius: BorderRadius.lg,
    padding: Spacing.md,
    marginRight: Spacing.sm,
    gap: 3,
  },
  flag: { fontSize: 24 },
  name: { fontSize: 11, fontWeight: "600", marginTop: 3 },
  badge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 2,
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: BorderRadius.full,
    alignSelf: "flex-start",
    marginTop: 2,
  },
  rate: { fontSize: 11, fontWeight: "700" },
  gdp: { fontSize: 10, marginTop: 1 },
});

function RankingRow({
  rank,
  country,
  maxGdp,
  onPress,
  theme,
  colors,
}: {
  rank: number;
  country: Country;
  maxGdp: number;
  onPress: () => void;
  theme: typeof Colors.dark;
  colors: typeof Colors.dark;
}) {
  const ratio = maxGdp > 0 ? country.gdp / maxGdp : 0;
  const isPos = country.gdpGrowth >= 0;
  const gc = isPos ? colors.success : colors.error;
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        rnkStyles.row,
        { backgroundColor: theme.surface, opacity: pressed ? 0.85 : 1 },
      ]}
      testID={`row-rank-${country.id}`}
    >
      <ThemedText style={[rnkStyles.num, { color: theme.textTertiary }]}>
        {rank < 10 ? `0${rank}` : `${rank}`}
      </ThemedText>
      <ThemedText style={rnkStyles.flag}>{country.flag}</ThemedText>
      <View style={rnkStyles.info}>
        <View style={rnkStyles.nameRow}>
          <ThemedText
            style={[rnkStyles.name, { color: theme.text }]}
            numberOfLines={1}
          >
            {country.name}
          </ThemedText>
          <View style={[rnkStyles.chip, { backgroundColor: gc + "1A" }]}>
            <Feather
              name={isPos ? "arrow-up-right" : "arrow-down-right"}
              size={8}
              color={gc}
            />
            <ThemedText style={[rnkStyles.chg, { color: gc }]}>
              {isPos ? "+" : ""}
              {country.gdpGrowth.toFixed(1)}%
            </ThemedText>
          </View>
        </View>
        <View style={rnkStyles.barRow}>
          <View
            style={[
              rnkStyles.barBg,
              { backgroundColor: theme.backgroundSecondary },
            ]}
          >
            <View
              style={[
                rnkStyles.barFill,
                {
                  width: `${ratio * 100}%` as any,
                  backgroundColor: colors.primary,
                },
              ]}
            />
          </View>
          <ThemedText style={[rnkStyles.gdp, { color: theme.textSecondary }]}>
            {country.gdpFormatted}
          </ThemedText>
        </View>
      </View>
    </Pressable>
  );
}

const rnkStyles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: BorderRadius.md,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    marginBottom: Spacing.xs,
    gap: Spacing.sm,
  },
  num: { fontSize: 11, fontWeight: "600", width: 22, textAlign: "center" },
  flag: { fontSize: 19 },
  info: { flex: 1 },
  nameRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 5,
  },
  name: { fontSize: 13, fontWeight: "600", flex: 1 },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 2,
    paddingHorizontal: 5,
    paddingVertical: 2,
    borderRadius: BorderRadius.full,
  },
  chg: { fontSize: 9, fontWeight: "700" },
  barRow: { flexDirection: "row", alignItems: "center", gap: Spacing.sm },
  barBg: { flex: 1, height: 4, borderRadius: 2, overflow: "hidden" },
  barFill: { height: "100%", borderRadius: 2 },
  gdp: { fontSize: 10, fontWeight: "600", width: 58, textAlign: "right" },
});

function InsightCard({
  insight,
  theme,
}: {
  insight: Insight;
  theme: typeof Colors.dark;
}) {
  return (
    <View
      style={[
        inStyles.card,
        {
          backgroundColor: insight.color + "0E",
          borderColor: insight.color + "35",
        },
      ]}
    >
      <View
        style={[inStyles.iconBox, { backgroundColor: insight.color + "22" }]}
      >
        <Feather name={insight.icon} size={14} color={insight.color} />
      </View>
      <ThemedText style={[inStyles.title, { color: theme.text }]}>
        {insight.title}
      </ThemedText>
      <ThemedText
        style={[inStyles.body, { color: theme.textSecondary }]}
        numberOfLines={5}
      >
        {insight.text}
      </ThemedText>
    </View>
  );
}

const inStyles = StyleSheet.create({
  card: {
    flex: 1,
    minWidth: "46%",
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    padding: Spacing.md,
    gap: 5,
  },
  iconBox: {
    width: 26,
    height: 26,
    borderRadius: BorderRadius.sm,
    alignItems: "center",
    justifyContent: "center",
  },
  title: { fontSize: 11, fontWeight: "700" },
  body: { fontSize: 10, lineHeight: 14 },
});

export default function DashboardScreen() {
  const { theme, isDark } = useTheme();
  const colors = isDark ? Colors.dark : Colors.light;
  const headerHeight = useHeaderHeight();
  const tabBarHeight = useBottomTabBarHeight();
  const navigation = useNavigation<NavProp>();

  const worldGdp = useMemo(() => countries.reduce((s, c) => s + c.gdp, 0), []);
  const avgGrowth = useMemo(
    () =>
      countries.reduce((s, c) => s + c.gdpGrowth, 0) / (countries.length || 1),
    [],
  );
  const avgInflation = useMemo(
    () =>
      countries.reduce((s, c) => s + c.inflation, 0) / (countries.length || 1),
    [],
  );
  const topGdp = useMemo(
    () => [...countries].sort((a, b) => b.gdp - a.gdp).slice(0, 10),
    [],
  );
  const maxGdp = useMemo(() => topGdp[0]?.gdp ?? 1, [topGdp]);
  const topGrowers = useMemo(
    () => [...countries].sort((a, b) => b.gdpGrowth - a.gdpGrowth).slice(0, 7),
    [],
  );
  const highInflation = useMemo(
    () =>
      [...countries]
        .filter((c) => c.inflation > 8)
        .sort((a, b) => b.inflation - a.inflation),
    [],
  );
  const insights = useMemo(() => buildInsights(countries), []);

  const regionalData = useMemo(() => {
    const map: Record<string, number> = {};
    countries.forEach((c) => {
      map[c.region] = (map[c.region] ?? 0) + c.gdp;
    });
    const sorted = Object.entries(map).sort((a, b) => b[1] - a[1]);
    const maxR = sorted[0]?.[1] ?? 1;
    return sorted.map(([region, gdp]) => ({ region, gdp, ratio: gdp / maxR }));
  }, []);

  const worldGdpStr = useMemo(() => {
    const t = worldGdp / 1e12;
    return t >= 1 ? `$${t.toFixed(1)}T` : `$${(worldGdp / 1e9).toFixed(0)}B`;
  }, [worldGdp]);

  const today = new Date().toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });

  const goTo = (country: Country) =>
    navigation.navigate("CountryDetail", { countryId: country.id });

  return (
    <ScrollView
      style={[styles.root, { backgroundColor: theme.backgroundRoot }]}
      contentContainerStyle={{
        paddingTop: headerHeight + Spacing.xl,
        paddingBottom: tabBarHeight + Spacing["2xl"],
      }}
      showsVerticalScrollIndicator={false}
    >
      {/* ── Header ── */}
      <Animated.View
        entering={FadeInDown.delay(0).duration(380)}
        style={styles.headerSection}
      >
        <View style={styles.headerRow}>
          <ThemedText style={styles.headerTitle}>Global Markets</ThemedText>
          <View style={styles.liveBadge}>
            <View style={styles.liveDot} />
            <ThemedText style={styles.liveText}>LIVE</ThemedText>
          </View>
        </View>
        <ThemedText style={[styles.headerSub, { color: theme.textSecondary }]}>
          {today} · {countries.length} economies tracked
        </ThemedText>
      </Animated.View>

      {/* ── World Snapshot ── */}
      <Animated.View
        entering={FadeInDown.delay(60).duration(380)}
        style={styles.section}
      >
        <View style={styles.kpiRow}>
          <KPICard
            label="World GDP"
            value={worldGdpStr}
            sub="2025 nominal"
            icon="globe"
            color={colors.primary}
            theme={theme}
          />
          <KPICard
            label="Avg Growth"
            value={`${avgGrowth >= 0 ? "+" : ""}${avgGrowth.toFixed(1)}%`}
            sub="GDP growth rate"
            icon="trending-up"
            color={avgGrowth >= 0 ? colors.success : colors.error}
            theme={theme}
          />
          <KPICard
            label="Avg Inflation"
            value={`${avgInflation.toFixed(1)}%`}
            sub="Consumer prices"
            icon="percent"
            color={
              avgInflation > 10
                ? colors.error
                : avgInflation > 5
                  ? colors.warning
                  : colors.success
            }
            theme={theme}
          />
        </View>
      </Animated.View>

      {/* ── Growth Leaders ── */}
      <Animated.View
        entering={FadeInDown.delay(100).duration(380)}
        style={styles.section}
      >
        <SectionHeader
          title="Fastest Growing Economies"
          subtitle="Ranked by 2025 GDP growth rate"
          color={colors.success}
        />
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.hScroll}
          contentContainerStyle={{
            paddingLeft: Spacing.lg,
            paddingRight: Spacing.lg,
          }}
        >
          {topGrowers.map((c) => (
            <MoverCard
              key={c.id}
              country={c}
              onPress={() => goTo(c)}
              colors={colors}
            />
          ))}
        </ScrollView>
      </Animated.View>

      {/* ── Inflation Watch ── */}
      {highInflation.length > 0 ? (
        <Animated.View
          entering={FadeInDown.delay(140).duration(380)}
          style={styles.section}
        >
          <SectionHeader
            title={`Inflation Alert · ${highInflation.length} Economies`}
            subtitle="Countries with consumer inflation above 8%"
            color={colors.error}
          />
          <View>
            {highInflation.slice(0, 6).map((c) => {
              const level =
                c.inflation > 30
                  ? "CRITICAL"
                  : c.inflation > 15
                    ? "HIGH"
                    : "ELEVATED";
              const lc =
                c.inflation > 30
                  ? colors.error
                  : c.inflation > 15
                    ? colors.warning
                    : "#F59E0B";
              const maxInfl = highInflation[0]?.inflation ?? 1;
              const ratio = c.inflation / maxInfl;
              return (
                <Pressable
                  key={c.id}
                  onPress={() => goTo(c)}
                  style={({ pressed }) => [
                    inflStyles.row,
                    {
                      backgroundColor: theme.surface,
                      opacity: pressed ? 0.85 : 1,
                    },
                  ]}
                  testID={`row-inflation-${c.id}`}
                >
                  <ThemedText style={inflStyles.flag}>{c.flag}</ThemedText>
                  <View style={inflStyles.info}>
                    <ThemedText
                      style={[inflStyles.name, { color: theme.text }]}
                    >
                      {c.name}
                    </ThemedText>
                    <View
                      style={[
                        inflStyles.barBg,
                        { backgroundColor: theme.backgroundSecondary },
                      ]}
                    >
                      <View
                        style={[
                          inflStyles.barFill,
                          {
                            width: `${ratio * 100}%` as any,
                            backgroundColor: lc,
                          },
                        ]}
                      />
                    </View>
                  </View>
                  <View style={inflStyles.rateCol}>
                    <ThemedText style={[inflStyles.rate, { color: lc }]}>
                      {c.inflation.toFixed(1)}%
                    </ThemedText>
                    <ThemedText style={[inflStyles.level, { color: lc }]}>
                      {level}
                    </ThemedText>
                  </View>
                </Pressable>
              );
            })}
          </View>
        </Animated.View>
      ) : null}

      {/* ── Smart Insights ── */}
      <Animated.View
        entering={FadeInDown.delay(180).duration(380)}
        style={styles.section}
      >
        <SectionHeader
          title="Smart Insights"
          subtitle="Signals from current economic indicators"
          color={colors.accent}
        />
        <View style={styles.insightGrid}>
          {insights.map((ins, i) => (
            <InsightCard key={i} insight={ins} theme={theme} />
          ))}
        </View>
      </Animated.View>

      {/* ── GDP Rankings ── */}
      <Animated.View
        entering={FadeInDown.delay(220).duration(380)}
        style={styles.section}
      >
        <SectionHeader
          title="GDP Rankings"
          subtitle="Top 10 economies by 2025 nominal GDP"
          color={colors.primary}
        />
        {topGdp.map((c, i) => (
          <RankingRow
            key={c.id}
            rank={i + 1}
            country={c}
            maxGdp={maxGdp}
            onPress={() => goTo(c)}
            theme={theme}
            colors={colors}
          />
        ))}
      </Animated.View>

      {/* ── Regional GDP ── */}
      <Animated.View
        entering={FadeInDown.delay(260).duration(380)}
        style={styles.section}
      >
        <SectionHeader
          title="Regional Output"
          subtitle="Total GDP by geographic region"
          color={colors.secondary}
        />
        {regionalData.map(({ region, gdp, ratio }) => {
          const rc = RegionColors[region] ?? colors.primary;
          const regionStr =
            gdp / 1e12 >= 1
              ? `$${(gdp / 1e12).toFixed(1)}T`
              : `$${(gdp / 1e9).toFixed(0)}B`;
          return (
            <View
              key={region}
              style={[regStyles.row, { backgroundColor: theme.surface }]}
            >
              <View style={[regStyles.dot, { backgroundColor: rc }]} />
              <ThemedText
                style={[regStyles.name, { color: theme.text }]}
                numberOfLines={1}
              >
                {region}
              </ThemedText>
              <View style={regStyles.barWrap}>
                <View
                  style={[
                    regStyles.barBg,
                    { backgroundColor: theme.backgroundSecondary },
                  ]}
                >
                  <View
                    style={[
                      regStyles.barFill,
                      { width: `${ratio * 100}%` as any, backgroundColor: rc },
                    ]}
                  />
                </View>
              </View>
              <ThemedText
                style={[regStyles.val, { color: theme.textSecondary }]}
              >
                {regionStr}
              </ThemedText>
            </View>
          );
        })}
      </Animated.View>
    </ScrollView>
  );
}

const inflStyles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
    marginBottom: Spacing.xs,
    gap: Spacing.sm,
  },
  flag: { fontSize: 22 },
  info: { flex: 1, gap: 5 },
  name: { fontSize: 12, fontWeight: "600" },
  barBg: { height: 4, borderRadius: 2, overflow: "hidden" },
  barFill: { height: "100%", borderRadius: 2 },
  rateCol: { alignItems: "flex-end" },
  rate: { fontSize: 13, fontWeight: "700" },
  level: { fontSize: 8, fontWeight: "700", letterSpacing: 0.5, marginTop: 1 },
});

const regStyles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: BorderRadius.md,
    paddingHorizontal: Spacing.md,
    paddingVertical: 10,
    marginBottom: Spacing.xs,
    gap: Spacing.sm,
  },
  dot: { width: 8, height: 8, borderRadius: 4 },
  name: { fontSize: 12, fontWeight: "600", width: 96 },
  barWrap: { flex: 1 },
  barBg: { height: 5, borderRadius: 3, overflow: "hidden" },
  barFill: { height: "100%", borderRadius: 3 },
  val: { fontSize: 11, fontWeight: "600", width: 52, textAlign: "right" },
});

const styles = StyleSheet.create({
  root: { flex: 1 },
  headerSection: {
    paddingHorizontal: Spacing.lg,
    marginBottom: Spacing["2xl"],
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 4,
  },
  headerTitle: { fontSize: 26, fontWeight: "800", letterSpacing: -0.4 },
  liveBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: "#10B98120",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: BorderRadius.full,
  },
  liveDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: "#10B981" },
  liveText: {
    fontSize: 10,
    fontWeight: "700",
    color: "#10B981",
    letterSpacing: 1,
  },
  headerSub: { fontSize: 12 },
  section: { paddingHorizontal: Spacing.lg, marginBottom: Spacing["2xl"] },
  kpiRow: { flexDirection: "row", gap: Spacing.sm },
  hScroll: { marginHorizontal: -Spacing.lg },
  insightGrid: { flexDirection: "row", flexWrap: "wrap", gap: Spacing.sm },
});
