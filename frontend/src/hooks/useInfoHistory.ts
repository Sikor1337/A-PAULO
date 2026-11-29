import { useQuery } from '@tanstack/react-query';
import { auditService } from '@/services/auditService';

export const useInfoHistory = (path: string | undefined, enabled: boolean) =>
  useQuery({
    queryKey: ['info-history', path],
    queryFn: () => auditService.listInfoHistory(path as string),
    enabled: enabled && Boolean(path),
  });
