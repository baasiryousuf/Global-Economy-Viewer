import React, { useState, useCallback } from "react";
import { StyleSheet, View } from "react-native";
import { useNavigation, CompositeNavigationProp } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { BottomTabNavigationProp } from "@react-navigation/bottom-tabs";

import { GlobeWebView } from "@/components/GlobeWebView";
import { CountryBottomSheet } from "@/components/CountryBottomSheet";
import { ThemedText } from "@/components/ThemedText";
import { useTheme } from "@/hooks/useTheme";
import { Spacing } from "@/constants/theme";
import { Country } from "@/data/countries";
import { RootStackParamList } from "@/navigation/RootStackNavigator";
import { MainTabParamList } from "@/navigation/MainTabNavigator";

type GlobeScreenNavigationProp = CompositeNavigationProp<
  BottomTabNavigationProp<MainTabParamList, "GlobeTab">,
  NativeStackNavigationProp<RootStackParamList>
>;

export default function GlobeScreen() {
  const { theme } = useTheme();
  const navigation = useNavigation<GlobeScreenNavigationProp>();
  const [selectedCountry, setSelectedCountry] = useState<Country | null>(null);
  const [showSheet, setShowSheet] = useState(false);

  const handleCountrySelect = useCallback((country: Country | null) => {
    setSelectedCountry(country);
    setShowSheet(!!country);
  }, []);

  const handleClose = useCallback(() => {
    setShowSheet(false);
    setTimeout(() => setSelectedCountry(null), 300);
  }, []);

  const handleViewDetails = useCallback((country: Country) => {
    setShowSheet(false);
    navigation.navigate("CountryDetail", { countryId: country.id });
  }, [navigation]);

  return (
    <View style={[styles.container, { backgroundColor: theme.backgroundRoot }]}>
      <GlobeWebView
        onCountrySelect={handleCountrySelect}
        selectedCountryId={selectedCountry?.code}
      />
      
      <View style={styles.hintContainer} pointerEvents="none">
        <View style={[styles.hint, { backgroundColor: theme.surface + "CC" }]}>
          <ThemedText style={[styles.hintText, { color: theme.textSecondary }]}>
            Spin the globe and tap a marker to explore
          </ThemedText>
        </View>
      </View>

      <CountryBottomSheet
        country={selectedCountry}
        onClose={handleClose}
        onViewDetails={handleViewDetails}
        isVisible={showSheet}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  hintContainer: {
    position: "absolute",
    top: 100,
    left: 0,
    right: 0,
    alignItems: "center",
  },
  hint: {
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
    borderRadius: 20,
  },
  hintText: {
    fontSize: 13,
  },
});
