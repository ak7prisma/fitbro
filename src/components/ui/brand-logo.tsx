import { Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { Tone } from '@/theme/tokens';

/** FitBro emblem badge + stylized wordmark used on auth and brand surfaces. */
export function BrandLogo() {
  return (
    <View className="flex-row items-center gap-3">
      <View className="h-11 w-11 items-center justify-center rounded-xl bg-primary">
        <Svg width={24} height={24} viewBox="0 0 24 24" fill="none">
          <Path
            d="M4.5 6.5H13.5L12.6 9.6H7.8L7.2 11.4H11.6L10.7 14.3H6.3L5.1 18H1.8L4.5 6.5Z"
            fill={Tone.white}
          />
          <Path
            d="M14.4 6.5H19.4C21.5 6.5 22.6 7.6 22.1 9.5C21.8 10.7 21 11.4 19.9 11.8C20.9 12.2 21.3 13.2 21 14.5C20.5 16.7 18.8 18 16.2 18H11.6L14.4 6.5ZM16.3 10.9H18.1C18.8 10.9 19.2 10.5 19.3 10C19.4 9.4 19.1 9.1 18.4 9.1H16.8L16.3 10.9ZM15.1 15.4H16.9C17.7 15.4 18.1 15 18.3 14.4C18.4 13.7 18.1 13.3 17.3 13.3H15.6L15.1 15.4Z"
            fill={Tone.white}
          />
        </Svg>
      </View>
      <Text className="text-2xl tracking-tight text-foreground">
        <Text className="font-extrabold italic">FIT</Text>
        <Text className="font-normal italic">Bro</Text>
      </Text>
    </View>
  );
}
