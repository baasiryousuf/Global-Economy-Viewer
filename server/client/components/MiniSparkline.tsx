import React, { useMemo } from "react";
import { View, StyleSheet } from "react-native";
import Svg, { Path, Defs, LinearGradient, Stop } from "react-native-svg";

interface MiniSparklineProps {
  data: number[];
  color: string;
  width?: number;
  height?: number;
  showGradient?: boolean;
}

export function MiniSparkline({
  data,
  color,
  width = 60,
  height = 28,
  showGradient = true,
}: MiniSparklineProps) {
  const { linePath, areaPath } = useMemo(() => {
    if (data.length < 2) return { linePath: "", areaPath: "" };

    const pad = { top: 2, bottom: 2, left: 1, right: 1 };
    const w = width - pad.left - pad.right;
    const h = height - pad.top - pad.bottom;

    const min = Math.min(...data);
    const max = Math.max(...data);
    const range = max - min || 1;

    const xs = (i: number) => pad.left + (i / (data.length - 1)) * w;
    const ys = (v: number) => pad.top + h - ((v - min) / range) * h;

    const lp = data
      .map(
        (v, i) =>
          `${i === 0 ? "M" : "L"} ${xs(i).toFixed(1)} ${ys(v).toFixed(1)}`,
      )
      .join(" ");

    const ap =
      lp +
      ` L ${xs(data.length - 1).toFixed(1)} ${(pad.top + h).toFixed(1)}` +
      ` L ${pad.left.toFixed(1)} ${(pad.top + h).toFixed(1)} Z`;

    return { linePath: lp, areaPath: ap };
  }, [data, width, height]);

  if (data.length < 2) return <View style={{ width, height }} />;

  return (
    <View style={{ width, height }}>
      <Svg width={width} height={height}>
        {showGradient ? (
          <Defs>
            <LinearGradient id={`sg-${color}`} x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor={color} stopOpacity={0.3} />
              <Stop offset="1" stopColor={color} stopOpacity={0.0} />
            </LinearGradient>
          </Defs>
        ) : null}
        {showGradient ? <Path d={areaPath} fill={`url(#sg-${color})`} /> : null}
        <Path
          d={linePath}
          stroke={color}
          strokeWidth={1.5}
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </Svg>
    </View>
  );
}
