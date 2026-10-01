import React, { useState, useMemo } from "react";
import { StyleSheet, View, Dimensions } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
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
  useDerivedValue,
  useAnimatedReaction,
  useAnimatedStyle,
  withTiming,
  withSpring,
  runOnJS,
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

const PAD = { top: 22, right: 12, bottom: 32, left: 54 };
const GRIP_H = 14;
const GRIP_W = 24;
const GRIP_R = 6;
const DOT_R = 7;
const DOT_INNER = 3.5;

export function GDPChart({ data, title = "GDP History" }: GDPChartProps) {
  const { theme, isDark } = useTheme();
  const colors = isDark ? Colors.dark : Colors.light;
  const primary = colors.primary;

  // Guard: need at least 2 data points for a meaningful chart
  if (!data || data.length < 2) {
    return (
      <View style={[styles.container, { backgroundColor: theme.surface }]}>
        <ThemedText style={styles.title}>{title}</ThemedText>
        <View
          style={{
            height: 120,
            alignItems: "center",
            justifyContent: "center",
            gap: 8,
          }}
        >
          <Feather
            name="bar-chart-2"
            size={28}
            color={theme.textSecondary as string}
          />
          <ThemedText
            style={{ fontSize: 13, color: theme.textSecondary as string }}
          >
            No history data available
          </ThemedText>
        </View>
      </View>
    );
  }

  // ── Geometry (memoised — never changes during scrubbing) ───────────────────
  const {
    width,
    height,
    chartW,
    chartH,
    xScale,
    yScale,
    yPositions,
    linePath,
    areaPath,
    labelStep,
    minV,
    maxV,
  } = useMemo(() => {
    const screenW = Dimensions.get("window").width;
    const w = screenW - Spacing.lg * 4;
    const h = 190;
    const cW = w - PAD.left - PAD.right;
    const cH = h - PAD.top - PAD.bottom;

    const vals = data.map((d) => d.value);
    const minVal = Math.min(...vals) * 0.88;
    const maxVal = Math.max(...vals) * 1.08;

    const xs = (i: number) => PAD.left + (i / (data.length - 1)) * cW;
    const ys = (v: number) =>
      PAD.top + cH - ((v - minVal) / (maxVal - minVal)) * cH;

    const yp = data.map((d) => ys(d.value));

    const lp = data
      .map(
        (d, i) =>
          `${i === 0 ? "M" : "L"} ${xs(i).toFixed(1)} ${ys(d.value).toFixed(1)}`,
      )
      .join(" ");
    const ap =
      lp +
      ` L ${xs(data.length - 1).toFixed(1)} ${(PAD.top + cH).toFixed(1)}` +
      ` L ${PAD.left.toFixed(1)} ${(PAD.top + cH).toFixed(1)} Z`;

    return {
      width: w,
      height: h,
      chartW: cW,
      chartH: cH,
      xScale: xs,
      yScale: ys,
      yPositions: yp,
      linePath: lp,
      areaPath: ap,
      labelStep: Math.ceil(data.length / 7),
      minV: minVal,
      maxV: maxVal,
    };
  }, [data]);

  const gridRows = useMemo(
    () =>
      [0, 0.5, 1].map((r) => ({
        y: PAD.top + chartH * (1 - r),
        v: minV + (maxV - minV) * r,
      })),
    [chartH, minV, maxV],
  );

  // ── Shared values (UI thread) ──────────────────────────────────────────────
  // selectedIndex drives React re-renders (value badge + SVG year highlight)
  const [selectedIndex, setSelectedIndex] = useState(data.length - 1);

  // scrubX = raw touch X within the View, clamped to data region
  const scrubX = useSharedValue(xScale(data.length - 1));
  // active: 0 = idle, 1 = finger down — drives opacity/scale of indicator
  const active = useSharedValue(0);
  // valuePop drives the value-badge bounce
  const valuePop = useSharedValue(1);

  // Derived: nearest integer index (snaps to actual data point)
  const snappedIdx = useDerivedValue(() => {
    const frac = (scrubX.value - PAD.left) / chartW;
    return Math.round(
      Math.max(0, Math.min(data.length - 1, frac * (data.length - 1))),
    );
  });

  // Derived: pixel X of snapped point (stays in sync on UI thread)
  const snappedPxX = useDerivedValue(
    () => PAD.left + (snappedIdx.value / (data.length - 1)) * chartW,
  );

  // Derived: pixel Y of snapped point — yPositions array captured from closure
  const snappedPxY = useDerivedValue(
    () => yPositions[snappedIdx.value] ?? PAD.top,
  );

  // Update React state only when the snapped index actually changes
  useAnimatedReaction(
    () => snappedIdx.value,
    (curr, prev) => {
      if (curr !== prev) {
        valuePop.value = 0;
        valuePop.value = withSpring(1, { damping: 14, stiffness: 240 });
        runOnJS(setSelectedIndex)(curr);
      }
    },
  );

  // ── Gesture (all on UI thread) ─────────────────────────────────────────────
  const gesture = Gesture.Pan()
    .minDistance(0)
    .onBegin((e) => {
      scrubX.value = Math.max(PAD.left, Math.min(PAD.left + chartW, e.x));
      active.value = withSpring(1, { damping: 14, stiffness: 260 });
    })
    .onChange((e) => {
      scrubX.value = Math.max(PAD.left, Math.min(PAD.left + chartW, e.x));
    })
    .onFinalize(() => {
      active.value = withTiming(0, {
        duration: 350,
        easing: Easing.out(Easing.cubic),
      });
    });

  // ── Animated styles for overlay Views ─────────────────────────────────────
  // Scrubber vertical rule
  const scrubLineStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: snappedPxX.value }],
    opacity: 0.55 + active.value * 0.45,
  }));

  // Outer dot ring
  const dotOuterStyle = useAnimatedStyle(() => ({
    opacity: 0.75 + active.value * 0.25,
    transform: [
      { translateX: snappedPxX.value - DOT_R },
      { translateY: snappedPxY.value - DOT_R },
      { scale: 0.88 + active.value * 0.12 },
    ],
  }));

  // Inner dot fill
  const dotInnerStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: snappedPxX.value - DOT_INNER },
      { translateY: snappedPxY.value - DOT_INNER },
    ],
    opacity: 0.75 + active.value * 0.25,
  }));

  // Grip pill
  const gripStyle = useAnimatedStyle(() => ({
    opacity: interpolate(active.value, [0, 0.3, 1], [0.38, 0.75, 1]),
    transform: [
      { translateX: snappedPxX.value - GRIP_W / 2 },
      { scaleY: 0.9 + active.value * 0.1 },
    ],
  }));

  // Value badge bounce
  const valueRowStyle = useAnimatedStyle(() => ({
    opacity: interpolate(valuePop.value, [0, 0.5, 1], [0.25, 1, 1]),
    transform: [{ translateY: interpolate(valuePop.value, [0, 1], [6, 0]) }],
  }));

  // ── Derived display values ─────────────────────────────────────────────────
  const selectedPoint = data[selectedIndex];
  const prevPoint = selectedIndex > 0 ? data[selectedIndex - 1] : null;
  const yoyChange = prevPoint
    ? ((selectedPoint.value - prevPoint.value) / prevPoint.value) * 100
    : null;

  const gridColor = theme.border;
  const labelColor = colors.textSecondary as string;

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

      {/* Value badge */}
      <Animated.View style={[styles.valueRow, valueRowStyle]}>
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
                  yoyChange >= 0 ? colors.success + "22" : colors.error + "22",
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
                { color: yoyChange >= 0 ? colors.success : colors.error },
              ]}
            >
              {yoyChange >= 0 ? "+" : ""}
              {yoyChange.toFixed(1)}%
            </ThemedText>
          </View>
        ) : null}
      </Animated.View>

      {/* Chart — GestureDetector wraps the entire hit area */}
      <GestureDetector gesture={gesture}>
        <View style={{ width, height }}>
          {/* ── Static SVG layer — never re-rendered during scrubbing ── */}
          <Svg width={width} height={height}>
            <Defs>
              <LinearGradient id="areaGrad" x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0" stopColor={primary} stopOpacity={0.22} />
                <Stop offset="1" stopColor={primary} stopOpacity={0.01} />
              </LinearGradient>
            </Defs>

            {/* Grid */}
            {gridRows.map(({ y, v }, i) => (
              <React.Fragment key={i}>
                <Line
                  x1={PAD.left}
                  y1={y}
                  x2={width - PAD.right}
                  y2={y}
                  stroke={gridColor}
                  strokeWidth={0.8}
                  strokeDasharray="4,4"
                />
                <SvgText
                  x={PAD.left - 6}
                  y={y + 4}
                  fontSize={9}
                  fill={labelColor}
                  textAnchor="end"
                >
                  {formatCurrency(v)}
                </SvgText>
              </React.Fragment>
            ))}

            {/* Area fill */}
            <Path d={areaPath} fill="url(#areaGrad)" />

            {/* Line */}
            <Path
              d={linePath}
              stroke={primary}
              strokeWidth={2}
              fill="none"
              strokeLinecap="round"
              strokeLinejoin="round"
            />

            {/* Dim dots for all data points */}
            {data.map((d, i) => (
              <Circle
                key={d.year}
                cx={xScale(i)}
                cy={yScale(d.value)}
                r={2.5}
                fill={theme.surface}
                stroke={primary}
                strokeWidth={1.2}
                opacity={0.38}
              />
            ))}

            {/* X-axis labels — re-renders on selectedIndex change (fast, ~15 updates max) */}
            {data.map((d, i) => {
              const isSel = i === selectedIndex;
              if (
                !isSel &&
                i % labelStep !== 0 &&
                i !== 0 &&
                i !== data.length - 1
              )
                return null;
              return (
                <SvgText
                  key={d.year}
                  x={xScale(i)}
                  y={height - 6}
                  fontSize={isSel ? 11 : 9}
                  fontWeight={isSel ? "700" : "400"}
                  fill={isSel ? primary : labelColor}
                  textAnchor="middle"
                >
                  {d.year}
                </SvgText>
              );
            })}

            {/* Transparent full-area touch target */}
            <Rect
              x={PAD.left}
              y={0}
              width={chartW}
              height={height}
              fill="transparent"
            />
          </Svg>

          {/* ── Animated overlay — driven by UI thread shared values ── */}

          {/* Grip pill (above chart area) */}
          <Animated.View
            style={[
              styles.gripPill,
              { top: PAD.top - GRIP_H - 5, backgroundColor: primary },
              gripStyle,
            ]}
          >
            {[-4, 0, 4].map((offset) => (
              <View key={offset} style={styles.gripBar} />
            ))}
          </Animated.View>

          {/* Scrubber vertical rule */}
          <Animated.View
            style={[
              styles.scrubLine,
              { top: PAD.top, height: chartH, backgroundColor: primary },
              scrubLineStyle,
            ]}
          />

          {/* Active dot — outer ring */}
          <Animated.View
            style={[
              styles.dotOuter,
              { backgroundColor: theme.surface, borderColor: primary },
              dotOuterStyle,
            ]}
          />

          {/* Active dot — inner fill */}
          <Animated.View
            style={[
              styles.dotInner,
              { backgroundColor: primary },
              dotInnerStyle,
            ]}
          />
        </View>
      </GestureDetector>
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
  title: { fontSize: 15, fontWeight: "600" },
  dragHint: { flexDirection: "row", alignItems: "center", gap: 4 },
  hintText: { fontSize: 11 },
  valueRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
    marginBottom: Spacing.xs,
  },
  yearBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: BorderRadius.full,
  },
  yearText: { fontSize: 12, fontWeight: "700" },
  valueText: { fontSize: 22, fontWeight: "700", letterSpacing: -0.5 },
  changePill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 2,
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: 20,
  },
  changeText: { fontSize: 12, fontWeight: "600" },
  // Overlay elements — absolutely positioned within the chart View
  gripPill: {
    position: "absolute",
    left: 0,
    width: GRIP_W,
    height: GRIP_H,
    borderRadius: GRIP_R,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
  },
  gripBar: {
    width: 1.5,
    height: GRIP_H - 6,
    backgroundColor: "rgba(255,255,255,0.75)",
    borderRadius: 1,
  },
  scrubLine: {
    position: "absolute",
    left: 0,
    width: 1.5,
    borderRadius: 1,
    opacity: 0.8,
  },
  dotOuter: {
    position: "absolute",
    left: 0,
    top: 0,
    width: DOT_R * 2,
    height: DOT_R * 2,
    borderRadius: DOT_R,
    borderWidth: 2.5,
  },
  dotInner: {
    position: "absolute",
    left: 0,
    top: 0,
    width: DOT_INNER * 2,
    height: DOT_INNER * 2,
    borderRadius: DOT_INNER,
  },
});
