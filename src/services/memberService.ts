import {
  getAllMembers,
  getRecordById,
  promisifyRequest,
  STORES,
  withTransaction,
} from '../database/db';
import type {
  CreateMemberInput,
  Group,
  Member,
  MemberStatus,
  UpdateMemberInput,
} from '../types';
import { generateId, generateQrToken } from '../utils/id';

function validateMemberFields(input: {
  fullName: string;
  identityNumber: string;
  groupId: string;
  photoDataUrl: string;
}): { fullName: string; identityNumber: string; groupId: string; photoDataUrl: string } {
  const fullName = input.fullName.trim();
  const identityNumber = input.identityNumber.trim();
  const groupId = input.groupId.trim();
  const photoDataUrl = input.photoDataUrl.trim();

  if (!fullName || fullName.length < 2) {
    throw new Error('Nama lengkap wajib diisi (minimal 2 karakter).');
  }
  if (!identityNumber) {
    throw new Error('Nomor identitas / kode anggota wajib diisi.');
  }
  if (!groupId) {
    throw new Error('Kelompok wajib dipilih.');
  }
  if (!photoDataUrl || !photoDataUrl.startsWith('data:image/')) {
    throw new Error('Foto anggota wajib diunggah sebelum data disimpan.');
  }

  return { fullName, identityNumber, groupId, photoDataUrl };
}

async function generateUniqueQrToken(memberStore: IDBObjectStore): Promise<string> {
  const tokenIndex = memberStore.index('qrToken');
  for (let attempt = 0; attempt < 20; attempt += 1) {
    const candidate = generateQrToken();
    const existing = await promisifyRequest(tokenIndex.getKey(candidate));
    if (existing === undefined) {
      return candidate;
    }
  }
  throw new Error('Gagal menghasilkan token QR unik. Silakan coba lagi.');
}

export async function listMembers(): Promise<Member[]> {
  const members = await getAllMembers();
  return members.sort((a, b) => a.fullName.localeCompare(b.fullName, 'id-ID'));
}

export async function getMemberById(id: string): Promise<Member | undefined> {
  return getRecordById<Member>(STORES.MEMBERS, id);
}

export async function createMember(input: CreateMemberInput): Promise<Member> {
  const clean = validateMemberFields(input);

  return withTransaction([STORES.GROUPS, STORES.MEMBERS], 'readwrite', async (tx) => {
    const groupStore = tx.objectStore(STORES.GROUPS);
    const memberStore = tx.objectStore(STORES.MEMBERS);

    const group = (await promisifyRequest(groupStore.get(clean.groupId))) as
      | Group
      | undefined;
    if (!group) {
      throw new Error('Kelompok yang dipilih tidak ditemukan.');
    }

    const existingMembers = (await promisifyRequest(memberStore.getAll())) as Member[];
    const duplicateIdentity = existingMembers.some(
      (m) => m.identityNumber.trim().toLowerCase() === clean.identityNumber.toLowerCase()
    );
    if (duplicateIdentity) {
      throw new Error(
        `Nomor identitas "${clean.identityNumber}" sudah terdaftar pada anggota lain.`
      );
    }

    const qrToken = await generateUniqueQrToken(memberStore);
    const now = new Date().toISOString();

    const member: Member = {
      id: generateId('mbr'),
      fullName: clean.fullName,
      identityNumber: clean.identityNumber,
      groupId: clean.groupId,
      photoDataUrl: clean.photoDataUrl,
      qrToken,
      status: input.status,
      createdAt: now,
      updatedAt: now,
    };

    await promisifyRequest(memberStore.add(member));
    return member;
  });
}

export async function updateMember(input: UpdateMemberInput): Promise<Member> {
  const clean = validateMemberFields(input);

  return withTransaction([STORES.GROUPS, STORES.MEMBERS], 'readwrite', async (tx) => {
    const groupStore = tx.objectStore(STORES.GROUPS);
    const memberStore = tx.objectStore(STORES.MEMBERS);

    const existing = (await promisifyRequest(memberStore.get(input.id))) as
      | Member
      | undefined;
    if (!existing) {
      throw new Error('Data anggota tidak ditemukan.');
    }

    const group = (await promisifyRequest(groupStore.get(clean.groupId))) as
      | Group
      | undefined;
    if (!group) {
      throw new Error('Kelompok yang dipilih tidak ditemukan.');
    }

    const allMembers = (await promisifyRequest(memberStore.getAll())) as Member[];
    const duplicateIdentity = allMembers.some(
      (m) =>
        m.id !== input.id &&
        m.identityNumber.trim().toLowerCase() === clean.identityNumber.toLowerCase()
    );
    if (duplicateIdentity) {
      throw new Error(
        `Nomor identitas "${clean.identityNumber}" sudah digunakan anggota lain.`
      );
    }

    // qrToken dipertahankan agar kartu QR yang sudah dicetak tetap valid
    const updated: Member = {
      ...existing,
      fullName: clean.fullName,
      identityNumber: clean.identityNumber,
      groupId: clean.groupId,
      photoDataUrl: clean.photoDataUrl,
      status: input.status,
      updatedAt: new Date().toISOString(),
    };

    await promisifyRequest(memberStore.put(updated));
    return updated;
  });
}

export async function toggleMemberStatus(
  memberId: string,
  nextStatus: MemberStatus
): Promise<Member> {
  return withTransaction(STORES.MEMBERS, 'readwrite', async (tx) => {
    const memberStore = tx.objectStore(STORES.MEMBERS);
    const existing = (await promisifyRequest(memberStore.get(memberId))) as
      | Member
      | undefined;
    if (!existing) {
      throw new Error('Data anggota tidak ditemukan.');
    }

    const updated: Member = {
      ...existing,
      status: nextStatus,
      updatedAt: new Date().toISOString(),
    };

    await promisifyRequest(memberStore.put(updated));
    return updated;
  });
}

export async function deleteMember(memberId: string): Promise<void> {
  await withTransaction(STORES.MEMBERS, 'readwrite', async (tx) => {
    const memberStore = tx.objectStore(STORES.MEMBERS);
    const existing = await promisifyRequest(memberStore.get(memberId));
    if (!existing) {
      throw new Error('Data anggota yang akan dihapus tidak ditemukan.');
    }
    await promisifyRequest(memberStore.delete(memberId));
  });
}
