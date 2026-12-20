import { useCallback, useEffect, useState } from 'react';
import {
  createMember as createMemberService,
  deleteMember as deleteMemberService,
  listMembers,
  toggleMemberStatus as toggleMemberStatusService,
  updateMember as updateMemberService,
} from '../services/memberService';
import type {
  CreateMemberInput,
  Member,
  MemberStatus,
  UpdateMemberInput,
} from '../types';

export function useMembers() {
  const [members, setMembers] = useState<Member[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const rows = await listMembers();
      setMembers(rows);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Gagal memuat daftar anggota dari IndexedDB.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const createMember = useCallback(
    async (input: CreateMemberInput) => {
      const created = await createMemberService(input);
      await refresh();
      return created;
    },
    [refresh]
  );

  const updateMember = useCallback(
    async (input: UpdateMemberInput) => {
      const updated = await updateMemberService(input);
      await refresh();
      return updated;
    },
    [refresh]
  );

  const setMemberStatus = useCallback(
    async (memberId: string, nextStatus: MemberStatus) => {
      const updated = await toggleMemberStatusService(memberId, nextStatus);
      await refresh();
      return updated;
    },
    [refresh]
  );

  const deleteMember = useCallback(
    async (memberId: string) => {
      await deleteMemberService(memberId);
      await refresh();
    },
    [refresh]
  );

  return {
    members,
    loading,
    error,
    refresh,
    createMember,
    updateMember,
    setMemberStatus,
    deleteMember,
  };
}
