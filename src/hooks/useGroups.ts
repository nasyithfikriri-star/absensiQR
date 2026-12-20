import { useCallback, useEffect, useState } from 'react';
import {
  createGroup as createGroupService,
  deleteGroup as deleteGroupService,
  listGroupsWithCounts,
  updateGroup as updateGroupService,
} from '../services/groupService';
import type { CreateGroupInput, GroupWithCount, UpdateGroupInput } from '../types';

export function useGroups() {
  const [groups, setGroups] = useState<GroupWithCount[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const rows = await listGroupsWithCounts();
      setGroups(rows);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Gagal memuat daftar kelompok dari IndexedDB.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const createGroup = useCallback(
    async (input: CreateGroupInput) => {
      const created = await createGroupService(input);
      await refresh();
      return created;
    },
    [refresh]
  );

  const updateGroup = useCallback(
    async (input: UpdateGroupInput) => {
      const updated = await updateGroupService(input);
      await refresh();
      return updated;
    },
    [refresh]
  );

  const deleteGroup = useCallback(
    async (groupId: string, targetGroupId?: string) => {
      const result = await deleteGroupService(groupId, targetGroupId);
      await refresh();
      return result;
    },
    [refresh]
  );

  return {
    groups,
    loading,
    error,
    refresh,
    createGroup,
    updateGroup,
    deleteGroup,
  };
}
