import React, { useState, useMemo, useCallback } from "react";
import { StyleSheet, View, FlatList } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useHeaderHeight } from "@react-navigation/elements";
import { useBottomTabBarHeight } from "@react-navigation/bottom-tabs";
import { useNavigation, CompositeNavigationProp } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { BottomTabNavigationProp } from "@react-navigation/bottom-tabs";

import { SearchBar } from "@/components/SearchBar";
import { FilterChips } from "@/components/FilterChips";
import { CountryCard } from "@/components/CountryCard";
import { EmptyState } from "@/components/EmptyState";
import { useTheme } from "@/hooks/useTheme";
import { Spacing } from "@/constants/theme";
import { countries, regions, Country } from "@/data/countries";
import { RootStackParamList } from "@/navigation/RootStackNavigator";
import { MainTabParamList } from "@/navigation/MainTabNavigator";

type DataExplorerNavigationProp = CompositeNavigationProp<
  BottomTabNavigationProp<MainTabParamList, "CountriesTab">,
  NativeStackNavigationProp<RootStackParamList>
>;

type SortOption = "gdp" | "perCapita" | "name";

export default function DataExplorerScreen() {
  const { theme } = useTheme();
  const navigation = useNavigation<DataExplorerNavigationProp>();
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const tabBarHeight = useBottomTabBarHeight();

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedRegion, setSelectedRegion] = useState("All");
  const [sortBy, setSortBy] = useState<SortOption>("gdp");

  const filteredCountries = useMemo(() => {
    let filtered = [...countries];

    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(
        (c) =>
          c.name.toLowerCase().includes(query) ||
          c.code.toLowerCase().includes(query) ||
          c.region.toLowerCase().includes(query)
      );
    }

    if (selectedRegion !== "All") {
      filtered = filtered.filter((c) => c.region === selectedRegion);
    }

    filtered.sort((a, b) => {
      switch (sortBy) {
        case "gdp":
          return b.gdp - a.gdp;
        case "perCapita":
          return b.perCapita - a.perCapita;
        case "name":
          return a.name.localeCompare(b.name);
        default:
          return 0;
      }
    });

    return filtered;
  }, [searchQuery, selectedRegion, sortBy]);

  const handleCountryPress = useCallback(
    (country: Country) => {
      navigation.navigate("CountryDetail", { countryId: country.id });
    },
    [navigation]
  );

  const renderCountry = useCallback(
    ({ item, index }: { item: Country; index: number }) => (
      <CountryCard
        country={item}
        onPress={handleCountryPress}
        rank={sortBy !== "name" ? index + 1 : undefined}
      />
    ),
    [handleCountryPress, sortBy]
  );

  const ListHeader = useMemo(
    () => (
      <View style={styles.listHeader}>
        <View style={styles.sortContainer}>
          <FilterChips
            options={["GDP", "Per Capita", "Name"]}
            selected={
              sortBy === "gdp"
                ? "GDP"
                : sortBy === "perCapita"
                ? "Per Capita"
                : "Name"
            }
            onSelect={(option) => {
              if (option === "GDP") setSortBy("gdp");
              else if (option === "Per Capita") setSortBy("perCapita");
              else setSortBy("name");
            }}
          />
        </View>
      </View>
    ),
    [sortBy]
  );

  const EmptyComponent = useMemo(
    () => (
      <EmptyState
        icon="search"
        title="No countries found"
        message="Try adjusting your search or filter criteria"
      />
    ),
    []
  );

  return (
    <View style={[styles.container, { backgroundColor: theme.backgroundRoot }]}>
      <View
        style={[
          styles.searchContainer,
          {
            paddingTop: headerHeight + Spacing.md,
            backgroundColor: theme.backgroundRoot,
          },
        ]}
      >
        <View style={styles.searchBarWrapper}>
          <SearchBar
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder="Search countries..."
          />
        </View>
        <FilterChips
          options={regions}
          selected={selectedRegion}
          onSelect={setSelectedRegion}
        />
      </View>

      <FlatList
        data={filteredCountries}
        keyExtractor={(item) => item.id}
        renderItem={renderCountry}
        contentContainerStyle={[
          styles.listContent,
          { paddingBottom: tabBarHeight + Spacing.xl },
        ]}
        ListHeaderComponent={ListHeader}
        ListEmptyComponent={EmptyComponent}
        showsVerticalScrollIndicator={false}
        scrollIndicatorInsets={{ bottom: insets.bottom }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  searchContainer: {
    paddingBottom: Spacing.md,
    gap: Spacing.md,
  },
  searchBarWrapper: {
    paddingHorizontal: Spacing.lg,
  },
  listContent: {
    paddingHorizontal: Spacing.lg,
    flexGrow: 1,
  },
  listHeader: {
    paddingBottom: Spacing.md,
  },
  sortContainer: {
    marginLeft: -Spacing.lg,
  },
});
