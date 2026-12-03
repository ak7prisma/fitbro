import { router } from 'expo-router';
import { CircleCheck, MessageSquareText } from 'lucide-react-native';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { formatIndonesianDate, formatWeekRange } from '@/core/utils/date';
import { AnalyticsSection } from '@/features/home/components/analytics-section';
import { NutritionCard } from '@/features/home/components/nutrition-card';
import { ScheduleCard } from '@/features/home/components/schedule-card';
import { HOME_SAMPLE } from '@/features/home/home.sample';
import { Tone } from '@/theme/tokens';

export default function TodayScreen() {
  const insets = useSafeAreaInsets();
  const today = new Date();

  return (
    <View className="flex-1 bg-background">
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingTop: insets.top + 16,
          paddingBottom: 148,
          paddingHorizontal: 16,
        }}>
        <View className="flex-row items-start justify-between">
          <View>
            <Text className="text-2xl font-bold tracking-tight text-foreground">Hari ini</Text>
            <Text className="mt-1 text-sm text-muted-foreground">
              {formatIndonesianDate(today)}
            </Text>
          </View>
          <View className="flex-row items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1.5">
            <CircleCheck size={14} color={Tone.workout} strokeWidth={2} />
            <Text className="text-xs font-medium text-muted-foreground">Tersinkron</Text>
          </View>
        </View>

        <ScheduleCard schedule={HOME_SAMPLE.schedule} />
        <NutritionCard nutrition={HOME_SAMPLE.nutrition} />
        <AnalyticsSection
          volume={HOME_SAMPLE.volume}
          weight={HOME_SAMPLE.weight}
          nutrition={HOME_SAMPLE.nutrition}
          latestPr={HOME_SAMPLE.latestPr}
          weekLabel={formatWeekRange(today)}
        />
      </ScrollView>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Buka FitBro AI"
        onPress={() => router.push('/ai')}
        style={{
          bottom: insets.bottom + 92,
          right: 20,
          experimental_backgroundImage: 'linear-gradient(135deg, #6D28D9, #A78BFA)',
          shadowColor: '#6D28D9',
          shadowOpacity: 0.45,
          shadowRadius: 16,
          shadowOffset: { width: 0, height: 8 },
          elevation: 12,
        }}
        className="absolute h-14 w-14 items-center justify-center rounded-full active:opacity-80">
        <MessageSquareText size={22} color="#FFFFFF" strokeWidth={2} />
      </Pressable>
    </View>
  );
}
