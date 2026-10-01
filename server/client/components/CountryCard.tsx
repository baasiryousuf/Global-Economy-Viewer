import React from "react";
import { StyleSheet, View, Pressable } from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from "react-native-reanimated";
import { Feather } from "@expo/vector-icons";

import { ThemedText } from "@/components/ThemedText";
import { MiniSparkline } from "@/components/MiniSparkline";
import { useTheme } from "@/hooks/useTheme";
import { Spacing, BorderRadius, Colors, RegionColors } from "@/constants/theme";
import { Country } from "@/data/countries";

interface CountryCardProps {
  country: Country;
  onPress: (country: Country) => void;
  rank?: number;
  isFavorite?: boolean;
  sortKey?: string;
}

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export function CountryCard({
  country,
  onPress,
  rank,
  isFavorite,
  sortKey,
}: CountryCardProps) {
  const { theme, isDark } = useTheme();
  const colors = isDark ? Colors.dark : Colors.light;
  const scale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const handlePressIn = () => {
    scale.value = withSpring(0.975, { damping: 15, stiffness: 200 });
  };

  const handlePressOut = () => {
    scale.value = withSpring(1, { damping: 15, stiffness: 200 });
  };

  const regionColor = RegionColors[country.region] ?? colors.primary;
  const sparkData = country.gdpHistory.slice(-8).map((h) => h.value);
  const growthColor = country.gdpGrowth >= 0 ? colors.success : colors.error;

  const getSecondaryLabel = () => {
    if (sortKey === "inflation")
      return `${country.inflation.toFixed(1)}% inflation`;
    if (sortKey === "unemployment")
      return `${country.unemployment.toFixed(1)}% unemp.`;
    if (sortKey === "gdpGrowth")
      return `${country.gdpGrowth > 0 ? "+" : ""}${country.gdpGrowth.toFixed(1)}% growth`;
    if (sortKey === "hdi") return `HDI ${country.hdi.toFixed(3)}`;
    return country.perCapitaFormatted;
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
      {rank !== undefined ? (
        <View
          style={[
            styles.rankBadge,
            {
              backgroundColor:
                rank <= 3 ? regionColor + "25" : theme.backgroundSecondary,
            },
          ]}
        >
          <ThemedText
            style={[
              styles.rankText,
              { color: rank <= 3 ? regionColor : theme.textSecondary },
            ]}
          >
            {rank}
          </ThemedText>
        </View>
      ) : null}

      <View
        style={[styles.flagContainer, { backgroundColor: regionColor + "15" }]}
      >
        <ThemedText style={styles.flagText}>{country.flag}</ThemedText>
      </View>

      <View style={styles.info}>
        <View style={styles.nameRow}>
          <ThemedText style={styles.countryName} numberOfLines={1}>
            {country.name}
          </ThemedText>
          {isFavorite ? (
            <Feather
              name="star"
              size={12}
              color={colors.warning}
              style={styles.starIcon}
            />
          ) : null}
        </View>
        <View style={styles.subRow}>
          <View style={[styles.regionDot, { backgroundColor: regionColor }]} />
          <ThemedText
            style={[styles.region, { color: theme.textSecondary }]}
            numberOfLines={1}
          >
            {country.region}
          </ThemedText>
          <View
            style={[
              styles.incomePill,
              { backgroundColor: theme.backgroundSecondary },
            ]}
          >
            <ThemedText
              style={[styles.incomePillText, { color: theme.textTertiary }]}
            >
              {country.incomeGroup === "Lower-Middle"
                ? "L-Mid"
                : country.incomeGroup === "Upper-Middle"
                  ? "U-Mid"
                  : country.incomeGroup}
            </ThemedText>
          </View>
        </View>
      </View>

      <View style={styles.rightSection}>
        <MiniSparkline
          data={sparkData}
          color={growthColor}
          width={52}
          height={26}
        />
        <View style={styles.statsCol}>
          <ThemedText style={[styles.gdpValue, { color: theme.text }]}>
            {country.gdpFormatted}
          </ThemedText>
          <ThemedText
            style={[styles.perCapita, { color: theme.textSecondary }]}
          >
            {getSecondaryLabel()}
          </ThemedText>
        </View>
        <Feather name="chevron-right" size={16} color={theme.textTertiary} />
      </View>
    </AnimatedPressable>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    padding: Spacing.md,
    borderRadius: BorderRadius.lg,
    marginBottom: Spacing.xs,
    gap: Spacing.sm,
  },
  rankBadge: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  rankText: {
    fontSize: 11,
    fontWeight: "700",
  },
  flagContainer: {
    width: 40,
    height: 40,
    borderRadius: BorderRadius.sm,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  flagText: {
    fontSize: 20,
  },
  info: {
    flex: 1,
    minWidth: 0,
  },
  nameRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  countryName: {
    fontSize: 15,
    fontWeight: "600",
    flexShrink: 1,
  },
  starIcon: {
    flexShrink: 0,
  },
  subRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 2,
    gap: 4,
  },
  regionDot: {
    width: 5,
    height: 5,
    borderRadius: 3,
  },
  region: {
    fontSize: 12,
    flex: 1,
  },
  incomePill: {
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 4,
  },
  incomePillText: {
    fontSize: 9,
    fontWeight: "600",
  },
  rightSection: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
    flexShrink: 0,
  },
  statsCol: {
    alignItems: "flex-end",
  },
  gdpValue: {
    fontSize: 14,
    fontWeight: "700",
  },
  perCapita: {
    fontSize: 11,
    marginTop: 1,
  },
});
