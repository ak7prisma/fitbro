import type {
  EquipmentFilter,
  ExerciseLibraryItem,
  MuscleGroupFilter,
} from '../workout.sample';

export type PageToken = number | 'ellipsis-left' | 'ellipsis-right';

export const EXERCISE_PAGE_SIZE = 6;

/** Filter exercise library items by search query, primary muscle, and equipment. */
export function filterLibraryItems(
  items: ExerciseLibraryItem[],
  query: string,
  muscleFilter: MuscleGroupFilter,
  equipmentFilter: EquipmentFilter
): ExerciseLibraryItem[] {
  const normalizedQuery = query.trim().toLowerCase();
  return items.filter((item) => {
    if (muscleFilter !== 'Semua' && item.primaryMuscle !== muscleFilter) {
      return false;
    }
    if (equipmentFilter !== 'Semua alat' && item.equipment !== equipmentFilter) {
      return false;
    }
    if (normalizedQuery.length > 0) {
      const haystack = `${item.name} ${item.primaryMuscle} ${item.equipment}`.toLowerCase();
      return haystack.includes(normalizedQuery);
    }
    return true;
  });
}

/** Count available items per muscle group given an active equipment filter. */
export function computeMuscleCounts(
  items: ExerciseLibraryItem[],
  equipmentFilter: EquipmentFilter
): Map<MuscleGroupFilter, number> {
  const counts = new Map<MuscleGroupFilter, number>();
  let total = 0;
  for (const item of items) {
    if (equipmentFilter !== 'Semua alat' && item.equipment !== equipmentFilter) continue;
    total += 1;
    counts.set(item.primaryMuscle, (counts.get(item.primaryMuscle) ?? 0) + 1);
  }
  counts.set('Semua', total);
  return counts;
}

/** Count available items per equipment given an active muscle filter. */
export function computeEquipmentCounts(
  items: ExerciseLibraryItem[],
  muscleFilter: MuscleGroupFilter
): Map<EquipmentFilter, number> {
  const counts = new Map<EquipmentFilter, number>();
  let total = 0;
  for (const item of items) {
    if (muscleFilter !== 'Semua' && item.primaryMuscle !== muscleFilter) continue;
    total += 1;
    counts.set(item.equipment, (counts.get(item.equipment) ?? 0) + 1);
  }
  counts.set('Semua alat', total);
  return counts;
}

/** Return compact numbered page tokens with ellipsis when pages exceed 5. */
export function getVisiblePages(currentPage: number, totalPages: number): PageToken[] {
  if (totalPages <= 5) {
    return Array.from({ length: totalPages }, (_, idx) => idx + 1);
  }
  if (currentPage <= 3) {
    return [1, 2, 3, 'ellipsis-right', totalPages];
  }
  if (currentPage >= totalPages - 2) {
    return [1, 'ellipsis-left', totalPages - 2, totalPages - 1, totalPages];
  }
  return [1, 'ellipsis-left', currentPage, 'ellipsis-right', totalPages];
}
