import React, { useState, useCallback, useEffect } from "react";
import {
  View,
  ScrollView,
  Pressable,
  StyleSheet,
  Switch,
  FlatList,
  Alert,
} from "react-native";
import * as Linking from "expo-linking";
import Animated, { FadeInDown } from "react-native-reanimated";
import { useHeaderHeight } from "@react-navigation/elements";
import { useBottomTabBarHeight } from "@react-navigation/bottom-tabs";
import { useNavigation, useFocusEffect } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { Feather } from "@expo/vector-icons";

import { ThemedText } from "@/components/ThemedText";
import { useTheme } from "@/hooks/useTheme";
import { Spacing, BorderRadius, Colors } from "@/constants/theme";
import { countries, glossary, dataSources } from "@/data/countries";
import {
  getFavorites,
  getRecentlyViewed,
  clearRecentlyViewed,
  clearAllData,
} from "@/lib/favorites";
import { RootStackParamList } from "@/navigation/RootStackNavigator";

type NavProp = NativeStackNavigationProp<RootStackParamList>;

function CountryRow({
  id,
  onPress,
  onRemove,
  theme,
  colors,
}: {
  id: string;
  onPress: () => void;
  onRemove?: () => void;
  theme: typeof Colors.dark;
  colors: typeof Colors.dark;
}) {
  const country = countries.find((c) => c.id === id);
  if (!country) return null;

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        rowStyles.row,
        { borderBottomColor: theme.border, opacity: pressed ? 0.7 : 1 },
      ]}
    >
      <ThemedText style={rowStyles.flag}>{country.flag}</ThemedText>
      <View style={rowStyles.info}>
        <ThemedText style={[rowStyles.name, { color: theme.text }]}>
          {country.name}
        </ThemedText>
        <ThemedText style={[rowStyles.sub, { color: theme.textSecondary }]}>
          {country.region} · {country.gdpFormatted}
        </ThemedText>
      </View>
      <View style={rowStyles.right}>
        <ThemedText
          style={[
            rowStyles.growth,
            {
              color: country.gdpGrowth >= 0 ? colors.success : colors.error,
            },
          ]}
        >
          {country.gdpGrowth > 0 ? "+" : ""}
          {country.gdpGrowth.toFixed(1)}%
        </ThemedText>
        {onRemove ? (
          <Pressable
            onPress={onRemove}
            hitSlop={12}
            style={{ marginLeft: Spacing.sm }}
          >
            <Feather name="x" size={14} color={theme.textSecondary} />
          </Pressable>
        ) : (
          <Feather
            name="chevron-right"
            size={16}
            color={theme.textTertiary}
            style={{ marginLeft: Spacing.xs }}
          />
        )}
      </View>
    </Pressable>
  );
}

const rowStyles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  flag: { fontSize: 22, width: 36 },
  info: { flex: 1 },
  name: { fontSize: 15, fontWeight: "600" },
  sub: { fontSize: 12, marginTop: 1 },
  right: { flexDirection: "row", alignItems: "center" },
  growth: { fontSize: 13, fontWeight: "700" },
});

function GlossaryItem({
  term,
  definition,
  theme,
}: {
  term: string;
  definition: string;
  theme: typeof Colors.dark;
}) {
  const [expanded, setExpanded] = useState(false);
  return (
    <Pressable
      onPress={() => setExpanded((e) => !e)}
      style={[glossStyles.item, { borderBottomColor: theme.border }]}
    >
      <View style={glossStyles.header}>
        <ThemedText style={[glossStyles.term, { color: theme.text }]}>
          {term}
        </ThemedText>
        <Feather
          name={expanded ? "chevron-up" : "chevron-down"}
          size={16}
          color={theme.textSecondary}
        />
      </View>
      {expanded ? (
        <ThemedText style={[glossStyles.def, { color: theme.textSecondary }]}>
          {definition}
        </ThemedText>
      ) : null}
    </Pressable>
  );
}

const glossStyles = StyleSheet.create({
  item: {
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  term: { fontSize: 15, fontWeight: "700" },
  def: { fontSize: 14, lineHeight: 20, marginTop: Spacing.sm },
});

function SettingRow({
  icon,
  label,
  sublabel,
  right,
  theme,
  onPress,
}: {
  icon: keyof typeof Feather.glyphMap;
  label: string;
  sublabel?: string;
  right?: React.ReactNode;
  theme: typeof Colors.dark;
  onPress?: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        settingStyles.row,
        {
          borderBottomColor: theme.border,
          opacity: pressed && onPress ? 0.7 : 1,
        },
      ]}
      disabled={!onPress && !right}
    >
      <View
        style={[
          settingStyles.iconBox,
          { backgroundColor: theme.backgroundSecondary },
        ]}
      >
        <Feather name={icon} size={16} color={theme.textSecondary} />
      </View>
      <View style={settingStyles.info}>
        <ThemedText style={[settingStyles.label, { color: theme.text }]}>
          {label}
        </ThemedText>
        {sublabel ? (
          <ThemedText
            style={[settingStyles.sublabel, { color: theme.textSecondary }]}
          >
            {sublabel}
          </ThemedText>
        ) : null}
      </View>
      {right ??
        (onPress ? (
          <Feather name="chevron-right" size={16} color={theme.textTertiary} />
        ) : null)}
    </Pressable>
  );
}

const settingStyles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    gap: Spacing.md,
  },
  iconBox: {
    width: 34,
    height: 34,
    borderRadius: BorderRadius.sm,
    alignItems: "center",
    justifyContent: "center",
  },
  info: { flex: 1 },
  label: { fontSize: 15, fontWeight: "500" },
  sublabel: { fontSize: 12, marginTop: 1 },
});

export default function ProfileScreen() {
  const { theme, isDark } = useTheme();
  const colors = isDark ? Colors.dark : Colors.light;
  const headerHeight = useHeaderHeight();
  const tabBarHeight = useBottomTabBarHeight();
  const navigation = useNavigation<NavProp>();

  const [favorites, setFavorites] = useState<string[]>([]);
  const [recent, setRecent] = useState<string[]>([]);
  const [glossaryExpanded, setGlossaryExpanded] = useState(false);

  const loadData = useCallback(async () => {
    const [favs, rec] = await Promise.all([
      getFavorites(),
      getRecentlyViewed(),
    ]);
    setFavorites(favs);
    setRecent(rec);
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData]),
  );

  const handleCountryPress = useCallback(
    (id: string) => {
      navigation.navigate("CountryDetail", { countryId: id });
    },
    [navigation],
  );

  const handleClearRecent = useCallback(async () => {
    await clearRecentlyViewed();
    setRecent([]);
  }, []);

  const handleClearAll = useCallback(() => {
    Alert.alert(
      "Clear All Data",
      "This will remove your favorites and recently viewed history.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Clear",
          style: "destructive",
          onPress: async () => {
            await clearAllData();
            setFavorites([]);
            setRecent([]);
          },
        },
      ],
    );
  }, []);

  const handleCompare = useCallback(
    () => navigation.navigate("Compare"),
    [navigation],
  );

  const globalStats = React.useMemo(() => {
    const totalGDP = countries.reduce((s, c) => s + c.gdp, 0);
    const highGDPCountries = countries.filter((c) => c.gdp >= 1e12).length;
    const avgHDI = countries.reduce((s, c) => s + c.hdi, 0) / countries.length;
    return { totalGDP, highGDPCountries, avgHDI };
  }, []);

  return (
    <ScrollView
      style={[styles.root, { backgroundColor: theme.backgroundRoot }]}
      contentContainerStyle={[
        styles.content,
        {
          paddingTop: headerHeight + Spacing.lg,
          paddingBottom: tabBarHeight + Spacing["2xl"],
        },
      ]}
      showsVerticalScrollIndicator={false}
    >
      <Animated.View entering={FadeInDown.duration(350).springify()}>
        <ThemedText
          style={[styles.sectionLabel, { color: theme.textSecondary }]}
        >
          DATABASE OVERVIEW
        </ThemedText>
        <View style={styles.statsRow}>
          {[
            {
              value: `${countries.length}`,
              label: "Countries",
              icon: "globe" as const,
              color: colors.primary,
            },
            {
              value: `${globalStats.highGDPCountries}`,
              label: "Trillion+ GDP",
              icon: "bar-chart-2" as const,
              color: colors.secondary,
            },
            {
              value: globalStats.avgHDI.toFixed(3),
              label: "Avg. HDI",
              icon: "award" as const,
              color: colors.accent,
            },
          ].map((s) => (
            <View
              key={s.label}
              style={[styles.statCard, { backgroundColor: theme.surface }]}
            >
              <View
                style={[styles.statIcon, { backgroundColor: s.color + "18" }]}
              >
                <Feather name={s.icon} size={16} color={s.color} />
              </View>
              <ThemedText style={[styles.statValue, { color: theme.text }]}>
                {s.value}
              </ThemedText>
              <ThemedText
                style={[styles.statLabel, { color: theme.textSecondary }]}
              >
                {s.label}
              </ThemedText>
            </View>
          ))}
        </View>
      </Animated.View>

      <Animated.View entering={FadeInDown.duration(350).delay(60).springify()}>
        <Pressable
          onPress={handleCompare}
          style={({ pressed }) => [
            styles.compareCard,
            { backgroundColor: colors.primary, opacity: pressed ? 0.9 : 1 },
          ]}
        >
          <View style={styles.compareCardInner}>
            <Feather name="columns" size={24} color="#fff" />
            <View style={{ flex: 1 }}>
              <ThemedText style={styles.compareCardTitle}>
                Compare Economies
              </ThemedText>
              <ThemedText style={styles.compareCardSub}>
                Side-by-side analysis of up to 3 countries
              </ThemedText>
            </View>
            <Feather name="arrow-right" size={20} color="#fff" />
          </View>
        </Pressable>
      </Animated.View>

      {favorites.length > 0 ? (
        <Animated.View
          entering={FadeInDown.duration(350).delay(120).springify()}
        >
          <View style={styles.sectionHeader}>
            <ThemedText
              style={[styles.sectionLabel, { color: theme.textSecondary }]}
            >
              SAVED ({favorites.length})
            </ThemedText>
          </View>
          <View style={[styles.listCard, { backgroundColor: theme.surface }]}>
            {favorites.map((id, i) => (
              <CountryRow
                key={id}
                id={id}
                onPress={() => handleCountryPress(id)}
                theme={colors}
                colors={colors}
              />
            ))}
          </View>
        </Animated.View>
      ) : (
        <Animated.View
          entering={FadeInDown.duration(350).delay(120).springify()}
        >
          <ThemedText
            style={[styles.sectionLabel, { color: theme.textSecondary }]}
          >
            SAVED
          </ThemedText>
          <View style={[styles.emptyCard, { backgroundColor: theme.surface }]}>
            <Feather name="star" size={24} color={theme.textSecondary} />
            <ThemedText
              style={[styles.emptyText, { color: theme.textSecondary }]}
            >
              Tap the star on any country to save it here
            </ThemedText>
          </View>
        </Animated.View>
      )}

      {recent.length > 0 ? (
        <Animated.View
          entering={FadeInDown.duration(350).delay(180).springify()}
        >
          <View style={styles.sectionHeader}>
            <ThemedText
              style={[styles.sectionLabel, { color: theme.textSecondary }]}
            >
              RECENTLY VIEWED
            </ThemedText>
            <Pressable onPress={handleClearRecent} hitSlop={8}>
              <ThemedText style={[styles.clearText, { color: colors.primary }]}>
                Clear
              </ThemedText>
            </Pressable>
          </View>
          <View style={[styles.listCard, { backgroundColor: theme.surface }]}>
            {recent.slice(0, 6).map((id) => (
              <CountryRow
                key={id}
                id={id}
                onPress={() => handleCountryPress(id)}
                theme={colors}
                colors={colors}
              />
            ))}
          </View>
        </Animated.View>
      ) : null}

      <Animated.View entering={FadeInDown.duration(350).delay(240).springify()}>
        <View style={styles.sectionHeader}>
          <ThemedText
            style={[styles.sectionLabel, { color: theme.textSecondary }]}
          >
            GLOSSARY
          </ThemedText>
          <Pressable onPress={() => setGlossaryExpanded((e) => !e)} hitSlop={8}>
            <ThemedText style={[styles.clearText, { color: colors.primary }]}>
              {glossaryExpanded ? "Collapse" : "Expand"}
            </ThemedText>
          </Pressable>
        </View>
        <View style={[styles.listCard, { backgroundColor: theme.surface }]}>
          {(glossaryExpanded ? glossary : glossary.slice(0, 4)).map((g, i) => (
            <GlossaryItem
              key={g.term}
              term={g.term}
              definition={g.definition}
              theme={colors}
            />
          ))}
          {!glossaryExpanded && glossary.length > 4 ? (
            <Pressable
              onPress={() => setGlossaryExpanded(true)}
              style={({ pressed }) => [
                styles.showMore,
                { opacity: pressed ? 0.7 : 1 },
              ]}
            >
              <ThemedText
                style={[styles.showMoreText, { color: colors.primary }]}
              >
                Show {glossary.length - 4} more terms
              </ThemedText>
            </Pressable>
          ) : null}
        </View>
      </Animated.View>

      <Animated.View entering={FadeInDown.duration(350).delay(300).springify()}>
        <ThemedText
          style={[styles.sectionLabel, { color: theme.textSecondary }]}
        >
          DATA SOURCES
        </ThemedText>
        <View style={[styles.listCard, { backgroundColor: theme.surface }]}>
          {dataSources.map((src, i) => {
            const dotColors = [
              colors.primary,
              colors.success,
              colors.warning,
              colors.error,
            ];
            const dot = dotColors[i % dotColors.length];
            const isLast = i === dataSources.length - 1;
            const handleOpen = async () => {
              try {
                await Linking.openURL(src.url);
              } catch {}
            };
            return (
              <Pressable
                key={src.name}
                onPress={handleOpen}
                style={({ pressed }) => [
                  styles.sourceRow,
                  {
                    borderBottomWidth: isLast ? 0 : 1,
                    borderBottomColor: theme.border,
                    opacity: pressed ? 0.7 : 1,
                  },
                ]}
              >
                <View style={[styles.sourceDot, { backgroundColor: dot }]} />
                <View style={styles.sourceInfo}>
                  <ThemedText
                    style={[styles.sourceName, { color: theme.text }]}
                  >
                    {src.name}
                  </ThemedText>
                  <ThemedText
                    style={[styles.sourceType, { color: theme.textSecondary }]}
                  >
                    {src.type}
                  </ThemedText>
                </View>
                <Feather
                  name="external-link"
                  size={16}
                  color={theme.textTertiary}
                />
              </Pressable>
            );
          })}
        </View>
      </Animated.View>

      <Animated.View entering={FadeInDown.duration(350).delay(350).springify()}>
        <ThemedText
          style={[styles.sectionLabel, { color: theme.textSecondary }]}
        >
          SETTINGS
        </ThemedText>
        <View style={[styles.listCard, { backgroundColor: theme.surface }]}>
          <SettingRow
            icon="info"
            label="About GeoMetrics"
            sublabel="Global economic intelligence"
            theme={colors}
          />
          <SettingRow
            icon="trash-2"
            label="Clear All Data"
            sublabel="Favorites and history"
            theme={colors}
            onPress={handleClearAll}
          />
        </View>
      </Animated.View>

      <View style={styles.footer}>
        <ThemedText style={[styles.footerText, { color: theme.textTertiary }]}>
          GeoMetrics · Economic Intelligence Platform
        </ThemedText>
        <ThemedText style={[styles.footerText, { color: theme.textTertiary }]}>
          Data: IMF · World Bank · UNDP · OECD
        </ThemedText>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { paddingHorizontal: Spacing.lg },
  sectionLabel: {
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 0.8,
    marginBottom: Spacing.sm,
    marginTop: Spacing.lg,
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: Spacing.lg,
    marginBottom: Spacing.sm,
  },
  clearText: { fontSize: 13, fontWeight: "600" },
  statsRow: { flexDirection: "row", gap: Spacing.sm },
  statCard: {
    flex: 1,
    padding: Spacing.md,
    borderRadius: BorderRadius.lg,
    alignItems: "center",
    gap: 4,
  },
  statIcon: {
    width: 36,
    height: 36,
    borderRadius: BorderRadius.sm,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 2,
  },
  statValue: { fontSize: 16, fontWeight: "700" },
  statLabel: { fontSize: 10, textAlign: "center" },
  compareCard: {
    borderRadius: BorderRadius.xl,
    padding: Spacing.lg,
    marginTop: Spacing.sm,
  },
  compareCardInner: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
  },
  compareCardTitle: { fontSize: 16, fontWeight: "700", color: "#fff" },
  compareCardSub: {
    fontSize: 13,
    color: "rgba(255,255,255,0.8)",
    marginTop: 2,
  },
  listCard: { borderRadius: BorderRadius.xl, overflow: "hidden" },
  emptyCard: {
    borderRadius: BorderRadius.xl,
    padding: Spacing["2xl"],
    alignItems: "center",
    gap: Spacing.sm,
  },
  emptyText: { fontSize: 14, textAlign: "center", lineHeight: 20 },
  showMore: { paddingVertical: Spacing.md, alignItems: "center" },
  showMoreText: { fontSize: 14, fontWeight: "600" },
  footer: { alignItems: "center", gap: 4, marginTop: Spacing["2xl"] },
  footerText: { fontSize: 12 },
  sourceRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md + 2,
    gap: Spacing.md,
  },
  sourceDot: { width: 10, height: 10, borderRadius: 5 },
  sourceInfo: { flex: 1, gap: 2 },
  sourceName: { fontSize: 15, fontWeight: "600" },
  sourceType: { fontSize: 13 },
});
