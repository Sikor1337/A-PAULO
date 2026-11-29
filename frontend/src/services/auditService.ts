import axiosClient from '@/lib/api';
import type { AuditEvent, InfoHistoryEntry } from '@/types';

export const auditService = {
  async listHistory(path: string): Promise<AuditEvent[]> {
    const response = await axiosClient.get<AuditEvent[]>(path);
    return response.data;
  },

  async listInfoHistory(path: string): Promise<InfoHistoryEntry[]> {
    const response = await axiosClient.get<InfoHistoryEntry[]>(path);
    return response.data;
  },
};
