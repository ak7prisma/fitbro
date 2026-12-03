import { ChevronLeft, ChevronRight } from 'lucide-react-native';
import { Pressable, Text, View } from 'react-native';

import { cn } from '@/lib/utils';
import { Tone } from '@/theme/tokens';

import { getVisiblePages } from '../services/libraryFilter';

type LibraryPaginationProps = {
  currentPage: number;
  totalPages: number;
  rangeStart: number;
  rangeEnd: number;
  totalItems: number;
  onPageChange: (page: number) => void;
};

export function LibraryPagination({
  currentPage,
  totalPages,
  rangeStart,
  rangeEnd,
  totalItems,
  onPageChange,
}: LibraryPaginationProps) {
  const visiblePages = getVisiblePages(currentPage, totalPages);

  return (
    <View className="mt-3 flex-row items-center justify-between gap-2 rounded-2xl border border-border bg-card px-3 py-2">
      <Text className="text-xs text-muted-foreground">
        {rangeStart}-{rangeEnd} dari {totalItems}
      </Text>

      <View className="flex-row items-center gap-1">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Halaman sebelumnya"
          accessibilityState={{ disabled: currentPage <= 1 }}
          disabled={currentPage <= 1}
          onPress={() => onPageChange(Math.max(1, currentPage - 1))}
          className={cn(
            'h-11 w-11 items-center justify-center rounded-xl border border-border bg-background/60',
            currentPage <= 1 ? 'opacity-40' : 'active:opacity-80'
          )}>
          <ChevronLeft size={16} color={Tone.foreground} strokeWidth={2} />
        </Pressable>

        {visiblePages.map((token) => {
          if (typeof token !== 'number') {
            return (
              <View key={token} className="h-11 w-7 items-center justify-center">
                <Text className="text-xs text-muted-foreground">...</Text>
              </View>
            );
          }

          const active = token === currentPage;
          return (
            <Pressable
              key={token}
              accessibilityRole="button"
              accessibilityLabel={`Halaman ${token}`}
              accessibilityState={{ selected: active }}
              onPress={() => onPageChange(token)}
              className={cn(
                'h-11 min-w-[36px] items-center justify-center rounded-xl border px-2 active:opacity-80',
                active ? 'border-primary bg-primary' : 'border-border bg-background/60'
              )}>
              <Text
                className={cn(
                  'text-xs font-semibold tabular-nums',
                  active ? 'text-primary-foreground' : 'text-foreground'
                )}>
                {token}
              </Text>
            </Pressable>
          );
        })}

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Halaman berikutnya"
          accessibilityState={{ disabled: currentPage >= totalPages }}
          disabled={currentPage >= totalPages}
          onPress={() => onPageChange(Math.min(totalPages, currentPage + 1))}
          className={cn(
            'h-11 w-11 items-center justify-center rounded-xl border border-border bg-background/60',
            currentPage >= totalPages ? 'opacity-40' : 'active:opacity-80'
          )}>
          <ChevronRight size={16} color={Tone.foreground} strokeWidth={2} />
        </Pressable>
      </View>
    </View>
  );
}
