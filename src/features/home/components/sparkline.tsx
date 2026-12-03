import Svg, { Defs, LinearGradient, Path, Stop } from 'react-native-svg';

export type SparklineProps = {
  data: number[];
  width: number;
  height?: number;
  color?: string;
  id?: string;
};

export function Sparkline({
  data,
  width,
  height = 48,
  color = '#A78BFA',
  id = 'sparkline',
}: SparklineProps) {
  if (data.length < 2 || width <= 0) return null;

  const min = Math.min(...data);
  const max = Math.max(...data);
  const span = max - min || 1;
  const stepX = width / (data.length - 1);
  const padding = 4;

  const points = data.map((value, index) => {
    const x = index * stepX;
    const y = height - padding - ((value - min) / span) * (height - padding * 2);
    return [x, y] as const;
  });

  const line = points.map(([x, y], index) => `${index === 0 ? 'M' : 'L'}${x},${y}`).join(' ');
  const area = `${line} L${width},${height} L0,${height} Z`;

  return (
    <Svg width={width} height={height}>
      <Defs>
        <LinearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={color} stopOpacity="0.35" />
          <Stop offset="1" stopColor={color} stopOpacity="0" />
        </LinearGradient>
      </Defs>
      <Path d={area} fill={`url(#${id})`} />
      <Path
        d={line}
        stroke={color}
        strokeWidth={2.5}
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}
