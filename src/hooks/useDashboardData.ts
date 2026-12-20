import { useCallback, useEffect, useState } from 'react';
import {
  loadDashboardSnapshot,
  type DashboardSnapshot,
} from '../services/dashboardService';
import { getLocalDateString } from '../utils/date';

interface UseDashboardDataState {
  data: DashboardSnapshot | null;
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
}

const EMPTY_SNAPSHOT = (date: string): DashboardSnapshot => ({
  stats: {
    date,
    totalMembers: 0,
    totalGroups: 0,
    activeMembers: 0,
    checkedInCount: 0,
    checkedOutCount: 0,
    notCheckedInCount: 0,
    attendancePercentage: 0,
  },
  recentActivities: [],
  groupSummaries: [],
});

export function useDashboardData(targetDate?: string): UseDashboardDataState {
  const effectiveDate = targetDate ?? getLocalDateString();
  const [data, setData] = useState<DashboardSnapshot | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const snapshot = await loadDashboardSnapshot(effectiveDate);
      setData(snapshot);
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : 'Terjadi kendala saat memuat statistik dari database lokal.';
      setError(message);
      setData(EMPTY_SNAPSHOT(effectiveDate));
    } finally {
      setLoading(false);
    }
  }, [effectiveDate]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  return { data, loading, error, refresh };
}
