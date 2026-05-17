import React, { useMemo, useState, useEffect } from "react";
import {
  StyleSheet,
  View,
  ScrollView,
  Pressable,
  Linking,
  InteractionManager,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useHeaderHeight } from "@react-navigation/elements";
import { useRoute, RouteProp } from "@react-navigation/native";
import { Feather } from "@expo/vector-icons";

import { ThemedText } from "@/components/ThemedText";
import { StatCard } from "@/components/StatCard";
import { GDPChart } from "@/components/GDPChart";
import { useTheme } from "@/hooks/useTheme";
import { Spacing, BorderRadius, Colors } from "@/constants/theme";
import { countries, dataSources } from "@/data/countries";
import { RootStackParamList } from "@/navigation/RootStackNavigator";

type CountryDetailRouteProp = RouteProp<RootStackParamList, "CountryDetail">;

export default function CountryDetailScreen() {
  const { theme, isDark } = useTheme();
  const route = useRoute<CountryDetailRouteProp>();
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();

  // Defer heavy chart render until after the navigation slide animation finishes
  const [chartReady, setChartReady] = useState(false);
  useEffect(() => {
    const task = InteractionManager.runAfterInteractions(() => {
      setChartReady(true);
    });
    return () => task.cancel();
  }, []);

  const country = useMemo(
    () => countries.find((c) => c.id === route.params.countryId),
    [route.params.countryId]
  );

  const gdpRank = useMemo(() => {
    if (!country) return 0;
    return (
      [...countries].sort((a, b) => b.gdp - a.gdp).findIndex((c) => c.id === country.id) + 1
    );
  }, [country]);

  const perCapitaRank = useMemo(() => {
    if (!country) return 0;
    return (
      [...countries]
        .sort((a, b) => b.perCapita - a.perCapita)
        .findIndex((c) => c.id === country.id) + 1
    );
  }, [country]);

  if (!country) {
    return (
      <View style={[styles.container, { backgroundColor: theme.backgroundRoot }]}>
        <ThemedText>Country not found</ThemedText>
      </View>
    );
  }

  const colors = isDark ? Colors.dark : Colors.light;

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: theme.backgroundRoot }]}
      contentContainerStyle={[
        styles.content,
        {
          paddingTop: headerHeight + Spacing.xl,
          paddingBottom: insets.bottom + Spacing.xl,
        },
      ]}
      showsVerticalScrollIndicator={false}
    >
      {/* Hero card */}
      <View style={[styles.heroCard, { backgroundColor: theme.surface }]}>
        <View style={[styles.flagLarge, { backgroundColor: theme.backgroundSecondary }]}>
          <ThemedText style={styles.flagEmoji}>{country.flag}</ThemedText>
        </View>
        <ThemedText style={styles.countryName}>{country.name}</ThemedText>
        <ThemedText style={[styles.region, { color: theme.textSecondary }]}>
          {country.region}
        </ThemedText>

        <View style={styles.heroStats}>
          <View style={styles.heroStatItem}>
            <ThemedText style={[styles.heroStatLabel, { color: theme.textSecondary }]}>
              GDP
            </ThemedText>
            <ThemedText style={[styles.heroStatValue, { color: colors.primary }]}>
              {country.gdpFormatted}
            </ThemedText>
          </View>
          <View style={[styles.heroDivider, { backgroundColor: theme.border }]} />
          <View style={styles.heroStatItem}>
            <ThemedText style={[styles.heroStatLabel, { color: theme.textSecondary }]}>
              Per Capita
            </ThemedText>
            <ThemedText style={[styles.heroStatValue, { color: colors.secondary }]}>
              {country.perCapitaFormatted}
            </ThemedText>
          </View>
        </View>
      </View>

      {/* Stat cards */}
      <View style={styles.statsRow}>
        <StatCard
          label="Population"
          value={country.populationFormatted}
          icon="users"
          color={colors.warning}
        />
        <View style={{ width: Spacing.md }} />
        <StatCard
          label="GDP Growth"
          value={`${country.gdpGrowth > 0 ? "+" : ""}${country.gdpGrowth}%`}
          icon={country.gdpGrowth >= 0 ? "trending-up" : "trending-down"}
          color={country.gdpGrowth >= 0 ? colors.success : colors.error}
          subtitle="Annual"
        />
      </View>

      <View style={styles.statsRow}>
        <StatCard
          label="Inflation"
          value={`${country.inflation}%`}
          icon="percent"
          color={country.inflation > 10 ? colors.error : colors.warning}
          subtitle="CPI YoY"
        />
        <View style={{ width: Spacing.md }} />
        <StatCard
          label="Unemployment"
          value={`${country.unemployment}%`}
          icon="briefcase"
          color={country.unemployment > 10 ? colors.error : colors.primary}
          subtitle="Labor Force"
        />
      </View>

      <View style={styles.statsRow}>
        <StatCard
          label="Fiscal Balance"
          value={`${country.fiscalDeficit > 0 ? "+" : ""}${country.fiscalDeficit}%`}
          icon={country.fiscalDeficit >= 0 ? "plus-circle" : "minus-circle"}
          color={country.fiscalDeficit >= 0 ? colors.success : colors.error}
          subtitle="% of GDP"
        />
        <View style={{ width: Spacing.md }} />
        <View style={{ flex: 1 }} />
      </View>

      {/* GDP chart — only rendered after navigation animation completes */}
      {chartReady ? (
        <GDPChart data={country.gdpHistory} title="GDP Trend (15 Years)" />
      ) : (
        <View style={[styles.chartPlaceholder, { backgroundColor: theme.surface }]} />
      )}

      {/* Economic overview */}
      <View style={[styles.infoCard, { backgroundColor: theme.surface }]}>
        <ThemedText style={styles.infoTitle}>Economic Overview</ThemedText>
        <View style={styles.infoRow}>
          <ThemedText style={[styles.infoLabel, { color: theme.textSecondary }]}>
            Country Code
          </ThemedText>
          <ThemedText style={styles.infoValue}>{country.code}</ThemedText>
        </View>
        <View style={[styles.infoDivider, { backgroundColor: theme.border }]} />
        <View style={styles.infoRow}>
          <ThemedText style={[styles.infoLabel, { color: theme.textSecondary }]}>
            Coordinates
          </ThemedText>
          <ThemedText style={styles.infoValue}>
            {country.lat.toFixed(2)}, {country.lng.toFixed(2)}
          </ThemedText>
        </View>
        <View style={[styles.infoDivider, { backgroundColor: theme.border }]} />
        <View style={styles.infoRow}>
          <ThemedText style={[styles.infoLabel, { color: theme.textSecondary }]}>
            GDP Rank
          </ThemedText>
          <ThemedText style={styles.infoValue}>#{gdpRank} Worldwide</ThemedText>
        </View>
        <View style={[styles.infoDivider, { backgroundColor: theme.border }]} />
        <View style={styles.infoRow}>
          <ThemedText style={[styles.infoLabel, { color: theme.textSecondary }]}>
            Per Capita Rank
          </ThemedText>
          <ThemedText style={styles.infoValue}>#{perCapitaRank} Worldwide</ThemedText>
        </View>
      </View>

      {/* Data sources */}
      <View style={[styles.sourcesCard, { backgroundColor: theme.surface }]}>
        <ThemedText style={styles.infoTitle}>Data Sources</ThemedText>
        {dataSources.map((source, index) => (
          <React.Fragment key={source.name}>
            {index > 0 ? (
              <View style={[styles.infoDivider, { backgroundColor: theme.border }]} />
            ) : null}
            <Pressable
              onPress={() => Linking.openURL(source.url)}
              style={({ pressed }) => [styles.sourceRow, { opacity: pressed ? 0.7 : 1 }]}
            >
              <View style={styles.sourceInfo}>
                <View style={[styles.sourceIcon, { backgroundColor: colors.primary + "20" }]}>
                  <Feather name="database" size={16} color={colors.primary} />
                </View>
                <View>
                  <ThemedText style={styles.sourceName}>{source.name}</ThemedText>
                  <ThemedText style={[styles.sourceType, { color: theme.textSecondary }]}>
                    {source.type}
                  </ThemedText>
                </View>
              </View>
              <Feather name="external-link" size={16} color={theme.textSecondary} />
            </Pressable>
          </React.Fragment>
        ))}
      </View>

      <View style={styles.disclaimer}>
        <ThemedText style={[styles.disclaimerText, { color: theme.textSecondary }]}>
          Data sourced from IMF WEO 2024. Figures are estimates for 2023-2024.
        </ThemedText>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { paddingHorizontal: Spacing.lg },
  heroCard: {
    padding: Spacing["2xl"],
    borderRadius: BorderRadius["2xl"],
    alignItems: "center",
    marginBottom: Spacing.lg,
  },
  flagLarge: {
    width: 80,
    height: 80,
    borderRadius: BorderRadius.xl,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: Spacing.lg,
  },
  flagEmoji: { fontSize: 40 },
  countryName: {
    fontSize: 28,
    fontWeight: "700",
    textAlign: "center",
    marginBottom: Spacing.xs,
  },
  region: { fontSize: 16, marginBottom: Spacing.xl },
  heroStats: { flexDirection: "row", alignItems: "center" },
  heroStatItem: { alignItems: "center", paddingHorizontal: Spacing["2xl"] },
  heroStatLabel: {
    fontSize: 12,
    marginBottom: Spacing.xs,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  heroStatValue: { fontSize: 24, fontWeight: "700" },
  heroDivider: { width: 1, height: 40 },
  statsRow: { flexDirection: "row", marginBottom: Spacing.md },
  chartPlaceholder: {
    height: 260,
    borderRadius: BorderRadius.lg,
    marginTop: Spacing.lg,
    opacity: 0.4,
  },
  infoCard: {
    padding: Spacing.xl,
    borderRadius: BorderRadius.lg,
    marginTop: Spacing.lg,
  },
  infoTitle: { fontSize: 18, fontWeight: "600", marginBottom: Spacing.lg },
  infoRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: Spacing.sm,
  },
  infoLabel: { fontSize: 14 },
  infoValue: { fontSize: 14, fontWeight: "500" },
  infoDivider: { height: 1 },
  sourcesCard: {
    padding: Spacing.xl,
    borderRadius: BorderRadius.lg,
    marginTop: Spacing.lg,
  },
  sourceRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: Spacing.md,
  },
  sourceInfo: { flexDirection: "row", alignItems: "center" },
  sourceIcon: {
    width: 36,
    height: 36,
    borderRadius: BorderRadius.sm,
    alignItems: "center",
    justifyContent: "center",
    marginRight: Spacing.md,
  },
  sourceName: { fontSize: 15, fontWeight: "500" },
  sourceType: { fontSize: 12, marginTop: 2 },
  disclaimer: { paddingVertical: Spacing.xl, alignItems: "center" },
  disclaimerText: { fontSize: 12, textAlign: "center", lineHeight: 18 },
});
