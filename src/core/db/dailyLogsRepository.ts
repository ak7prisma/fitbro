import { powersync } from '@/core/db/powersync';
import { DAILY_LOGS_TABLE } from '@/core/db/schema';
import { generateUuid } from '@/core/utils/uuid';

export type DailyLogStatus = 'empty' | 'draft' | 'completed';
export type DailyLogModule = 'body' | 'nutrition' | 'gym' | 'posture' | 'recovery';

export type DailyLogRow = {
  id: string;
  user_id: string;
  local_date: string;
  body_status: DailyLogStatus;
  nutrition_status: DailyLogStatus;
  gym_status: DailyLogStatus;
  posture_status: DailyLogStatus;
  recovery_status: DailyLogStatus;
  created_at: string;
  updated_at: string;
};

const MODULE_COLUMN_MAP: Record<DailyLogModule, { statusCol: string; updatedCol: string }> = {
  body: { statusCol: 'body_status', updatedCol: 'body_updated_at' },
  nutrition: { statusCol: 'nutrition_status', updatedCol: 'nutrition_updated_at' },
  gym: { statusCol: 'gym_status', updatedCol: 'gym_updated_at' },
  posture: { statusCol: 'posture_status', updatedCol: 'posture_updated_at' },
  recovery: { statusCol: 'recovery_status', updatedCol: 'recovery_updated_at' },
};

export const dailyLogsRepository = {
  async getByDate(userId: string, localDate: string): Promise<DailyLogRow | null> {
    const result = await powersync.getOptional<DailyLogRow>(
      `SELECT * FROM ${DAILY_LOGS_TABLE} WHERE user_id = ? AND local_date = ? AND deleted_at IS NULL`,
      [userId, localDate]
    );
    return result ?? null;
  },

  async ensureDailyLog(userId: string, localDate: string): Promise<string> {
    const existing = await this.getByDate(userId, localDate);
    if (existing) return existing.id;

    const id = generateUuid();
    const now = new Date().toISOString();
    await powersync.execute(
      `INSERT INTO ${DAILY_LOGS_TABLE} (
        id, user_id, local_date, 
        body_status, nutrition_status, gym_status, 
        posture_status, recovery_status, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [id, userId, localDate, 'empty', 'empty', 'empty', 'empty', 'empty', now, now]
    );
    return id;
  },

  async updateModuleStatus(id: string, module: DailyLogModule, status: DailyLogStatus) {
    const now = new Date().toISOString();
    const { statusCol, updatedCol } = MODULE_COLUMN_MAP[module];

    await powersync.execute(
      `UPDATE ${DAILY_LOGS_TABLE} SET ${statusCol} = ?, ${updatedCol} = ?, updated_at = ? WHERE id = ?`,
      [status, now, now, id]
    );
  },
};
