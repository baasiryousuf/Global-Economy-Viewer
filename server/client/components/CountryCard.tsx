import React from "react";
import { StyleSheet, View, Pressable } from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  WithSpringConfig,
} from "react-native-reanimated";
import { Feather } from "@expo/vector-icons";

import { ThemedText } from "@/components/ThemedText";
import { useTheme } from "@/hooks/useTheme";
import { Spacing, BorderRadius, Colors } from "@/constants/theme";
import { Country } from "@/data/countries";

interface CountryCardProps {
  country: Country;
  onPress: (country: Country) => void;
  rank?: number;
}

const springConfig: WithSpringConfig = {
  damping: 15,
  mass: 0.3,
  stiffness: 150,
  overshootClamping: true,
};

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export function CountryCard({ country, onPress, rank }: CountryCardProps) {
  const { theme, isDark } = useTheme();
  const colors = isDark ? Colors.dark : Colors.light;
  const scale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const handlePressIn = () => {
    scale.value = withSpring(0.98, springConfig);
  };

  const handlePressOut = () => {
    scale.value = withSpring(1, springConfig);
  };

  return (
    <AnimatedPressable
      onPress={() => onPress(country)}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      style={[
        styles.container,
        { backgroundColor: theme.surface },
        animatedStyle,
      ]}
      testID={`card-country-${country.id}`}
    >
      <View style={styles.leftSection}>
        {rank !== undefined ? (
          <View style={[styles.rankBadge, { backgroundColor: theme.backgroundSecondary }]}>
            <ThemedText style={[styles.rankText, { color: theme.textSecondary }]}>
              {rank}
            </ThemedText>
          </View>
        ) : null}
        <View style={[styles.flagContainer, { backgroundColor: theme.backgroundSecondary }]}>
          <ThemedText style={styles.flagText}>{country.flag}</ThemedText>
        </View>
        <View style={styles.info}>
          <ThemedText style={styles.countryName} numberOfLines={1}>
            {country.name}
          </ThemedText>
          <ThemedText style={[styles.region, { color: theme.textSecondary }]}>
            {country.region}
          </ThemedText>
        </View>
      </View>
      
      <View style={styles.rightSection}>
        <View style={styles.statsColumn}>
          <View style={styles.statRow}>
            <View style={[styles.statDot, { backgroundColor: colors.primary }]} />
            <ThemedText style={styles.statValue}>{country.gdpFormatted}</ThemedText>
          </View>
          <View style={styles.statRow}>
            <View style={[styles.statDot, { backgroundColor: colors.secondary }]} />
            <ThemedText style={[styles.statValueSmall, { color: theme.textSecondary }]}>
              {country.perCapitaFormatted}
            </ThemedText>
          </View>
        </View>
        <Feather name="chevron-right" size={20} color={theme.textSecondary} />
      </View>
    </AnimatedPressable>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: Spacing.lg,
    borderRadius: BorderRadius.lg,
    marginBottom: Spacing.sm,
  },
  leftSection: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
  },
  rankBadge: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    marginRight: Spacing.sm,
  },
  rankText: {
    fontSize: 12,
    fontWeight: "600",
  },
  flagContainer: {
    width: 44,
    height: 44,
    borderRadius: BorderRadius.sm,
    alignItems: "center",
    justifyContent: "center",
    marginRight: Spacing.md,
  },
  flagText: {
    fontSize: 22,
  },
  info: {
    flex: 1,
  },
  countryName: {
    fontSize: 16,
    fontWeight: "600",
    marginBottom: 2,
  },
  region: {
    fontSize: 13,
  },
  rightSection: {
    flexDirection: "row",
    alignItems: "center",
  },
  statsColumn: {
    alignItems: "flex-end",
    marginRight: Spacing.sm,
  },
  statRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  statDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginRight: Spacing.xs,
  },
  statValue: {
    fontSize: 15,
    fontWeight: "600",
  },
  statValueSmall: {
    fontSize: 13,
  },
});
