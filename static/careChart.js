import React from 'react';
import { View } from 'react-native';
import Svg, { Path, Line, Circle, Defs, LinearGradient, Stop } from 'react-native-svg';
import { useStyles, useThemeColors } from './settingsStore';

// Compact soil-moisture-over-time chart for the Details screen. Draws in a
// fixed 320×128 viewBox and scales to the card width. The moisture line is an
// area chart; days the plant was watered get a ringed marker; a dashed red
// rule marks the "getting dry" threshold. Data comes from
// static/careHistory.js (deterministic demo series — no live sensors yet).

const W = 320;
const H = 128;
const PAD = { top: 10, right: 8, bottom: 8, left: 8 };

const DRY_THRESHOLD = 30;

export function CareHistoryChart({ points }) {
  const c = useThemeColors();
  const styles = useStyles();

  const innerW = W - PAD.left - PAD.right;
  const innerH = H - PAD.top - PAD.bottom;
  const n = points.length;

  const x = i => PAD.left + (n <= 1 ? innerW / 2 : (i / (n - 1)) * innerW);
  const y = v => PAD.top + (1 - v / 100) * innerH;

  const line = points
    .map((p, i) => `${i === 0 ? 'M' : 'L'}${x(i).toFixed(1)},${y(p.moisture).toFixed(1)}`)
    .join(' ');
  const area = `${line} L${x(n - 1).toFixed(1)},${y(0).toFixed(1)} L${x(0).toFixed(1)},${y(0).toFixed(1)} Z`;

  return (
    <View style={styles.careChartWrap}>
      <Svg width="100%" height={H} viewBox={`0 0 ${W} ${H}`}>
        <Defs>
          <LinearGradient id="careFill" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={c.accent} stopOpacity="0.3" />
            <Stop offset="1" stopColor={c.accent} stopOpacity="0" />
          </LinearGradient>
        </Defs>

        {[25, 50, 75].map(v => (
          <Line
            key={v}
            x1={PAD.left}
            y1={y(v)}
            x2={W - PAD.right}
            y2={y(v)}
            stroke={c.divider}
            strokeWidth="1"
          />
        ))}

        <Line
          x1={PAD.left}
          y1={y(DRY_THRESHOLD)}
          x2={W - PAD.right}
          y2={y(DRY_THRESHOLD)}
          stroke={c.danger}
          strokeWidth="1"
          strokeDasharray="4 3"
          opacity={0.55}
        />

        <Path d={area} fill="url(#careFill)" />
        <Path
          d={line}
          fill="none"
          stroke={c.accent}
          strokeWidth="2.5"
          strokeLinejoin="round"
          strokeLinecap="round"
        />

        {points.map((p, i) =>
          p.watered ? (
            <Circle
              key={i}
              cx={x(i)}
              cy={y(p.moisture)}
              r="3.6"
              fill={c.surfaceSolid}
              stroke={c.accentDark}
              strokeWidth="2"
            />
          ) : null
        )}
      </Svg>
    </View>
  );
}
