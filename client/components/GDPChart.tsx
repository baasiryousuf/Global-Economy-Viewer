import React from "react";
import { StyleSheet, View, Dimensions } from "react-native";
import Svg, { Rect, Line, Text as SvgText, Path } from "react-native-svg";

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
  
  const width = Dimensions.get("window").width - Spacing.lg * 2;
  const height = 200;
  const padding = { top: 20, right: 20, bottom: 40, left: 60 };
  
  const chartWidth = width - padding.left - padding.right;
  const chartHeight = height - padding.top - padding.bottom;
  
  const values = data.map(d => d.value);
  const minValue = Math.min(...values) * 0.9;
  const maxValue = Math.max(...values) * 1.1;
  
  const xScale = (index: number) => padding.left + (index / (data.length - 1)) * chartWidth;
  const yScale = (value: number) => padding.top + chartHeight - ((value - minValue) / (maxValue - minValue)) * chartHeight;
  
  const linePath = data
    .map((d, i) => `${i === 0 ? "M" : "L"} ${xScale(i)} ${yScale(d.value)}`)
    .join(" ");
  
  const areaPath = `${linePath} L ${xScale(data.length - 1)} ${padding.top + chartHeight} L ${padding.left} ${padding.top + chartHeight} Z`;
  
  const primaryColor = isDark ? Colors.dark.primary : Colors.light.primary;
  const gridColor = isDark ? Colors.dark.border : Colors.light.border;
  const textColor = isDark ? Colors.dark.textSecondary : Colors.light.textSecondary;

  return (
    <View style={[styles.container, { backgroundColor: theme.surface }]}>
      <ThemedText style={styles.title}>{title}</ThemedText>
      <Svg width={width} height={height}>
        {[0, 0.25, 0.5, 0.75, 1].map((ratio, i) => {
          const y = padding.top + chartHeight * (1 - ratio);
          const value = minValue + (maxValue - minValue) * ratio;
          return (
            <React.Fragment key={i}>
              <Line
                x1={padding.left}
                y1={y}
                x2={width - padding.right}
                y2={y}
                stroke={gridColor}
                strokeWidth={1}
                strokeDasharray="4,4"
              />
              <SvgText
                x={padding.left - 8}
                y={y + 4}
                fontSize={10}
                fill={textColor}
                textAnchor="end"
              >
                {formatCurrency(value)}
              </SvgText>
            </React.Fragment>
          );
        })}
        
        <Path
          d={areaPath}
          fill={primaryColor}
          opacity={0.1}
        />
        
        <Path
          d={linePath}
          stroke={primaryColor}
          strokeWidth={3}
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        
        {data.map((d, i) => (
          <React.Fragment key={d.year}>
            <Rect
              x={xScale(i) - 4}
              y={yScale(d.value) - 4}
              width={8}
              height={8}
              rx={4}
              fill={primaryColor}
            />
            <SvgText
              x={xScale(i)}
              y={height - 10}
              fontSize={11}
              fill={textColor}
              textAnchor="middle"
            >
              {d.year}
            </SvgText>
          </React.Fragment>
        ))}
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderRadius: BorderRadius.lg,
    padding: Spacing.lg,
    paddingBottom: Spacing.sm,
  },
  title: {
    fontSize: 16,
    fontWeight: "600",
    marginBottom: Spacing.md,
  },
});
