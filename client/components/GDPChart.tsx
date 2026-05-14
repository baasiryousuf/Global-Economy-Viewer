import React, { useState, useEffect, useRef, useCallback } from "react";
import { StyleSheet, View, Dimensions, Pressable } from "react-native";
import Svg, { Rect, Line, Text as SvgText, Path, Circle, Defs, LinearGradient, Stop } from "react-native-svg";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withSpring,
  Easing,
  interpolate,
} from "react-native-reanimated";
import { Feather } from "@expo/vector-icons";

import { ThemedText } from "@/components/ThemedText";
import { useTheme } from "@/hooks/useTheme";
import { Spacing, BorderRadius, Colors } from "@/constants/theme";
import { formatCurrency } from "@/data/countries";

interface GDPChartProps {
  data: { year: number; value: number }[];
  title?: string;
}

export function GDPChart({ data, title = "GDP History" }: GDPChartProps) {
  const { theme, isDark } = useTheme();
  const colors = isDark ? Colors.dark : Colors.light;

  const [selectedIndex, setSelectedIndex] = useState(data.length - 1);
  const [isPlaying, setIsPlaying] = useState(false);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Animated value for the GDP number display
  const displayProgress = useSharedValue(1);
  const prevValue = useRef(data[selectedIndex]?.value ?? 0);

  const selectedPoint = data[selectedIndex];
  const prevPoint = selectedIndex > 0 ? data[selectedIndex - 1] : null;
  const yoyChange = prevPoint
    ? ((selectedPoint.value - prevPoint.value) / prevPoint.value) * 100
    : null;

  // Trigger a flash animation whenever the year changes
  useEffect(() => {
    displayProgress.value = 0;
    displayProgress.value = withTiming(1, { duration: 350, easing: Easing.out(Easing.quad) });
    prevValue.current = selectedPoint.value;
  }, [selectedIndex]);

  const valueStyle = useAnimatedStyle(() => ({
    opacity: interpolate(displayProgress.value, [0, 0.4, 1], [0.3, 1, 1]),
    transform: [{ translateY: interpolate(displayProgress.value, [0, 1], [8, 0]) }],
  }));

  // Play / pause auto-advance
  useEffect(() => {
    if (isPlaying) {
      intervalRef.current = setInterval(() => {
        setSelectedIndex((prev) => {
          const next = prev + 1;
          if (next >= data.length) {
            setIsPlaying(false);
            return prev;
          }
          return next;
        });
      }, 900);
    } else {
      if (intervalRef.current) clearInterval(intervalRef.current);
    }
    return () => { if (intervalRef.current) clearInterval(intervalRef.current); };
  }, [isPlaying, data.length]);

  const handleYearPress = useCallback((i: number) => {
    setIsPlaying(false);
    setSelectedIndex(i);
  }, []);

  const handlePlay = useCallback(() => {
    if (selectedIndex === data.length - 1) {
      setSelectedIndex(0);
      // Let the index update propagate before starting
      setTimeout(() => setIsPlaying(true), 50);
    } else {
      setIsPlaying((p) => !p);
    }
  }, [selectedIndex, data.length]);

  // ── Chart geometry ──────────────────────────────────────────────────────
  const screenWidth = Dimensions.get("window").width;
  const width = screenWidth - Spacing.lg * 2 - Spacing.lg * 2; // card padding
  const height = 160;
  const pad = { top: 12, right: 16, bottom: 28, left: 52 };

  const chartW = width - pad.left - pad.right;
  const chartH = height - pad.top - pad.bottom;

  const values = data.map((d) => d.value);
  const minV = Math.min(...values) * 0.88;
  const maxV = Math.max(...values) * 1.08;

  const xScale = (i: number) => pad.left + (i / (data.length - 1)) * chartW;
  const yScale = (v: number) =>
    pad.top + chartH - ((v - minV) / (maxV - minV)) * chartH;

  const linePath = data
    .map((d, i) => `${i === 0 ? "M" : "L"} ${xScale(i).toFixed(1)} ${yScale(d.value).toFixed(1)}`)
    .join(" ");

  const areaPath = `${linePath} L ${xScale(data.length - 1).toFixed(1)} ${(pad.top + chartH).toFixed(1)} L ${pad.left.toFixed(1)} ${(pad.top + chartH).toFixed(1)} Z`;

  const primary = colors.primary;
  const gridColor = theme.border;
  const textColor = colors.textSecondary;
  const selX = xScale(selectedIndex);
  const selY = yScale(selectedPoint.value);

  return (
    <View style={[styles.container, { backgroundColor: theme.surface }]}>
      {/* Header */}
      <View style={styles.header}>
        <ThemedText style={styles.title}>{title}</ThemedText>
        {/* Play / pause */}
        <Pressable
          onPress={handlePlay}
          style={({ pressed }) => [
            styles.playBtn,
            { backgroundColor: primary + "22", opacity: pressed ? 0.7 : 1 },
          ]}
          testID="button-gdpchart-play"
        >
          <Feather
            name={isPlaying ? "pause" : "play"}
            size={14}
            color={primary}
          />
        </Pressable>
      </View>

      {/* Selected year value */}
      <Animated.View style={[styles.valueRow, valueStyle]}>
        <ThemedText style={[styles.yearBadge, { color: primary }]}>
          {selectedPoint.year}
        </ThemedText>
        <ThemedText style={[styles.valueText, { color: theme.text }]}>
          {formatCurrency(selectedPoint.value)}
        </ThemedText>
        {yoyChange !== null ? (
          <View style={[
            styles.changePill,
            { backgroundColor: yoyChange >= 0 ? colors.success + "22" : colors.error + "22" },
          ]}>
            <Feather
              name={yoyChange >= 0 ? "arrow-up-right" : "arrow-down-right"}
              size={11}
              color={yoyChange >= 0 ? colors.success : colors.error}
            />
            <ThemedText style={[
              styles.changeText,
              { color: yoyChange >= 0 ? colors.success : colors.error },
            ]}>
              {yoyChange >= 0 ? "+" : ""}{yoyChange.toFixed(1)}%
            </ThemedText>
          </View>
        ) : null}
      </Animated.View>

      {/* SVG Chart */}
      <Svg width={width} height={height}>
        <Defs>
          <LinearGradient id="areaGrad" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={primary} stopOpacity={0.22} />
            <Stop offset="1" stopColor={primary} stopOpacity={0.01} />
          </LinearGradient>
        </Defs>

        {/* Grid lines + y-axis labels */}
        {[0, 0.5, 1].map((ratio, i) => {
          const y = pad.top + chartH * (1 - ratio);
          const v = minV + (maxV - minV) * ratio;
          return (
            <React.Fragment key={i}>
              <Line
                x1={pad.left} y1={y}
                x2={width - pad.right} y2={y}
                stroke={gridColor} strokeWidth={0.8} strokeDasharray="4,4"
              />
              <SvgText
                x={pad.left - 6} y={y + 4}
                fontSize={9} fill={textColor} textAnchor="end"
              >
                {formatCurrency(v)}
              </SvgText>
            </React.Fragment>
          );
        })}

        {/* Area fill */}
        <Path d={areaPath} fill="url(#areaGrad)" />

        {/* Line */}
        <Path
          d={linePath}
          stroke={primary} strokeWidth={2.5}
          fill="none" strokeLinecap="round" strokeLinejoin="round"
        />

        {/* Selected year vertical rule */}
        <Line
          x1={selX} y1={pad.top}
          x2={selX} y2={pad.top + chartH}
          stroke={primary} strokeWidth={1.5} strokeDasharray="3,3" opacity={0.6}
        />

        {/* All data points — dim the unselected ones */}
        {data.map((d, i) => (
          <Circle
            key={d.year}
            cx={xScale(i)} cy={yScale(d.value)}
            r={i === selectedIndex ? 6 : 3.5}
            fill={i === selectedIndex ? primary : theme.backgroundDefault}
            stroke={primary}
            strokeWidth={i === selectedIndex ? 0 : 1.5}
            opacity={i === selectedIndex ? 1 : 0.55}
          />
        ))}

        {/* X-axis year labels */}
        {data.map((d, i) => (
          <SvgText
            key={d.year}
            x={xScale(i)} y={height - 6}
            fontSize={i === selectedIndex ? 11 : 10}
            fontWeight={i === selectedIndex ? "700" : "400"}
            fill={i === selectedIndex ? primary : textColor}
            textAnchor="middle"
          >
            {d.year}
          </SvgText>
        ))}
      </Svg>

      {/* Year selector buttons */}
      <View style={styles.yearRow}>
        {data.map((d, i) => (
          <Pressable
            key={d.year}
            onPress={() => handleYearPress(i)}
            style={({ pressed }) => [
              styles.yearBtn,
              {
                backgroundColor:
                  i === selectedIndex ? primary : theme.backgroundSecondary,
                opacity: pressed ? 0.75 : 1,
              },
            ]}
            testID={`button-gdpchart-year-${d.year}`}
          >
            <ThemedText
              style={[
                styles.yearBtnText,
                { color: i === selectedIndex ? "#fff" : theme.textSecondary },
              ]}
            >
              {d.year}
            </ThemedText>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderRadius: BorderRadius.lg,
    padding: Spacing.lg,
    paddingBottom: Spacing.md,
    marginTop: Spacing.lg,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: Spacing.sm,
  },
  title: {
    fontSize: 15,
    fontWeight: "600",
  },
  playBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: "center",
    justifyContent: "center",
  },
  valueRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
    marginBottom: Spacing.md,
  },
  yearBadge: {
    fontSize: 13,
    fontWeight: "700",
  },
  valueText: {
    fontSize: 22,
    fontWeight: "700",
    letterSpacing: -0.5,
  },
  changePill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 2,
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: 20,
  },
  changeText: {
    fontSize: 12,
    fontWeight: "600",
  },
  yearRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: Spacing.sm,
    gap: Spacing.xs,
  },
  yearBtn: {
    flex: 1,
    alignItems: "center",
    paddingVertical: 6,
    borderRadius: BorderRadius.sm,
  },
  yearBtnText: {
    fontSize: 11,
    fontWeight: "600",
  },
});
