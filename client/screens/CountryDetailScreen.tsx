import React from "react";
import { StyleSheet, View, ScrollView } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useHeaderHeight } from "@react-navigation/elements";
import { useRoute, RouteProp } from "@react-navigation/native";

import { ThemedText } from "@/components/ThemedText";
import { StatCard } from "@/components/StatCard";
import { GDPChart } from "@/components/GDPChart";
import { useTheme } from "@/hooks/useTheme";
import { Spacing, BorderRadius, Colors } from "@/constants/theme";
import { countries } from "@/data/countries";
import { RootStackParamList } from "@/navigation/RootStackNavigator";

type CountryDetailRouteProp = RouteProp<RootStackParamList, "CountryDetail">;

export default function CountryDetailScreen() {
  const { theme, isDark } = useTheme();
  const route = useRoute<CountryDetailRouteProp>();
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();

  const country = countries.find((c) => c.id === route.params.countryId);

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

      <GDPChart data={country.gdpHistory} title="GDP Trend (5 Years)" />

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
          <ThemedText style={styles.infoValue}>
            #{countries.sort((a, b) => b.gdp - a.gdp).findIndex((c) => c.id === country.id) + 1} Worldwide
          </ThemedText>
        </View>
        <View style={[styles.infoDivider, { backgroundColor: theme.border }]} />
        <View style={styles.infoRow}>
          <ThemedText style={[styles.infoLabel, { color: theme.textSecondary }]}>
            Per Capita Rank
          </ThemedText>
          <ThemedText style={styles.infoValue}>
            #{countries.sort((a, b) => b.perCapita - a.perCapita).findIndex((c) => c.id === country.id) + 1} Worldwide
          </ThemedText>
        </View>
      </View>

      <View style={styles.dataSource}>
        <ThemedText style={[styles.dataSourceText, { color: theme.textSecondary }]}>
          Data source: World Bank (2022-2023 estimates)
        </ThemedText>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    paddingHorizontal: Spacing.lg,
  },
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
  flagEmoji: {
    fontSize: 40,
  },
  countryName: {
    fontSize: 28,
    fontWeight: "700",
    textAlign: "center",
    marginBottom: Spacing.xs,
  },
  region: {
    fontSize: 16,
    marginBottom: Spacing.xl,
  },
  heroStats: {
    flexDirection: "row",
    alignItems: "center",
  },
  heroStatItem: {
    alignItems: "center",
    paddingHorizontal: Spacing["2xl"],
  },
  heroStatLabel: {
    fontSize: 12,
    marginBottom: Spacing.xs,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  heroStatValue: {
    fontSize: 24,
    fontWeight: "700",
  },
  heroDivider: {
    width: 1,
    height: 40,
  },
  statsRow: {
    flexDirection: "row",
    marginBottom: Spacing.lg,
  },
  infoCard: {
    padding: Spacing.xl,
    borderRadius: BorderRadius.lg,
    marginTop: Spacing.lg,
  },
  infoTitle: {
    fontSize: 18,
    fontWeight: "600",
    marginBottom: Spacing.lg,
  },
  infoRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: Spacing.sm,
  },
  infoLabel: {
    fontSize: 14,
  },
  infoValue: {
    fontSize: 14,
    fontWeight: "500",
  },
  infoDivider: {
    height: 1,
  },
  dataSource: {
    paddingVertical: Spacing.xl,
    alignItems: "center",
  },
  dataSourceText: {
    fontSize: 12,
  },
});
