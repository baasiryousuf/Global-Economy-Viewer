import React from "react";
import { StyleSheet, View, Pressable, Linking } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useHeaderHeight } from "@react-navigation/elements";
import { useBottomTabBarHeight } from "@react-navigation/bottom-tabs";
import { Feather } from "@expo/vector-icons";

import { KeyboardAwareScrollViewCompat } from "@/components/KeyboardAwareScrollViewCompat";
import { ThemedText } from "@/components/ThemedText";
import { useTheme } from "@/hooks/useTheme";
import { Spacing, BorderRadius, Colors } from "@/constants/theme";
import { countries } from "@/data/countries";

export default function ProfileScreen() {
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const tabBarHeight = useBottomTabBarHeight();
  const { theme, isDark } = useTheme();

  const colors = isDark ? Colors.dark : Colors.light;

  const totalGDP = countries.reduce((sum, c) => sum + c.gdp, 0);
  const avgPerCapita = Math.round(
    countries.reduce((sum, c) => sum + c.perCapita, 0) / countries.length
  );

  const MenuItem = ({
    icon,
    label,
    value,
    onPress,
  }: {
    icon: keyof typeof Feather.glyphMap;
    label: string;
    value?: string;
    onPress?: () => void;
  }) => (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.menuItem,
        { backgroundColor: theme.surface, opacity: pressed && onPress ? 0.8 : 1 },
      ]}
    >
      <View style={styles.menuLeft}>
        <View style={[styles.menuIcon, { backgroundColor: colors.primary + "20" }]}>
          <Feather name={icon} size={18} color={colors.primary} />
        </View>
        <ThemedText style={styles.menuLabel}>{label}</ThemedText>
      </View>
      <View style={styles.menuRight}>
        {value ? (
          <ThemedText style={[styles.menuValue, { color: theme.textSecondary }]}>
            {value}
          </ThemedText>
        ) : null}
        {onPress ? (
          <Feather name="chevron-right" size={18} color={theme.textSecondary} />
        ) : null}
      </View>
    </Pressable>
  );

  return (
    <KeyboardAwareScrollViewCompat
      style={[styles.container, { backgroundColor: theme.backgroundRoot }]}
      contentContainerStyle={[
        styles.content,
        {
          paddingTop: headerHeight + Spacing.xl,
          paddingBottom: tabBarHeight + Spacing.xl,
        },
      ]}
      scrollIndicatorInsets={{ bottom: insets.bottom }}
    >
      <View style={[styles.statsCard, { backgroundColor: theme.surface }]}>
        <View style={[styles.statsIcon, { backgroundColor: colors.primary + "20" }]}>
          <Feather name="globe" size={32} color={colors.primary} />
        </View>
        <ThemedText style={styles.statsTitle}>GeoMetrics</ThemedText>
        <ThemedText style={[styles.statsSubtitle, { color: theme.textSecondary }]}>
          Global Economic Data Explorer
        </ThemedText>
        
        <View style={styles.statsRow}>
          <View style={styles.statItem}>
            <ThemedText style={[styles.statNumber, { color: colors.primary }]}>
              {countries.length}
            </ThemedText>
            <ThemedText style={[styles.statLabel, { color: theme.textSecondary }]}>
              Countries
            </ThemedText>
          </View>
          <View style={[styles.statDivider, { backgroundColor: theme.border }]} />
          <View style={styles.statItem}>
            <ThemedText style={[styles.statNumber, { color: colors.secondary }]}>
              ${(totalGDP / 1e12).toFixed(0)}T
            </ThemedText>
            <ThemedText style={[styles.statLabel, { color: theme.textSecondary }]}>
              Total GDP
            </ThemedText>
          </View>
          <View style={[styles.statDivider, { backgroundColor: theme.border }]} />
          <View style={styles.statItem}>
            <ThemedText style={[styles.statNumber, { color: colors.warning }]}>
              ${(avgPerCapita / 1000).toFixed(0)}K
            </ThemedText>
            <ThemedText style={[styles.statLabel, { color: theme.textSecondary }]}>
              Avg Per Capita
            </ThemedText>
          </View>
        </View>
      </View>

      <ThemedText style={[styles.sectionTitle, { color: theme.textSecondary }]}>
        DATA
      </ThemedText>
      <View style={styles.menuGroup}>
        <MenuItem icon="database" label="Data Source" value="World Bank" />
        <MenuItem icon="calendar" label="Last Updated" value="2023" />
        <MenuItem icon="layers" label="Regions" value="7" />
      </View>

      <ThemedText style={[styles.sectionTitle, { color: theme.textSecondary }]}>
        ABOUT
      </ThemedText>
      <View style={styles.menuGroup}>
        <MenuItem icon="info" label="Version" value="1.0.0" />
        <MenuItem
          icon="external-link"
          label="World Bank Data"
          onPress={() => Linking.openURL("https://data.worldbank.org")}
        />
      </View>

      <View style={styles.footer}>
        <ThemedText style={[styles.footerText, { color: theme.textSecondary }]}>
          Built with React Native & Expo
        </ThemedText>
        <ThemedText style={[styles.footerText, { color: theme.textSecondary }]}>
          Economic data from World Bank Open Data
        </ThemedText>
      </View>
    </KeyboardAwareScrollViewCompat>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    paddingHorizontal: Spacing.lg,
  },
  statsCard: {
    padding: Spacing["2xl"],
    borderRadius: BorderRadius["2xl"],
    alignItems: "center",
    marginBottom: Spacing.xl,
  },
  statsIcon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: Spacing.lg,
  },
  statsTitle: {
    fontSize: 24,
    fontWeight: "700",
    marginBottom: Spacing.xs,
  },
  statsSubtitle: {
    fontSize: 14,
    marginBottom: Spacing.xl,
  },
  statsRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  statItem: {
    alignItems: "center",
    paddingHorizontal: Spacing.lg,
  },
  statNumber: {
    fontSize: 20,
    fontWeight: "700",
    marginBottom: Spacing.xs,
  },
  statLabel: {
    fontSize: 11,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  statDivider: {
    width: 1,
    height: 30,
  },
  sectionTitle: {
    fontSize: 12,
    fontWeight: "600",
    letterSpacing: 0.5,
    marginBottom: Spacing.sm,
    marginLeft: Spacing.xs,
  },
  menuGroup: {
    marginBottom: Spacing.xl,
    gap: Spacing.sm,
  },
  menuItem: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: Spacing.lg,
    borderRadius: BorderRadius.lg,
  },
  menuLeft: {
    flexDirection: "row",
    alignItems: "center",
  },
  menuIcon: {
    width: 36,
    height: 36,
    borderRadius: BorderRadius.sm,
    alignItems: "center",
    justifyContent: "center",
    marginRight: Spacing.md,
  },
  menuLabel: {
    fontSize: 16,
  },
  menuRight: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
  },
  menuValue: {
    fontSize: 14,
  },
  footer: {
    alignItems: "center",
    paddingVertical: Spacing.xl,
    gap: Spacing.xs,
  },
  footerText: {
    fontSize: 12,
  },
});
