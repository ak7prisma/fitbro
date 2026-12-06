import { powersync } from '@/core/db/powersync';
import { RECOVERY_LOGS_TABLE } from '@/core/db/schema';
import type { RecoveryDayRecord } from '@/core/store/seedData';
import { generateUuid } from '@/core/utils/uuid';

export const recoveryRepository = {
  async getByDate(userId: string, localDate: string): Promise<RecoveryDayRecord | null> {
    const row = await powersync.get<any>(
      `SELECT * FROM ${RECOVERY_LOGS_TABLE} WHERE user_id = ? AND local_date = ? AND deleted_at IS NULL`,
      [userId, localDate]
    );
    if (!row) return null;
    
    return {
      id: row.id,
      sleepMinutes: row.sleep_duration_min,
      sleepQuality: row.sleep_quality,
      energy: row.energy_level,
      fatigue: row.fatigue_level,
      isRestDay: row.is_rest_day === 1,
      notes: row.notes,
    };
  },

  async save(userId: string, dailyLogId: string, localDate: string, data: Partial<RecoveryDayRecord>) {
    const existing = await this.getByDate(userId, localDate);
    const now = new Date().toISOString();

    if (existing) {
      await powersync.execute(
        `UPDATE ${RECOVERY_LOGS_TABLE} SET 
          sleep_duration_min = ?, 
          sleep_quality = ?, 
          energy_level = ?, 
          fatigue_level = ?, 
          is_rest_day = ?, 
          notes = ?, 
          updated_at = ?
        WHERE id = ?`,
        [
          data.sleepMinutes !== undefined ? data.sleepMinutes : existing.sleepMinutes,
          data.sleepQuality !== undefined ? data.sleepQuality : existing.sleepQuality,
          data.energy !== undefined ? data.energy : existing.energy,
          data.fatigue !== undefined ? data.fatigue : existing.fatigue,
          data.isRestDay !== undefined ? (data.isRestDay ? 1 : 0) : (existing.isRestDay ? 1 : 0),
          data.notes !== undefined ? data.notes : existing.notes,
          now,
          existing.id
        ]
      );
    } else {
      const id = generateUuid();
      await powersync.execute(
        `INSERT INTO ${RECOVERY_LOGS_TABLE} (
          id, user_id, daily_log_id, local_date, 
          sleep_duration_min, sleep_quality, energy_level, 
          fatigue_level, is_rest_day, notes, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          id,
          userId,
          dailyLogId,
          localDate,
          data.sleepMinutes ?? null,
          data.sleepQuality ?? null,
          data.energy ?? null,
          data.fatigue ?? null,
          data.isRestDay ? 1 : 0,
          data.notes ?? null,
          now,
          now
        ]
      );
    }
  }
};
