import React, { useState, useCallback, useRef, useEffect } from "react";
import { StyleSheet, View, Pressable, Platform } from "react-native";
import { useNavigation, CompositeNavigationProp } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { BottomTabNavigationProp } from "@react-navigation/bottom-tabs";
import { useBottomTabBarHeight } from "@react-navigation/bottom-tabs";
import { useHeaderHeight } from "@react-navigation/elements";
import { Feather } from "@expo/vector-icons";
import { BlurView } from "expo-blur";
import * as Haptics from "expo-haptics";

import { GlobeWebView, GlobeWebViewHandle } from "@/components/GlobeWebView";
import { CountryBottomSheet } from "@/components/CountryBottomSheet";
import { ThemedText } from "@/components/ThemedText";
import { useTheme } from "@/hooks/useTheme";
import { Spacing, BorderRadius } from "@/constants/theme";
import { Country } from "@/data/countries";
import { RootStackParamList } from "@/navigation/RootStackNavigator";
import { MainTabParamList } from "@/navigation/MainTabNavigator";

type GlobeScreenNavigationProp = CompositeNavigationProp<
  BottomTabNavigationProp<MainTabParamList, "HomeTab">,
  NativeStackNavigationProp<RootStackParamList>
>;

// Defined outside GlobeScreen so React never sees a "new" component type on re-render
interface ZoomButtonProps {
  icon: keyof typeof Feather.glyphMap;
  onPress: () => void;
  testID: string;
  isDark: boolean;
  borderColor: string;
  textColor: string;
}

function ZoomButton({ icon, onPress, testID, isDark, borderColor, textColor }: ZoomButtonProps) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.zoomButton,
        {
          backgroundColor: isDark ? "rgba(26,31,41,0.85)" : "rgba(255,255,255,0.9)",
          borderColor,
          opacity: pressed ? 0.7 : 1,
          transform: [{ scale: pressed ? 0.92 : 1 }],
        },
      ]}
      testID={testID}
    >
      <Feather name={icon} size={20} color={textColor} />
    </Pressable>
  );
}

export default function GlobeScreen() {
  const { theme, isDark } = useTheme();
  const navigation = useNavigation<GlobeScreenNavigationProp>();
  const headerHeight = useHeaderHeight();
  const tabBarHeight = useBottomTabBarHeight();
  const globeRef = useRef<GlobeWebViewHandle>(null);
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [selectedCountry, setSelectedCountry] = useState<Country | null>(null);
  const [showSheet, setShowSheet] = useState(false);

  // Clean up the deferred-clear timer if the component unmounts mid-animation
  useEffect(() => {
    return () => {
      if (closeTimerRef.current !== null) {
        clearTimeout(closeTimerRef.current);
      }
    };
  }, []);

  const handleCountrySelect = useCallback((country: Country | null) => {
    setSelectedCountry(country);
    setShowSheet(!!country);
    if (country && Platform.OS !== "web") {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    }
  }, []);

  const handleClose = useCallback(() => {
    setShowSheet(false);
    if (closeTimerRef.current !== null) clearTimeout(closeTimerRef.current);
    closeTimerRef.current = setTimeout(() => {
      setSelectedCountry(null);
      closeTimerRef.current = null;
    }, 300);
  }, []);

  const handleViewDetails = useCallback(
    (country: Country) => {
      setShowSheet(false);
      navigation.navigate("CountryDetail", { countryId: country.id });
    },
    [navigation]
  );

  const handleZoom = useCallback((action: "in" | "out" | "reset") => {
    if (Platform.OS !== "web") {
      Haptics.selectionAsync().catch(() => {});
    }
    if (action === "in") globeRef.current?.zoomIn();
    else if (action === "out") globeRef.current?.zoomOut();
    else globeRef.current?.resetZoom();
  }, []);

  return (
    <View style={[styles.container, { backgroundColor: theme.backgroundRoot }]}>
      <GlobeWebView
        ref={globeRef}
        onCountrySelect={handleCountrySelect}
        selectedCountryId={selectedCountry?.code}
        paused={showSheet}
      />

      <View
        style={[styles.hintContainer, { top: headerHeight + Spacing.md }]}
        pointerEvents="none"
      >
        <View style={styles.hintWrap}>
          {Platform.OS === "ios" ? (
            <BlurView intensity={60} tint={isDark ? "dark" : "light"} style={styles.hintBlur}>
              <ThemedText style={[styles.hintText, { color: theme.textSecondary }]}>
                Drag to spin · Pinch to zoom · Tap a marker
              </ThemedText>
            </BlurView>
          ) : (
            <View
              style={[
                styles.hintBlur,
                { backgroundColor: isDark ? "rgba(26,31,41,0.8)" : "rgba(255,255,255,0.85)" },
              ]}
            >
              <ThemedText style={[styles.hintText, { color: theme.textSecondary }]}>
                Drag to spin · Pinch to zoom · Tap a marker
              </ThemedText>
            </View>
          )}
        </View>
      </View>

      <View
        style={[
          styles.zoomControls,
          { bottom: tabBarHeight + Spacing.lg, right: Spacing.lg },
        ]}
      >
        <ZoomButton
          icon="plus"
          onPress={() => handleZoom("in")}
          testID="button-zoom-in"
          isDark={isDark}
          borderColor={theme.border}
          textColor={theme.text}
        />
        <View style={[styles.zoomDivider, { backgroundColor: theme.border }]} />
        <ZoomButton
          icon="minus"
          onPress={() => handleZoom("out")}
          testID="button-zoom-out"
          isDark={isDark}
          borderColor={theme.border}
          textColor={theme.text}
        />
        <View style={[styles.zoomDivider, { backgroundColor: theme.border }]} />
        <ZoomButton
          icon="maximize-2"
          onPress={() => handleZoom("reset")}
          testID="button-zoom-reset"
          isDark={isDark}
          borderColor={theme.border}
          textColor={theme.text}
        />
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
    left: 0,
    right: 0,
    alignItems: "center",
  },
  hintWrap: {
    borderRadius: BorderRadius.full,
    overflow: "hidden",
  },
  hintBlur: {
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
  },
  hintText: {
    fontSize: 12,
    fontWeight: "500",
  },
  zoomControls: {
    position: "absolute",
    borderRadius: BorderRadius.lg,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "rgba(128,128,128,0.18)",
  },
  zoomButton: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
  },
  zoomDivider: {
    height: 1,
    width: "100%",
    opacity: 0.3,
  },
});
