import React from "react";
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  Switch,
} from "react-native";
import { useHeaderHeight } from "@react-navigation/elements";
import { useBottomTabBarHeight } from "@react-navigation/bottom-tabs";
import { useTheme } from "@/hooks/useTheme";
import { Colors, Spacing, BorderRadius, Typography } from "@/constants/theme";
import { Feather } from "@expo/vector-icons";
import { countries } from "@/data/countries";

function Row({
  icon,
  label,
  right,
}: {
  icon: string;
  label: string;
  right?: React.ReactNode;
}) {
  const { theme } = useTheme();
  return (
    <View style={[styles.row, { borderBottomColor: theme.border }]}>
      <Feather name={icon as any} size={18} color={theme.primary} style={styles.rowIcon} />
      <Text style={[styles.rowLabel, { color: theme.text }]}>{label}</Text>
      <View style={styles.rowRight}>{right}</View>
    </View>
  );
}

export default function ProfileScreen() {
  const { theme, isDark } = useTheme();
  const headerHeight = useHeaderHeight();
  const tabBarHeight = useBottomTabBarHeight();
  const [notifications, setNotifications] = React.useState(true);
  const [autoRefresh, setAutoRefresh] = React.useState(false);

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: theme.backgroundRoot }}
      contentContainerStyle={[
        styles.container,
        { paddingTop: headerHeight + Spacing.xl, paddingBottom: tabBarHeight + Spacing.xl },
      ]}
      showsVerticalScrollIndicator={false}
    >
      {/* Avatar */}
      <View style={styles.avatarSection}>
        <View style={[styles.avatar, { backgroundColor: theme.primary }]}>
          <Feather name="user" size={40} color="#fff" />
        </View>
        <Text style={[styles.displayName, { color: theme.text }]}>GeoMetrics User</Text>
        <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
          Tracking {countries.length} economies worldwide
        </Text>
      </View>

      {/* Stats strip */}
      <View style={[styles.statsRow, { backgroundColor: theme.backgroundDefault, borderColor: theme.border }]}>
        {[
          { label: "Countries", value: String(countries.length) },
          { label: "Indicators", value: "5" },
          { label: "Data Points", value: String(countries.length * 15) },
        ].map((s, i) => (
          <View key={s.label} style={[styles.statCell, i < 2 && { borderRightWidth: 1, borderRightColor: theme.border }]}>
            <Text style={[styles.statValue, { color: theme.primary }]}>{s.value}</Text>
            <Text style={[styles.statLabel, { color: theme.textSecondary }]}>{s.label}</Text>
          </View>
        ))}
      </View>

      {/* Preferences */}
      <Text style={[styles.sectionTitle, { color: theme.textSecondary }]}>PREFERENCES</Text>
      <View style={[styles.card, { backgroundColor: theme.backgroundDefault, borderColor: theme.border }]}>
        <Row
          icon="bell"
          label="Notifications"
          right={
            <Switch
              value={notifications}
              onValueChange={setNotifications}
              trackColor={{ false: theme.border, true: theme.primary }}
              thumbColor="#fff"
            />
          }
        />
        <Row
          icon="refresh-cw"
          label="Auto-refresh data"
          right={
            <Switch
              value={autoRefresh}
              onValueChange={setAutoRefresh}
              trackColor={{ false: theme.border, true: theme.primary }}
              thumbColor="#fff"
            />
          }
        />
        <Row
          icon="globe"
          label="Default indicator"
          right={<Text style={[styles.rowValue, { color: theme.textSecondary }]}>GDP</Text>}
        />
        <Row
          icon="bar-chart-2"
          label="Chart style"
          right={<Text style={[styles.rowValue, { color: theme.textSecondary }]}>Bar</Text>}
        />
      </View>

      {/* About */}
      <Text style={[styles.sectionTitle, { color: theme.textSecondary }]}>ABOUT</Text>
      <View style={[styles.card, { backgroundColor: theme.backgroundDefault, borderColor: theme.border }]}>
        <Row icon="info" label="Version" right={<Text style={[styles.rowValue, { color: theme.textSecondary }]}>1.0.0</Text>} />
        <Row icon="database" label="Data source" right={<Text style={[styles.rowValue, { color: theme.textSecondary }]}>World Bank</Text>} />
        <Row icon="calendar" label="Last updated" right={<Text style={[styles.rowValue, { color: theme.textSecondary }]}>2024</Text>} />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: Spacing.lg,
  },
  avatarSection: {
    alignItems: "center",
    marginBottom: Spacing["2xl"],
  },
  avatar: {
    width: 88,
    height: 88,
    borderRadius: 44,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: Spacing.md,
  },
  displayName: {
    ...Typography.h4,
    marginBottom: 4,
  },
  subtitle: {
    ...Typography.small,
    textAlign: "center",
  },
  statsRow: {
    flexDirection: "row",
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    marginBottom: Spacing["2xl"],
    overflow: "hidden",
  },
  statCell: {
    flex: 1,
    alignItems: "center",
    paddingVertical: Spacing.lg,
  },
  statValue: {
    ...Typography.h3,
    marginBottom: 2,
  },
  statLabel: {
    ...Typography.caption,
  },
  sectionTitle: {
    ...Typography.caption,
    fontWeight: "700",
    letterSpacing: 0.8,
    marginBottom: Spacing.sm,
    marginLeft: 4,
  },
  card: {
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    marginBottom: Spacing["2xl"],
    overflow: "hidden",
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: Spacing.lg,
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  rowIcon: {
    marginRight: Spacing.md,
  },
  rowLabel: {
    ...Typography.body,
    flex: 1,
  },
  rowRight: {
    alignItems: "flex-end",
  },
  rowValue: {
    ...Typography.small,
  },
});
