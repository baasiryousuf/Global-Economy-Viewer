import React, { useState, useRef, useCallback } from "react";
import { StyleSheet, View, Dimensions } from "react-native";
import Svg, {
  Line,
  Text as SvgText,
  Path,
  Circle,
  Defs,
  LinearGradient,
  Stop,
  Rect,
} from "react-native-svg";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
  Easing,
  interpolate,
} from "react-native-reanimated";

import { ThemedText } from "@/components/ThemedText";
import { useTheme } from "@/hooks/useTheme";
import { Spacing, BorderRadius, Colors } from "@/constants/theme";
import { formatCurrency } from "@/data/countries";
import { Feather } from "@expo/vector-icons";

interface GDPChartProps {
  data: { year: number; value: number }[];
  title?: string;
}

const PAD = { top: 14, right: 12, bottom: 32, left: 54 };

export function GDPChart({ data, title = "GDP History" }: GDPChartProps) {
  const { theme, isDark } = useTheme();
  const colors = isDark ? Colors.dark : Colors.light;

  const [selectedIndex, setSelectedIndex] = useState(data.length - 1);
  const containerRef = useRef<View>(null);

  const displayProgress = useSharedValue(1);

  const selectedPoint = data[selectedIndex];
  const prevPoint = selectedIndex > 0 ? data[selectedIndex - 1] : null;
  const yoyChange = prevPoint
    ? ((selectedPoint.value - prevPoint.value) / prevPoint.value) * 100
    : null;

  // ── Geometry ──────────────────────────────────────────────────────────────
  const screenWidth = Dimensions.get("window").width;
  // card has Spacing.lg on each side of screen, plus its own padding
  const width = screenWidth - Spacing.lg * 4;
  const height = 180;
  const chartW = width - PAD.left - PAD.right;
  const chartH = height - PAD.top - PAD.bottom;

  const values = data.map((d) => d.value);
  const minV = Math.min(...values) * 0.88;
  const maxV = Math.max(...values) * 1.08;

  const xScale = (i: number) => PAD.left + (i / (data.length - 1)) * chartW;
  const yScale = (v: number) =>
    PAD.top + chartH - ((v - minV) / (maxV - minV)) * chartH;

  const linePath = data
    .map((d, i) => `${i === 0 ? "M" : "L"} ${xScale(i).toFixed(1)} ${yScale(d.value).toFixed(1)}`)
    .join(" ");

  const areaPath = `${linePath} L ${xScale(data.length - 1).toFixed(1)} ${(PAD.top + chartH).toFixed(1)} L ${PAD.left.toFixed(1)} ${(PAD.top + chartH).toFixed(1)} Z`;

  const primary = colors.primary;
  const gridColor = theme.border;
  const labelColor = colors.textSecondary;
  const selX = xScale(selectedIndex);

  // ── Touch scrubbing ───────────────────────────────────────────────────────
  const handleTouch = useCallback(
    (nativeX: number) => {
      const chartX = nativeX - PAD.left;
      const fraction = Math.max(0, Math.min(1, chartX / chartW));
      const index = Math.round(fraction * (data.length - 1));
      if (index !== selectedIndex) {
        setSelectedIndex(index);
        displayProgress.value = 0;
        displayProgress.value = withTiming(1, {
          duration: 200,
          easing: Easing.out(Easing.quad),
        });
      }
    },
    [chartW, data.length, selectedIndex, displayProgress]
  );

  const touchHandlers = {
    onStartShouldSetResponder: () => true,
    onMoveShouldSetResponder: () => true,
    onResponderGrant: (e: any) => handleTouch(e.nativeEvent.locationX),
    onResponderMove: (e: any) => handleTouch(e.nativeEvent.locationX),
  };

  // ── Animated value badge ──────────────────────────────────────────────────
  const valueStyle = useAnimatedStyle(() => ({
    opacity: interpolate(displayProgress.value, [0, 0.5, 1], [0.4, 1, 1]),
    transform: [
      { translateY: interpolate(displayProgress.value, [0, 1], [6, 0]) },
    ],
  }));

  // Show every Nth year label to avoid crowding (target ~6-8 labels)
  const labelStep = Math.ceil(data.length / 7);

  return (
    <View style={[styles.container, { backgroundColor: theme.surface }]}>
      {/* Header */}
      <View style={styles.header}>
        <ThemedText style={styles.title}>{title}</ThemedText>
        <View style={styles.dragHint}>
          <Feather name="more-horizontal" size={12} color={labelColor} />
          <ThemedText style={[styles.hintText, { color: labelColor }]}>
            Drag to explore
          </ThemedText>
        </View>
      </View>

      {/* Active year + value */}
      <Animated.View style={[styles.valueRow, valueStyle]}>
        <View style={[styles.yearBadge, { backgroundColor: primary + "22" }]}>
          <ThemedText style={[styles.yearText, { color: primary }]}>
            {selectedPoint.year}
          </ThemedText>
        </View>
        <ThemedText style={[styles.valueText, { color: theme.text }]}>
          {formatCurrency(selectedPoint.value)}
        </ThemedText>
        {yoyChange !== null ? (
          <View
            style={[
              styles.changePill,
              {
                backgroundColor:
                  yoyChange >= 0
                    ? colors.success + "22"
                    : colors.error + "22",
              },
            ]}
          >
            <Feather
              name={yoyChange >= 0 ? "arrow-up-right" : "arrow-down-right"}
              size={11}
              color={yoyChange >= 0 ? colors.success : colors.error}
            />
            <ThemedText
              style={[
                styles.changeText,
                {
                  color:
                    yoyChange >= 0 ? colors.success : colors.error,
                },
              ]}
            >
              {yoyChange >= 0 ? "+" : ""}
              {yoyChange.toFixed(1)}%
            </ThemedText>
          </View>
        ) : null}
      </Animated.View>

      {/* Chart + drag overlay */}
      <View {...touchHandlers} style={{ width, height }}>
        <Svg width={width} height={height}>
          <Defs>
            <LinearGradient id="areaGrad" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor={primary} stopOpacity={0.25} />
              <Stop offset="1" stopColor={primary} stopOpacity={0.01} />
            </LinearGradient>
            <LinearGradient id="scrubGrad" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor={primary} stopOpacity={0.9} />
              <Stop offset="1" stopColor={primary} stopOpacity={0.1} />
            </LinearGradient>
          </Defs>

          {/* Horizontal grid lines */}
          {[0, 0.5, 1].map((ratio, i) => {
            const y = PAD.top + chartH * (1 - ratio);
            const v = minV + (maxV - minV) * ratio;
            return (
              <React.Fragment key={i}>
                <Line
                  x1={PAD.left} y1={y}
                  x2={width - PAD.right} y2={y}
                  stroke={gridColor} strokeWidth={0.8} strokeDasharray="4,4"
                />
                <SvgText
                  x={PAD.left - 6} y={y + 4}
                  fontSize={9} fill={labelColor} textAnchor="end"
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
            stroke={primary} strokeWidth={2}
            fill="none" strokeLinecap="round" strokeLinejoin="round"
          />

          {/* Scrubber: vertical gradient line */}
          <Line
            x1={selX} y1={PAD.top}
            x2={selX} y2={PAD.top + chartH}
            stroke="url(#scrubGrad)" strokeWidth={2}
          />

          {/* Scrubber dot */}
          <Circle
            cx={selX} cy={yScale(selectedPoint.value)}
            r={7}
            fill={theme.surface} stroke={primary} strokeWidth={2.5}
          />
          <Circle
            cx={selX} cy={yScale(selectedPoint.value)}
            r={3.5}
            fill={primary}
          />

          {/* Data points — only non-selected, small */}
          {data.map((d, i) =>
            i === selectedIndex ? null : (
              <Circle
                key={d.year}
                cx={xScale(i)} cy={yScale(d.value)}
                r={2.5}
                fill={theme.backgroundDefault}
                stroke={primary} strokeWidth={1.2} opacity={0.45}
              />
            )
          )}

          {/* Year labels on x-axis — sampled to avoid crowding */}
          {data.map((d, i) => {
            const isSelected = i === selectedIndex;
            const showLabel = isSelected || i % labelStep === 0 || i === data.length - 1 || i === 0;
            if (!showLabel) return null;
            return (
              <SvgText
                key={d.year}
                x={xScale(i)} y={height - 6}
                fontSize={isSelected ? 11 : 9}
                fontWeight={isSelected ? "700" : "400"}
                fill={isSelected ? primary : labelColor}
                textAnchor="middle"
              >
                {d.year}
              </SvgText>
            );
          })}

          {/* Transparent touch target covering the whole chart area */}
          <Rect
            x={PAD.left} y={PAD.top}
            width={chartW} height={chartH + PAD.bottom}
            fill="transparent"
          />
        </Svg>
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
  dragHint: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  hintText: {
    fontSize: 11,
  },
  valueRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
    marginBottom: Spacing.sm,
  },
  yearBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: BorderRadius.full,
  },
  yearText: {
    fontSize: 12,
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
});
