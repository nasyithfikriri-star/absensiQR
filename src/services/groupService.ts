import {
  getAllGroups,
  getAllMembers,
  promisifyRequest,
  STORES,
  withTransaction,
} from '../database/db';
import type {
  CreateGroupInput,
  Group,
  GroupWithCount,
  Member,
  UpdateGroupInput,
} from '../types';
import { generateId } from '../utils/id';

export async function listGroups(): Promise<Group[]> {
  const groups = await getAllGroups();
  return groups.sort((a, b) => a.name.localeCompare(b.name, 'id-ID'));
}

export async function listGroupsWithCounts(): Promise<GroupWithCount[]> {
  const [groups, members] = await Promise.all([getAllGroups(), getAllMembers()]);

  const countMap = new Map<string, { total: number; active: number }>();
  for (const member of members) {
    const current = countMap.get(member.groupId) ?? { total: 0, active: 0 };
    current.total += 1;
    if (member.status === 'active') {
      current.active += 1;
    }
    countMap.set(member.groupId, current);
  }

  return groups
    .map((group) => {
      const counts = countMap.get(group.id) ?? { total: 0, active: 0 };
      return {
        ...group,
        memberCount: counts.total,
        activeCount: counts.active,
      };
    })
    .sort((a, b) => a.name.localeCompare(b.name, 'id-ID'));
}

export async function getMembersByGroupId(groupId: string): Promise<Member[]> {
  const members = await getAllMembers();
  return members
    .filter((member) => member.groupId === groupId)
    .sort((a, b) => a.fullName.localeCompare(b.fullName, 'id-ID'));
}

export async function createGroup(input: CreateGroupInput): Promise<Group> {
  const name = input.name.trim();
  const description = input.description?.trim() ?? '';

  if (!name) {
    throw new Error('Nama kelompok wajib diisi.');
  }
  if (name.length < 2) {
    throw new Error('Nama kelompok minimal 2 karakter.');
  }

  const existingGroups = await getAllGroups();
  const duplicate = existingGroups.some(
    (group) => group.name.trim().toLowerCase() === name.toLowerCase()
  );
  if (duplicate) {
    throw new Error(`Kelompok dengan nama "${name}" sudah ada.`);
  }

  const now = new Date().toISOString();
  const group: Group = {
    id: generateId('grp'),
    name,
    description: description || undefined,
    createdAt: now,
    updatedAt: now,
  };

  await withTransaction(STORES.GROUPS, 'readwrite', async (tx) => {
    await promisifyRequest(tx.objectStore(STORES.GROUPS).add(group));
  });

  return group;
}

export async function updateGroup(input: UpdateGroupInput): Promise<Group> {
  const name = input.name.trim();
  const description = input.description?.trim() ?? '';

  if (!name) {
    throw new Error('Nama kelompok wajib diisi.');
  }
  if (name.length < 2) {
    throw new Error('Nama kelompok minimal 2 karakter.');
  }

  return withTransaction(STORES.GROUPS, 'readwrite', async (tx) => {
    const store = tx.objectStore(STORES.GROUPS);
    const existing = (await promisifyRequest(store.get(input.id))) as Group | undefined;
    if (!existing) {
      throw new Error('Kelompok tidak ditemukan.');
    }

    const allGroups = (await promisifyRequest(store.getAll())) as Group[];
    const duplicate = allGroups.some(
      (group) =>
        group.id !== input.id && group.name.trim().toLowerCase() === name.toLowerCase()
    );
    if (duplicate) {
      throw new Error(`Kelompok dengan nama "${name}" sudah digunakan.`);
    }

    const updated: Group = {
      ...existing,
      name,
      description: description || undefined,
      updatedAt: new Date().toISOString(),
    };

    await promisifyRequest(store.put(updated));
    return updated;
  });
}

/**
 * Menghapus kelompok secara aman dalam satu transaksi atomik.
 * Jika kelompok masih memiliki anggota, wajib memindahkan anggota ke targetGroupId.
 */
export async function deleteGroup(
  groupId: string,
  targetGroupId?: string
): Promise<{ movedCount: number }> {
  return withTransaction([STORES.GROUPS, STORES.MEMBERS], 'readwrite', async (tx) => {
    const groupStore = tx.objectStore(STORES.GROUPS);
    const memberStore = tx.objectStore(STORES.MEMBERS);

    const existing = (await promisifyRequest(groupStore.get(groupId))) as Group | undefined;
    if (!existing) {
      throw new Error('Kelompok yang akan dihapus tidak ditemukan.');
    }

    const memberIndex = memberStore.index('groupId');
    const membersInGroup = (await promisifyRequest(
      memberIndex.getAll(IDBKeyRange.only(groupId))
    )) as Member[];

    if (membersInGroup.length > 0) {
      if (!targetGroupId || targetGroupId === groupId) {
        throw new Error(
          `Kelompok "${existing.name}" masih memiliki ${membersInGroup.length} anggota. Pilih kelompok tujuan untuk memindahkan anggota terlebih dahulu.`
        );
      }

      const targetGroup = (await promisifyRequest(groupStore.get(targetGroupId))) as
        | Group
        | undefined;
      if (!targetGroup) {
        throw new Error('Kelompok tujuan pemindahan tidak ditemukan.');
      }

      const now = new Date().toISOString();
      for (const member of membersInGroup) {
        const updatedMember: Member = {
          ...member,
          groupId: targetGroupId,
          updatedAt: now,
        };
        await promisifyRequest(memberStore.put(updatedMember));
      }
    }

    await promisifyRequest(groupStore.delete(groupId));
    return { movedCount: membersInGroup.length };
  });
}
