import React, { useState, useMemo, useCallback } from "react";
import {
  View,
  StyleSheet,
  FlatList,
  TextInput,
  Pressable,
  ScrollView,
} from "react-native";
import { useHeaderHeight } from "@react-navigation/elements";
import { useBottomTabBarHeight } from "@react-navigation/bottom-tabs";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { Feather } from "@expo/vector-icons";

import { ThemedText } from "@/components/ThemedText";
import { CountryCard } from "@/components/CountryCard";
import { useTheme } from "@/hooks/useTheme";
import { Spacing, BorderRadius, Colors, RegionColors } from "@/constants/theme";
import { countries, regions, Country } from "@/data/countries";
import { RootStackParamList } from "@/navigation/RootStackNavigator";

type NavProp = NativeStackNavigationProp<RootStackParamList>;
type SortKey =
  | "gdp"
  | "gdpGrowth"
  | "perCapita"
  | "inflation"
  | "unemployment"
  | "hdi"
  | "population"
  | "governmentDebt"
  | "tradeBalance";

interface SortOption {
  key: SortKey;
  label: string;
  icon: keyof typeof Feather.glyphMap;
}
const SORT_OPTIONS: SortOption[] = [
  { key: "gdp", label: "GDP", icon: "bar-chart-2" },
  { key: "gdpGrowth", label: "Growth", icon: "trending-up" },
  { key: "perCapita", label: "Per Capita", icon: "dollar-sign" },
  { key: "inflation", label: "Inflation", icon: "percent" },
  { key: "unemployment", label: "Unemploy.", icon: "users" },
  { key: "hdi", label: "HDI", icon: "award" },
  { key: "governmentDebt", label: "Gov. Debt", icon: "credit-card" },
  { key: "tradeBalance", label: "Trade Bal.", icon: "shuffle" },
];

export default function DataExplorerScreen() {
  const { theme, isDark } = useTheme();
  const colors = isDark ? Colors.dark : Colors.light;
  const headerHeight = useHeaderHeight();
  const tabBarHeight = useBottomTabBarHeight();
  const navigation = useNavigation<NavProp>();

  const [search, setSearch] = useState("");
  const [sortKey, setSortKey] = useState<SortKey>("gdp");
  const [sortDesc, setSortDesc] = useState(true);
  const [region, setRegion] = useState("All");
  const [searchFocused, setSearchFocused] = useState(false);

  const handleCountryPress = useCallback(
    (country: Country) =>
      navigation.navigate("CountryDetail", { countryId: country.id }),
    [navigation],
  );

  const toggleSort = useCallback(
    (key: SortKey) => {
      if (key === sortKey) setSortDesc((d) => !d);
      else {
        setSortKey(key);
        setSortDesc(true);
      }
    },
    [sortKey],
  );

  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim();
    let list = countries.filter((c) => {
      const matchRegion = region === "All" || c.region === region;
      const matchSearch =
        !q ||
        c.name.toLowerCase().includes(q) ||
        c.code.toLowerCase().includes(q);
      return matchRegion && matchSearch;
    });
    return [...list].sort((a, b) => {
      const va = Number(a[sortKey]);
      const vb = Number(b[sortKey]);
      return sortDesc ? vb - va : va - vb;
    });
  }, [search, region, sortKey, sortDesc]);

  const summary = useMemo(() => {
    const total = filtered.reduce((s, c) => s + c.gdp, 0);
    const avgGrowth =
      filtered.reduce((s, c) => s + c.gdpGrowth, 0) / (filtered.length || 1);
    return { total, avgGrowth, count: filtered.length };
  }, [filtered]);

  const renderItem = useCallback(
    ({ item, index }: { item: Country; index: number }) => (
      <CountryCard
        country={item}
        onPress={handleCountryPress}
        rank={index + 1}
        sortKey={sortKey}
      />
    ),
    [handleCountryPress, sortKey],
  );

  const ListHeader = (
    <View>
      <View style={styles.summaryRow}>
        {[
          {
            icon: "list" as const,
            value: `${summary.count}`,
            label: "countries",
            color: colors.primary,
          },
          {
            icon: "bar-chart-2" as const,
            value:
              summary.total >= 1e12
                ? `$${(summary.total / 1e12).toFixed(1)}T`
                : `$${(summary.total / 1e9).toFixed(0)}B`,
            label: "combined GDP",
            color: colors.secondary,
          },
          {
            icon:
              summary.avgGrowth >= 0
                ? ("trending-up" as const)
                : ("trending-down" as const),
            value: `${summary.avgGrowth > 0 ? "+" : ""}${summary.avgGrowth.toFixed(1)}%`,
            label: "avg growth",
            color: summary.avgGrowth >= 0 ? colors.success : colors.error,
          },
        ].map((s) => (
          <View
            key={s.label}
            style={[styles.summaryCard, { backgroundColor: theme.surface }]}
          >
            <Feather name={s.icon} size={14} color={s.color} />
            <ThemedText style={[styles.summaryValue, { color: theme.text }]}>
              {s.value}
            </ThemedText>
            <ThemedText
              style={[styles.summaryLabel, { color: theme.textSecondary }]}
            >
              {s.label}
            </ThemedText>
          </View>
        ))}
      </View>

      <ThemedText style={[styles.sectionLabel, { color: theme.textSecondary }]}>
        REGION
      </ThemedText>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={{ marginBottom: Spacing.sm }}
      >
        <View style={{ flexDirection: "row", paddingRight: Spacing.lg }}>
          {regions.map((r) => {
            const sel = region === r;
            const rc =
              r === "All"
                ? colors.primary
                : (RegionColors[r] ?? colors.primary);
            return (
              <Pressable
                key={r}
                onPress={() => setRegion(r)}
                style={({ pressed }) => [
                  {
                    paddingHorizontal: 12,
                    paddingVertical: 6,
                    borderRadius: BorderRadius.full,
                    borderWidth: 1,
                    marginRight: Spacing.xs,
                    backgroundColor: sel ? rc : theme.surface,
                    borderColor: sel ? rc : theme.border,
                    opacity: pressed ? 0.8 : 1,
                  },
                ]}
              >
                <ThemedText
                  style={{
                    fontSize: 12,
                    fontWeight: "600",
                    color: sel ? "#fff" : theme.textSecondary,
                  }}
                >
                  {r}
                </ThemedText>
              </Pressable>
            );
          })}
        </View>
      </ScrollView>

      <ThemedText style={[styles.sectionLabel, { color: theme.textSecondary }]}>
        SORT BY
      </ThemedText>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={{ marginBottom: Spacing.sm }}
      >
        <View style={{ flexDirection: "row", paddingRight: Spacing.lg }}>
          {SORT_OPTIONS.map((opt) => {
            const sel = sortKey === opt.key;
            return (
              <Pressable
                key={opt.key}
                onPress={() => toggleSort(opt.key)}
                style={({ pressed }) => [
                  {
                    flexDirection: "row",
                    alignItems: "center",
                    paddingHorizontal: 10,
                    paddingVertical: 6,
                    borderRadius: BorderRadius.full,
                    borderWidth: 1,
                    marginRight: Spacing.xs,
                    backgroundColor: sel ? colors.primary : theme.surface,
                    borderColor: sel ? colors.primary : theme.border,
                    gap: 4,
                    opacity: pressed ? 0.8 : 1,
                  },
                ]}
              >
                <Feather
                  name={opt.icon}
                  size={11}
                  color={sel ? "#fff" : theme.textSecondary}
                />
                <ThemedText
                  style={{
                    fontSize: 12,
                    fontWeight: "600",
                    color: sel ? "#fff" : theme.textSecondary,
                  }}
                >
                  {opt.label}
                </ThemedText>
              </Pressable>
            );
          })}
          <Pressable
            onPress={() => setSortDesc((d) => !d)}
            style={[
              {
                paddingHorizontal: 10,
                paddingVertical: 6,
                borderRadius: BorderRadius.full,
                borderWidth: 1,
                backgroundColor: theme.backgroundSecondary,
                borderColor: theme.border,
                alignItems: "center",
                justifyContent: "center",
              },
            ]}
          >
            <Feather
              name={sortDesc ? "arrow-down" : "arrow-up"}
              size={13}
              color={theme.textSecondary}
            />
          </Pressable>
        </View>
      </ScrollView>

      <View style={styles.listHeader}>
        <ThemedText
          style={[styles.listHeaderText, { color: theme.textSecondary }]}
        >
          {filtered.length} result{filtered.length !== 1 ? "s" : ""}
        </ThemedText>
        <Pressable
          onPress={() => navigation.navigate("Compare")}
          style={({ pressed }) => [
            styles.compareBtn,
            {
              backgroundColor: colors.primaryLight,
              opacity: pressed ? 0.8 : 1,
            },
          ]}
        >
          <Feather name="columns" size={13} color={colors.primary} />
          <ThemedText
            style={[styles.compareBtnText, { color: colors.primary }]}
          >
            Compare
          </ThemedText>
        </Pressable>
      </View>
    </View>
  );

  return (
    <View style={[styles.root, { backgroundColor: theme.backgroundRoot }]}>
      <View
        style={[
          styles.searchBar,
          {
            top: headerHeight + 8,
            backgroundColor: theme.surface,
            borderColor: searchFocused ? colors.primary : theme.border,
          },
        ]}
      >
        <Feather
          name="search"
          size={16}
          color={searchFocused ? colors.primary : theme.textSecondary}
        />
        <TextInput
          value={search}
          onChangeText={setSearch}
          onFocus={() => setSearchFocused(true)}
          onBlur={() => setSearchFocused(false)}
          placeholder="Search countries or regions"
          placeholderTextColor={theme.textSecondary}
          style={[styles.searchInput, { color: theme.text }]}
          testID="input-search"
          returnKeyType="search"
          clearButtonMode="while-editing"
          underlineColorAndroid="transparent"
        />
        {search.length > 0 ? (
          <Pressable onPress={() => setSearch("")} hitSlop={8}>
            <Feather name="x-circle" size={16} color={theme.textSecondary} />
          </Pressable>
        ) : null}
      </View>

      <FlatList
        data={filtered}
        keyExtractor={(c) => c.id}
        renderItem={renderItem}
        ListHeaderComponent={ListHeader}
        contentContainerStyle={{
          paddingTop: headerHeight + 64,
          paddingBottom: tabBarHeight + Spacing.lg,
          paddingHorizontal: Spacing.lg,
        }}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        initialNumToRender={15}
        maxToRenderPerBatch={10}
        windowSize={10}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Feather name="search" size={32} color={theme.textSecondary} />
            <ThemedText style={[{ fontSize: 16, color: theme.textSecondary }]}>
              No countries found
            </ThemedText>
          </View>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  searchBar: {
    position: "absolute",
    left: Spacing.lg,
    right: Spacing.lg,
    zIndex: 10,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: Spacing.md,
    paddingVertical: 10,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    gap: Spacing.sm,
  },
  searchInput: {
    flex: 1,
    fontSize: 15,
    backgroundColor: "transparent",
    outlineStyle: "none",
  } as any,
  summaryRow: {
    flexDirection: "row",
    gap: Spacing.sm,
    marginVertical: Spacing.md,
  },
  summaryCard: {
    flex: 1,
    padding: Spacing.md,
    borderRadius: BorderRadius.lg,
    alignItems: "center",
    gap: 3,
  },
  summaryValue: { fontSize: 13, fontWeight: "700" },
  summaryLabel: { fontSize: 10, textAlign: "center" },
  sectionLabel: {
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 0.8,
    marginBottom: Spacing.sm,
  },
  listHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: Spacing.sm,
    marginBottom: Spacing.xs,
  },
  listHeaderText: { fontSize: 13 },
  compareBtn: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: Spacing.md,
    paddingVertical: 6,
    borderRadius: BorderRadius.full,
    gap: 5,
  },
  compareBtnText: { fontSize: 13, fontWeight: "600" },
  empty: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 60,
    gap: Spacing.md,
  },
});
