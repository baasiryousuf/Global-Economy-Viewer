import React, { useEffect } from "react";
import { StyleSheet, View, Pressable, Platform } from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  WithSpringConfig,
} from "react-native-reanimated";
import { BlurView } from "expo-blur";
import { Feather } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ThemedText } from "@/components/ThemedText";
import { useTheme } from "@/hooks/useTheme";
import { Spacing, BorderRadius, Shadows, Colors } from "@/constants/theme";
import { Country } from "@/data/countries";

interface CountryBottomSheetProps {
  country: Country | null;
  onClose: () => void;
  onViewDetails: (country: Country) => void;
  isVisible: boolean;
}

const springConfig: WithSpringConfig = {
  damping: 20,
  mass: 0.8,
  stiffness: 200,
  overshootClamping: false,
};

// Defined outside component to avoid re-creating the type on every render
interface StatItemProps {
  label: string;
  value: string;
  color: string;
  icon: keyof typeof Feather.glyphMap;
}

function StatItem({ label, value, color, icon }: StatItemProps) {
  const { theme } = useTheme();
  return (
    <View style={styles.statItem}>
      <View
        style={[styles.statIconContainer, { backgroundColor: color + "20" }]}
      >
        <Feather name={icon} size={14} color={color} />
      </View>
      <View style={styles.statContent}>
        <ThemedText style={[styles.statLabel, { color: theme.textSecondary }]}>
          {label}
        </ThemedText>
        <ThemedText style={styles.statValue}>{value}</ThemedText>
      </View>
    </View>
  );
}

export function CountryBottomSheet({
  country,
  onClose,
  onViewDetails,
  isVisible,
}: CountryBottomSheetProps) {
  const { theme, isDark } = useTheme();
  const insets = useSafeAreaInsets();

  // Mirror the React prop into a shared value so the worklet runs on the UI thread
  const visibleSV = useSharedValue(isVisible ? 1 : 0);
  useEffect(() => {
    visibleSV.value = isVisible ? 1 : 0;
  }, [isVisible, visibleSV]);

  const animatedStyle = useAnimatedStyle(() => {
    return {
      transform: [
        {
          translateY: withSpring(visibleSV.value === 1 ? 0 : 400, springConfig),
        },
      ],
      opacity: withSpring(visibleSV.value === 1 ? 1 : 0, springConfig),
    };
  });

  if (!country) return null;

  const colors = isDark ? Colors.dark : Colors.light;

  const sheetContent = (
    <View
      style={[
        styles.sheetInner,
        { paddingBottom: Math.max(insets.bottom, 24) + 48 },
      ]}
    >
      <View style={styles.handle} />

      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <View
            style={[
              styles.flagContainer,
              { backgroundColor: theme.backgroundSecondary },
            ]}
          >
            <ThemedText style={styles.flagText}>{country.flag}</ThemedText>
          </View>
          <View style={styles.headerInfo}>
            <ThemedText style={styles.countryName}>{country.name}</ThemedText>
            <ThemedText style={[styles.region, { color: theme.textSecondary }]}>
              {country.region}
            </ThemedText>
          </View>
        </View>
        <Pressable
          onPress={onClose}
          style={({ pressed }) => [
            styles.closeButton,
            {
              backgroundColor: theme.backgroundSecondary,
              opacity: pressed ? 0.7 : 1,
            },
          ]}
        >
          <Feather name="x" size={18} color={theme.text} />
        </Pressable>
      </View>

      <View style={styles.statsGrid}>
        <StatItem
          label="GDP"
          value={country.gdpFormatted}
          color={colors.primary}
          icon="trending-up"
        />
        <StatItem
          label="Per Capita"
          value={country.perCapitaFormatted}
          color={colors.secondary}
          icon="user"
        />
        <StatItem
          label="Inflation"
          value={`${country.inflation}%`}
          color={country.inflation > 10 ? colors.error : colors.warning}
          icon="percent"
        />
        <StatItem
          label="Unemployment"
          value={`${country.unemployment}%`}
          color={country.unemployment > 10 ? colors.error : colors.primary}
          icon="users"
        />
        <StatItem
          label="Fiscal Balance"
          value={`${country.fiscalDeficit > 0 ? "+" : ""}${country.fiscalDeficit}%`}
          color={country.fiscalDeficit >= 0 ? colors.success : colors.error}
          icon={
            country.fiscalDeficit >= 0 ? "arrow-up-right" : "arrow-down-right"
          }
        />
        <StatItem
          label="GDP Growth"
          value={`${country.gdpGrowth > 0 ? "+" : ""}${country.gdpGrowth}%`}
          color={country.gdpGrowth >= 0 ? colors.success : colors.error}
          icon="activity"
        />
      </View>

      <Pressable
        onPress={() => onViewDetails(country)}
        style={({ pressed }) => [
          styles.detailsButton,
          { backgroundColor: theme.primary, opacity: pressed ? 0.8 : 1 },
        ]}
        testID="button-view-details"
      >
        <ThemedText style={styles.detailsButtonText}>
          View Full Details
        </ThemedText>
        <Feather name="arrow-right" size={18} color="#FFFFFF" />
      </Pressable>
    </View>
  );

  return (
    // pointerEvents="none" when hidden so the invisible sheet never blocks globe touches
    <Animated.View
      style={[
        styles.container,
        { bottom: 0, pointerEvents: isVisible ? "auto" : "none" },
        animatedStyle,
      ]}
    >
      {Platform.OS === "ios" ? (
        <BlurView
          intensity={80}
          tint={isDark ? "dark" : "light"}
          style={[
            styles.blurContainer,
            {
              backgroundColor: isDark
                ? "rgba(26, 31, 41, 0.85)"
                : "rgba(255, 255, 255, 0.85)",
            },
          ]}
        >
          {sheetContent}
        </BlurView>
      ) : (
        <View
          style={[
            styles.androidContainer,
            { backgroundColor: theme.surface },
            Shadows.bottomSheet,
          ]}
        >
          {sheetContent}
        </View>
      )}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: "absolute",
    left: 0,
    right: 0,
    zIndex: 100,
  },
  blurContainer: {
    borderTopLeftRadius: BorderRadius["2xl"],
    borderTopRightRadius: BorderRadius["2xl"],
    overflow: "hidden",
  },
  androidContainer: {
    borderTopLeftRadius: BorderRadius["2xl"],
    borderTopRightRadius: BorderRadius["2xl"],
  },
  sheetInner: {
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.md,
  },
  handle: {
    width: 36,
    height: 4,
    backgroundColor: "rgba(128, 128, 128, 0.4)",
    borderRadius: 2,
    alignSelf: "center",
    marginBottom: Spacing.lg,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: Spacing.lg,
  },
  headerLeft: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
  },
  flagContainer: {
    width: 48,
    height: 48,
    borderRadius: BorderRadius.md,
    alignItems: "center",
    justifyContent: "center",
    marginRight: Spacing.md,
  },
  flagText: {
    fontSize: 24,
  },
  headerInfo: {
    flex: 1,
  },
  countryName: {
    fontSize: 20,
    fontWeight: "700",
    marginBottom: 2,
  },
  region: {
    fontSize: 14,
  },
  closeButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  statsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    marginHorizontal: -Spacing.xs,
    marginBottom: Spacing.lg,
  },
  statItem: {
    width: "50%",
    paddingHorizontal: Spacing.xs,
    marginBottom: Spacing.sm,
    flexDirection: "row",
    alignItems: "center",
  },
  statIconContainer: {
    width: 32,
    height: 32,
    borderRadius: BorderRadius.sm,
    alignItems: "center",
    justifyContent: "center",
    marginRight: Spacing.sm,
  },
  statContent: {
    flex: 1,
  },
  statLabel: {
    fontSize: 11,
    marginBottom: 1,
  },
  statValue: {
    fontSize: 14,
    fontWeight: "600",
  },
  detailsButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    height: 52,
    borderRadius: BorderRadius.lg,
    gap: Spacing.sm,
  },
  detailsButtonText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "600",
  },
});
