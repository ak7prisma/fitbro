/// <reference types="jest" />
import {
  computeEquipmentCounts,
  computeMuscleCounts,
  filterLibraryItems,
  getVisiblePages,
} from '../libraryFilter';
import type { ExerciseLibraryItem } from '../../workout.sample';

const SAMPLE_ITEMS: ExerciseLibraryItem[] = [
  {
    id: '1',
    name: 'Incline Dumbbell Press',
    primaryMuscle: 'Upper chest',
    secondaryMuscles: ['Triceps'],
    equipment: 'Dumbbell',
    availableAtHomeGym: true,
    lastWeightKg: 26,
    lastReps: 10,
  },
  {
    id: '2',
    name: 'Flat Barbell Bench Press',
    primaryMuscle: 'Mid chest',
    secondaryMuscles: ['Triceps'],
    equipment: 'Barbell',
    availableAtHomeGym: true,
    lastWeightKg: 70,
    lastReps: 8,
  },
  {
    id: '3',
    name: 'Lat Pulldown',
    primaryMuscle: 'Lats',
    secondaryMuscles: ['Biceps'],
    equipment: 'Cable',
    availableAtHomeGym: true,
    lastWeightKg: 55,
    lastReps: 12,
  },
];

describe('Exercise library filter and pagination helpers', () => {
  it('filters items by muscle, equipment, and search query', () => {
    expect(filterLibraryItems(SAMPLE_ITEMS, '', 'Semua', 'Semua alat')).toHaveLength(3);
    expect(filterLibraryItems(SAMPLE_ITEMS, 'incline', 'Semua', 'Semua alat')).toHaveLength(1);
    expect(filterLibraryItems(SAMPLE_ITEMS, '', 'Upper chest', 'Barbell')).toHaveLength(0);
    expect(filterLibraryItems(SAMPLE_ITEMS, '', 'Lats', 'Cable')).toHaveLength(1);
  });

  it('computes dynamic muscle and equipment counts cleanly', () => {
    const mCounts = computeMuscleCounts(SAMPLE_ITEMS, 'Dumbbell');
    expect(mCounts.get('Semua')).toBe(1);
    expect(mCounts.get('Upper chest')).toBe(1);
    expect(mCounts.get('Lats')).toBeUndefined();

    const eCounts = computeEquipmentCounts(SAMPLE_ITEMS, 'Mid chest');
    expect(eCounts.get('Semua alat')).toBe(1);
    expect(eCounts.get('Barbell')).toBe(1);
  });

  it('builds compact pagination tokens with ellipsis when totalPages exceeds 5', () => {
    expect(getVisiblePages(1, 3)).toEqual([1, 2, 3]);
    expect(getVisiblePages(2, 8)).toEqual([1, 2, 3, 'ellipsis-right', 8]);
    expect(getVisiblePages(5, 8)).toEqual([1, 'ellipsis-left', 5, 'ellipsis-right', 8]);
    expect(getVisiblePages(7, 8)).toEqual([1, 'ellipsis-left', 6, 7, 8]);
  });
});
