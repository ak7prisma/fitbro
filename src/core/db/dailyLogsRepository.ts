import { powersync } from '@/core/db/powersync';
import { DAILY_LOGS_TABLE } from '@/core/db/schema';
import { generateUuid } from '@/core/utils/uuid';

export type DailyLogStatus = 'empty' | 'draft' | 'completed';

export const dailyLogsRepository = {
  async getByDate(userId: string, localDate: string) {
    const result = await powersync.get<any>(
      `SELECT * FROM ${DAILY_LOGS_TABLE} WHERE user_id = ? AND local_date = ? AND deleted_at IS NULL`,
      [userId, localDate]
    );
    return result || null;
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

  async updateModuleStatus(
    id: string,
    module: 'body' | 'nutrition' | 'gym' | 'posture' | 'recovery',
    status: DailyLogStatus
  ) {
    const now = new Date().toISOString();
    const column = `${module}_status`;
    const updatedColumn = `${module}_updated_at`;

    await powersync.execute(
      `UPDATE ${DAILY_LOGS_TABLE} SET ${column} = ?, ${updatedColumn} = ?, updated_at = ? WHERE id = ?`,
      [status, now, now, id]
    );
  }
};
