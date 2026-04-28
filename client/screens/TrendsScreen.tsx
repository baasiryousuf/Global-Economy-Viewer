import React, { useMemo, useState, useCallback } from "react";
import { StyleSheet, View, Pressable, ScrollView, Linking } from "react-native";
import Animated, {
  FadeInDown,
  FadeIn,
  Layout,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useHeaderHeight } from "@react-navigation/elements";
import { useBottomTabBarHeight } from "@react-navigation/bottom-tabs";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { Feather } from "@expo/vector-icons";

import { ThemedText } from "@/components/ThemedText";
import { useTheme } from "@/hooks/useTheme";
import { Spacing, BorderRadius, Colors } from "@/constants/theme";
import { countries, dataSources, Country } from "@/data/countries";
import { RootStackParamList } from "@/navigation/RootStackNavigator";

type TrendsNavigationProp = NativeStackNavigationProp<RootStackParamList>;

type TrendCategory = {
  key: string;
  label: string;
  icon: keyof typeof Feather.glyphMap;
  color: (colors: typeof Colors.dark) => string;
  sortFn: (a: Country, b: Country) => number;
  formatValue: (c: Country) => string;
  positiveIsGood: boolean;
};

const TREND_CATEGORIES: TrendCategory[] = [
  {
    key: "gdpGrowth",
    label: "GDP Growth",
    icon: "trending-up",
    color: (c) => c.success,
    sortFn: (a, b) => b.gdpGrowth - a.gdpGrowth,
    formatValue: (c) => `${c.gdpGrowth > 0 ? "+" : ""}${c.gdpGrowth.toFixed(1)}%`,
    positiveIsGood: true,
  },
  {
    key: "inflation",
    label: "Inflation",
    icon: "percent",
    color: (c) => c.warning,
    sortFn: (a, b) => b.inflation - a.inflation,
    formatValue: (c) => `${c.inflation.toFixed(1)}%`,
    positiveIsGood: false,
  },
  {
    key: "unemployment",
    label: "Unemployment",
    icon: "users",
    color: (c) => c.error,
    sortFn: (a, b) => b.unemployment - a.unemployment,
    formatValue: (c) => `${c.unemployment.toFixed(1)}%`,
    positiveIsGood: false,
  },
  {
    key: "fiscal",
    label: "Fiscal Balance",
    icon: "credit-card",
    color: (c) => c.primary,
    sortFn: (a, b) => b.fiscalDeficit - a.fiscalDeficit,
    formatValue: (c) =>
      `${c.fiscalDeficit > 0 ? "+" : ""}${c.fiscalDeficit.toFixed(1)}%`,
    positiveIsGood: true,
  },
];

export default function TrendsScreen() {
  const { theme, isDark } = useTheme();
  const navigation = useNavigation<TrendsNavigationProp>();
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const tabBarHeight = useBottomTabBarHeight();

  const colors = isDark ? Colors.dark : Colors.light;
  const [activeCategory, setActiveCategory] = useState<TrendCategory>(
    TREND_CATEGORIES[0]
  );

  const ranked = useMemo(() => {
    return [...countries].sort(activeCategory.sortFn).slice(0, 10);
  }, [activeCategory]);

  const totalGDP = useMemo(
    () => countries.reduce((sum, c) => sum + c.gdp, 0),
    []
  );
  const avgInflation = useMemo(
    () =>
      (
        countries.reduce((sum, c) => sum + c.inflation, 0) / countries.length
      ).toFixed(1),
    []
  );
  const avgGrowth = useMemo(
    () =>
      (
        countries.reduce((sum, c) => sum + c.gdpGrowth, 0) / countries.length
      ).toFixed(1),
    []
  );

  const handleCountryPress = useCallback(
    (country: Country) => {
      navigation.navigate("CountryDetail", { countryId: country.id });
    },
    [navigation]
  );

  const accent = activeCategory.color(colors);

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: theme.backgroundRoot }]}
      contentContainerStyle={[
        styles.content,
        {
          paddingTop: headerHeight + Spacing.lg,
          paddingBottom: tabBarHeight + Spacing.xl,
        },
      ]}
      showsVerticalScrollIndicator={false}
      scrollIndicatorInsets={{ bottom: insets.bottom }}
    >
      <Animated.View
        entering={FadeInDown.duration(400).springify()}
        style={[styles.heroCard, { backgroundColor: theme.surface }]}
      >
        <ThemedText style={[styles.heroLabel, { color: theme.textSecondary }]}>
          GLOBAL OVERVIEW
        </ThemedText>
        <View style={styles.heroRow}>
          <View style={styles.heroStat}>
            <ThemedText style={[styles.heroValue, { color: colors.primary }]}>
              ${(totalGDP / 1e12).toFixed(0)}T
            </ThemedText>
            <ThemedText
              style={[styles.heroSubLabel, { color: theme.textSecondary }]}
            >
              Total GDP
            </ThemedText>
          </View>
          <View style={[styles.heroDivider, { backgroundColor: theme.border }]} />
          <View style={styles.heroStat}>
            <ThemedText style={[styles.heroValue, { color: colors.success }]}>
              {avgGrowth}%
            </ThemedText>
            <ThemedText
              style={[styles.heroSubLabel, { color: theme.textSecondary }]}
            >
              Avg Growth
            </ThemedText>
          </View>
          <View style={[styles.heroDivider, { backgroundColor: theme.border }]} />
          <View style={styles.heroStat}>
            <ThemedText style={[styles.heroValue, { color: colors.warning }]}>
              {avgInflation}%
            </ThemedText>
            <ThemedText
              style={[styles.heroSubLabel, { color: theme.textSecondary }]}
            >
              Avg Inflation
            </ThemedText>
          </View>
        </View>
      </Animated.View>

      <Animated.View
        entering={FadeInDown.duration(400).delay(100).springify()}
      >
        <ThemedText style={[styles.sectionTitle, { color: theme.textSecondary }]}>
          INDICATOR
        </ThemedText>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chipScroll}
        >
          {TREND_CATEGORIES.map((cat) => {
            const isActive = activeCategory.key === cat.key;
            const catColor = cat.color(colors);
            return (
              <Pressable
                key={cat.key}
                onPress={() => setActiveCategory(cat)}
                style={({ pressed }) => [
                  styles.chip,
                  {
                    backgroundColor: isActive ? catColor : theme.surface,
                    borderColor: isActive ? catColor : theme.border,
                    opacity: pressed ? 0.85 : 1,
                  },
                ]}
                testID={`chip-trend-${cat.key}`}
              >
                <Feather
                  name={cat.icon}
                  size={14}
                  color={isActive ? "#FFFFFF" : catColor}
                />
                <ThemedText
                  style={[
                    styles.chipText,
                    { color: isActive ? "#FFFFFF" : theme.text },
                  ]}
                >
                  {cat.label}
                </ThemedText>
              </Pressable>
            );
          })}
        </ScrollView>
      </Animated.View>

      <Animated.View
        entering={FadeIn.duration(300)}
        style={styles.rankSection}
      >
        <View style={styles.rankHeader}>
          <ThemedText style={styles.rankTitle}>
            Top 10 by {activeCategory.label}
          </ThemedText>
          <ThemedText
            style={[styles.rankSubtitle, { color: theme.textSecondary }]}
          >
            Tap a country to view full details
          </ThemedText>
        </View>

        <View style={styles.rankList}>
          {ranked.map((country, index) => (
            <Animated.View
              key={country.id}
              entering={FadeInDown.duration(300).delay(index * 40)}
              layout={Layout.springify()}
            >
              <Pressable
                onPress={() => handleCountryPress(country)}
                style={({ pressed }) => [
                  styles.rankItem,
                  {
                    backgroundColor: theme.surface,
                    opacity: pressed ? 0.85 : 1,
                    transform: [{ scale: pressed ? 0.98 : 1 }],
                  },
                ]}
                testID={`row-trend-${country.id}`}
              >
                <View
                  style={[
                    styles.rankNum,
                    {
                      backgroundColor:
                        index < 3 ? accent + "30" : theme.backgroundSecondary,
                    },
                  ]}
                >
                  <ThemedText
                    style={[
                      styles.rankNumText,
                      { color: index < 3 ? accent : theme.textSecondary },
                    ]}
                  >
                    {index + 1}
                  </ThemedText>
                </View>
                <View
                  style={[
                    styles.flagPill,
                    { backgroundColor: theme.backgroundSecondary },
                  ]}
                >
                  <ThemedText style={styles.flagPillText}>
                    {country.flag}
                  </ThemedText>
                </View>
                <View style={styles.rankInfo}>
                  <ThemedText style={styles.rankName} numberOfLines={1}>
                    {country.name}
                  </ThemedText>
                  <ThemedText
                    style={[styles.rankRegion, { color: theme.textSecondary }]}
                  >
                    {country.region}
                  </ThemedText>
                </View>
                <View style={styles.rankRight}>
                  <ThemedText
                    style={[
                      styles.rankValue,
                      { color: accent },
                    ]}
                  >
                    {activeCategory.formatValue(country)}
                  </ThemedText>
                  <Feather
                    name="chevron-right"
                    size={16}
                    color={theme.textSecondary}
                  />
                </View>
              </Pressable>
            </Animated.View>
          ))}
        </View>
      </Animated.View>

      <Animated.View
        entering={FadeInDown.duration(400).delay(200).springify()}
      >
        <ThemedText style={[styles.sectionTitle, { color: theme.textSecondary }]}>
          DATA SOURCES
        </ThemedText>
        <View style={styles.sourceList}>
          {dataSources.map((source) => (
            <Pressable
              key={source.name}
              onPress={() => Linking.openURL(source.url)}
              style={({ pressed }) => [
                styles.sourceItem,
                {
                  backgroundColor: theme.surface,
                  opacity: pressed ? 0.85 : 1,
                },
              ]}
            >
              <View
                style={[
                  styles.sourceIcon,
                  { backgroundColor: colors.primary + "20" },
                ]}
              >
                <Feather name="database" size={16} color={colors.primary} />
              </View>
              <View style={styles.sourceInfo}>
                <ThemedText style={styles.sourceName}>{source.name}</ThemedText>
                <ThemedText
                  style={[styles.sourceType, { color: theme.textSecondary }]}
                >
                  {source.type}
                </ThemedText>
              </View>
              <Feather name="external-link" size={16} color={theme.textSecondary} />
            </Pressable>
          ))}
        </View>
      </Animated.View>

      <View style={styles.footer}>
        <ThemedText style={[styles.footerText, { color: theme.textSecondary }]}>
          GeoMetrics · v1.0.0
        </ThemedText>
        <ThemedText style={[styles.footerText, { color: theme.textSecondary }]}>
          Data 2022-2023 · {countries.length} countries
        </ThemedText>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { paddingHorizontal: Spacing.lg },
  heroCard: {
    padding: Spacing.xl,
    borderRadius: BorderRadius.lg,
    marginBottom: Spacing.xl,
  },
  heroLabel: {
    fontSize: 11,
    fontWeight: "600",
    letterSpacing: 0.8,
    marginBottom: Spacing.md,
  },
  heroRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  heroStat: {
    flex: 1,
    alignItems: "center",
  },
  heroValue: {
    fontSize: 22,
    fontWeight: "700",
    marginBottom: 2,
  },
  heroSubLabel: {
    fontSize: 11,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  heroDivider: {
    width: 1,
    height: 36,
  },
  sectionTitle: {
    fontSize: 12,
    fontWeight: "600",
    letterSpacing: 0.8,
    marginBottom: Spacing.sm,
    marginTop: Spacing.sm,
    marginLeft: Spacing.xs,
  },
  chipScroll: {
    paddingHorizontal: Spacing.xs,
    paddingBottom: Spacing.sm,
    gap: Spacing.sm,
  },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.xs,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.full,
    borderWidth: 1,
    marginRight: Spacing.sm,
  },
  chipText: {
    fontSize: 13,
    fontWeight: "600",
  },
  rankSection: {
    marginTop: Spacing.lg,
    marginBottom: Spacing.xl,
  },
  rankHeader: {
    marginBottom: Spacing.md,
    paddingHorizontal: Spacing.xs,
  },
  rankTitle: {
    fontSize: 18,
    fontWeight: "700",
    marginBottom: 2,
  },
  rankSubtitle: {
    fontSize: 12,
  },
  rankList: {
    gap: Spacing.sm,
  },
  rankItem: {
    flexDirection: "row",
    alignItems: "center",
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
    gap: Spacing.md,
  },
  rankNum: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  rankNumText: {
    fontSize: 13,
    fontWeight: "700",
  },
  flagPill: {
    width: 38,
    height: 38,
    borderRadius: BorderRadius.sm,
    alignItems: "center",
    justifyContent: "center",
  },
  flagPillText: {
    fontSize: 20,
  },
  rankInfo: {
    flex: 1,
  },
  rankName: {
    fontSize: 15,
    fontWeight: "600",
    marginBottom: 1,
  },
  rankRegion: {
    fontSize: 12,
  },
  rankRight: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.xs,
  },
  rankValue: {
    fontSize: 15,
    fontWeight: "700",
  },
  sourceList: {
    gap: Spacing.sm,
    marginBottom: Spacing.xl,
  },
  sourceItem: {
    flexDirection: "row",
    alignItems: "center",
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
    gap: Spacing.md,
  },
  sourceIcon: {
    width: 36,
    height: 36,
    borderRadius: BorderRadius.sm,
    alignItems: "center",
    justifyContent: "center",
  },
  sourceInfo: {
    flex: 1,
  },
  sourceName: {
    fontSize: 15,
    fontWeight: "600",
    marginBottom: 1,
  },
  sourceType: {
    fontSize: 12,
  },
  footer: {
    alignItems: "center",
    paddingVertical: Spacing.lg,
    gap: 4,
  },
  footerText: {
    fontSize: 11,
  },
});
