import { View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

/** Cross-platform Google "G" emblem inside a circular white badge. */
export function GoogleBadgeIcon({ size = 22 }: { size?: number }) {
  const iconSize = Math.round(size * 0.68);
  return (
    <View
      style={{ width: size, height: size }}
      className="items-center justify-center rounded-full bg-white">
      <Svg width={iconSize} height={iconSize} viewBox="0 0 24 24" fill="none">
        <Path
          d="M21.35 11.1H12.18V14.9H17.61C17.07 17.08 14.98 18.39 12.2 18.39C8.92 18.39 6.27 15.74 6.27 12.46C6.27 9.18 8.92 6.53 12.2 6.53C13.72 6.53 15.05 7.09 16.09 8.01L18.92 5.18C17.16 3.55 14.82 2.55 12.2 2.55C6.73 2.55 2.29 6.99 2.29 12.46C2.29 17.93 6.73 22.37 12.2 22.37C17.91 22.37 21.71 18.35 21.71 12.69C21.71 12.06 21.58 11.53 21.35 11.1Z"
          fill="#0B0A10"
        />
      </Svg>
    </View>
  );
}
