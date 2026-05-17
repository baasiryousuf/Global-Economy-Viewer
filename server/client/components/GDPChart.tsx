import React, { useState, useRef, useCallback, useMemo } from "react";
import { StyleSheet, View, Dimensions, PanResponder } from "react-native";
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
  withTiming,
  Easing,
  useAnimatedStyle,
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
const GRIP_W = 22;
const GRIP_R = 5;

export function GDPChart({ data, title = "GDP History" }: GDPChartProps) {
  const { theme, isDark } = useTheme();
  const colors = isDark ? Colors.dark : Colors.light;

  const [selectedIndex, setSelectedIndex] = useState(data.length - 1);
  const displayProgress = useSharedValue(1);

  // ── Geometry — all memoised so re-renders from selectedIndex don't recompute ──
  const { width, height, chartW, chartH, xScale, yScale, linePath, areaPath, labelStep } =
    useMemo(() => {
      const screenWidth = Dimensions.get("window").width;
      const w = screenWidth - Spacing.lg * 4;
      const h = 190;
      const cW = w - PAD.left - PAD.right;
      const cH = h - PAD.top - PAD.bottom;

      const values = data.map((d) => d.value);
      const minV = Math.min(...values) * 0.88;
      const maxV = Math.max(...values) * 1.08;

      const xs = (i: number) => PAD.left + (i / (data.length - 1)) * cW;
      const ys = (v: number) =>
        PAD.top + cH - ((v - minV) / (maxV - minV)) * cH;

      const lp = data
        .map((d, i) => `${i === 0 ? "M" : "L"} ${xs(i).toFixed(1)} ${ys(d.value).toFixed(1)}`)
        .join(" ");

      const ap =
        `${lp}` +
        ` L ${xs(data.length - 1).toFixed(1)} ${(PAD.top + cH).toFixed(1)}` +
        ` L ${PAD.left.toFixed(1)} ${(PAD.top + cH).toFixed(1)} Z`;

      return {
        width: w,
        height: h,
        chartW: cW,
        chartH: cH,
        xScale: xs,
        yScale: ys,
        linePath: lp,
        areaPath: ap,
        labelStep: Math.ceil(data.length / 7),
      };
    }, [data]);

  // Grid values — memoised separately (depends only on data)
  const gridRows = useMemo(() => {
    const values = data.map((d) => d.value);
    const minV = Math.min(...values) * 0.88;
    const maxV = Math.max(...values) * 1.08;
    return [0, 0.5, 1].map((ratio) => ({
      y: PAD.top + chartH * (1 - ratio),
      v: minV + (maxV - minV) * ratio,
    }));
  }, [data, chartH]);

  // Selected-point derived values — cheap, runs when selectedIndex changes
  const selectedPoint = data[selectedIndex];
  const prevPoint = selectedIndex > 0 ? data[selectedIndex - 1] : null;
  const yoyChange = prevPoint
    ? ((selectedPoint.value - prevPoint.value) / prevPoint.value) * 100
    : null;

  const selX = xScale(selectedIndex);
  const selY = yScale(selectedPoint.value);
  const gripX = selX - GRIP_W / 2;
  const gripY = PAD.top - GRIP_H - 4;

  const primary = colors.primary;
  const gridColor = theme.border;
  const labelColor = colors.textSecondary;

  // ── Touch scrubbing ───────────────────────────────────────────────────────
  // Use a ref so the PanResponder (created once) always calls the latest version
  const handleTouchRef = useRef<(x: number) => void>(() => {});
  handleTouchRef.current = useCallback(
    (nativeX: number) => {
      const fraction = Math.max(0, Math.min(1, (nativeX - PAD.left) / chartW));
      const index = Math.round(fraction * (data.length - 1));
      setSelectedIndex(index);
      displayProgress.value = 0;
      displayProgress.value = withTiming(1, {
        duration: 180,
        easing: Easing.out(Easing.quad),
      });
    },
    [chartW, data.length, displayProgress]
  );

  // PanResponder created once — reads handleTouchRef so closure is never stale
  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: (_e, gs) =>
        Math.abs(gs.dx) > Math.abs(gs.dy) + 2,
      onPanResponderGrant: (e) => handleTouchRef.current(e.nativeEvent.locationX),
      onPanResponderMove: (e) => handleTouchRef.current(e.nativeEvent.locationX),
    })
  ).current;

  // ── Animated value badge ──────────────────────────────────────────────────
  const valueStyle = useAnimatedStyle(() => ({
    opacity: interpolate(displayProgress.value, [0, 0.5, 1], [0.35, 1, 1]),
    transform: [{ translateY: interpolate(displayProgress.value, [0, 1], [6, 0]) }],
  }));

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

      {/* Chart */}
      <View {...panResponder.panHandlers} style={{ width, height }}>
        <Svg width={width} height={height}>
          <Defs>
            <LinearGradient id="areaGrad" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor={primary} stopOpacity={0.22} />
              <Stop offset="1" stopColor={primary} stopOpacity={0.01} />
            </LinearGradient>
          </Defs>

          {/* Grid lines */}
          {gridRows.map(({ y, v }, i) => (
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
          ))}

          {/* Area + line — static paths, never recomputed on scrub */}
          <Path d={areaPath} fill="url(#areaGrad)" />
          <Path
            d={linePath}
            stroke={primary} strokeWidth={2}
            fill="none" strokeLinecap="round" strokeLinejoin="round"
          />

          {/* Scrubber: dotted vertical rule */}
          <Line
            x1={selX} y1={PAD.top}
            x2={selX} y2={PAD.top + chartH}
            stroke={primary} strokeWidth={1.5}
            strokeDasharray="3,4" opacity={0.75}
          />

          {/* Grip pill */}
          <Rect
            x={gripX} y={gripY}
            width={GRIP_W} height={GRIP_H}
            rx={GRIP_R} ry={GRIP_R}
            fill={primary}
          />
          {[-4, 0, 4].map((dx) => (
            <Line
              key={dx}
              x1={selX + dx} y1={gripY + 3}
              x2={selX + dx} y2={gripY + GRIP_H - 3}
              stroke="#fff" strokeWidth={1.2} opacity={0.7}
            />
          ))}

          {/* Scrubber dot */}
          <Circle cx={selX} cy={selY} r={7}
            fill={theme.surface} stroke={primary} strokeWidth={2.5} />
          <Circle cx={selX} cy={selY} r={3.5} fill={primary} />

          {/* Dim dots for non-selected years */}
          {data.map((d, i) =>
            i === selectedIndex ? null : (
              <Circle
                key={d.year}
                cx={xScale(i)} cy={yScale(d.value)}
                r={2.5}
                fill={theme.backgroundDefault}
                stroke={primary} strokeWidth={1.2} opacity={0.4}
              />
            )
          )}

          {/* X-axis labels (sampled) */}
          {data.map((d, i) => {
            const isSel = i === selectedIndex;
            if (!isSel && i % labelStep !== 0 && i !== 0 && i !== data.length - 1) return null;
            return (
              <SvgText
                key={d.year}
                x={xScale(i)} y={height - 6}
                fontSize={isSel ? 11 : 9}
                fontWeight={isSel ? "700" : "400"}
                fill={isSel ? primary : labelColor}
                textAnchor="middle"
              >
                {d.year}
              </SvgText>
            );
          })}

          {/* Transparent full-chart hit area */}
          <Rect x={PAD.left} y={0} width={chartW} height={height} fill="transparent" />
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
});
