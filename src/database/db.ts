import type { AttendanceRecord, Group, Member } from '../types';

export const DB_NAME = 'hadirin_db';
export const DB_VERSION = 2;

export const STORES = {
  GROUPS: 'groups',
  MEMBERS: 'members',
  ATTENDANCES: 'attendances',
  META: 'meta',
} as const;

export type StoreName = (typeof STORES)[keyof typeof STORES];

let dbPromise: Promise<IDBDatabase> | null = null;

function isIndexedDBSupported(): boolean {
  return typeof window !== 'undefined' && typeof window.indexedDB !== 'undefined';
}

/**
 * Helper promisifikasi IDBRequest untuk mengurangi duplikasi kode dan menjaga penanganan error.
 */
export function promisifyRequest<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () =>
      reject(request.error ?? new Error('Operasi database IndexedDB gagal.'));
  });
}

/**
 * Menjalankan satu transaksi IndexedDB secara atomik (commit atau rollback penuh).
 */
export async function withTransaction<T>(
  storeNames: StoreName | StoreName[],
  mode: IDBTransactionMode,
  operation: (tx: IDBTransaction) => Promise<T> | T
): Promise<T> {
  const db = await openDatabase();
  const names = Array.isArray(storeNames) ? storeNames : [storeNames];

  return new Promise<T>((resolve, reject) => {
    const tx = db.transaction(names, mode);
    let result: T;
    let settled = false;

    const fail = (err: unknown) => {
      if (settled) return;
      settled = true;
      reject(err instanceof Error ? err : new Error('Transaksi database gagal.'));
    };

    tx.oncomplete = () => {
      if (settled) return;
      settled = true;
      resolve(result);
    };
    tx.onerror = () => fail(tx.error);
    tx.onabort = () => fail(tx.error ?? new Error('Transaksi database dibatalkan.'));

    Promise.resolve()
      .then(() => operation(tx))
      .then((value) => {
        result = value;
      })
      .catch((err) => {
        try {
          tx.abort();
        } catch {
          // Transaction may already be aborted or finished
        }
        fail(err);
      });
  });
}

function applySchemaMigrations(db: IDBDatabase, tx: IDBTransaction, oldVersion: number): void {
  // v1: Skema dasar groups, members, attendances, meta
  if (oldVersion < 1) {
    if (!db.objectStoreNames.contains(STORES.GROUPS)) {
      const groupStore = db.createObjectStore(STORES.GROUPS, { keyPath: 'id' });
      groupStore.createIndex('name', 'name', { unique: false });
    }

    if (!db.objectStoreNames.contains(STORES.MEMBERS)) {
      const memberStore = db.createObjectStore(STORES.MEMBERS, { keyPath: 'id' });
      memberStore.createIndex('groupId', 'groupId', { unique: false });
      memberStore.createIndex('qrToken', 'qrToken', { unique: true });
      memberStore.createIndex('identityNumber', 'identityNumber', { unique: false });
      memberStore.createIndex('status', 'status', { unique: false });
    }

    if (!db.objectStoreNames.contains(STORES.ATTENDANCES)) {
      const attendanceStore = db.createObjectStore(STORES.ATTENDANCES, { keyPath: 'id' });
      attendanceStore.createIndex('memberId', 'memberId', { unique: false });
      attendanceStore.createIndex('date', 'date', { unique: false });
      attendanceStore.createIndex('member_date', ['memberId', 'date'], { unique: true });
    }

    if (!db.objectStoreNames.contains(STORES.META)) {
      db.createObjectStore(STORES.META, { keyPath: 'key' });
    }
  }

  // v2: Indeks tambahan untuk pencarian, pengurutan, dan pencatatan metadata versi skema
  if (oldVersion < 2) {
    if (db.objectStoreNames.contains(STORES.GROUPS)) {
      const groupStore = tx.objectStore(STORES.GROUPS);
      if (!groupStore.indexNames.contains('updatedAt')) {
        groupStore.createIndex('updatedAt', 'updatedAt', { unique: false });
      }
    }

    if (db.objectStoreNames.contains(STORES.MEMBERS)) {
      const memberStore = tx.objectStore(STORES.MEMBERS);
      if (!memberStore.indexNames.contains('fullName')) {
        memberStore.createIndex('fullName', 'fullName', { unique: false });
      }
      if (!memberStore.indexNames.contains('createdAt')) {
        memberStore.createIndex('createdAt', 'createdAt', { unique: false });
      }
    }

    if (db.objectStoreNames.contains(STORES.META)) {
      const metaStore = tx.objectStore(STORES.META);
      metaStore.put({
        key: 'schemaVersion',
        value: DB_VERSION,
        updatedAt: new Date().toISOString(),
      });
    }
  }
}

/**
 * Membuka (atau membuat) database IndexedDB HADIRIN.
 * Semua data operasional disimpan secara lokal di browser pengguna.
 */
export function openDatabase(): Promise<IDBDatabase> {
  if (!isIndexedDBSupported()) {
    return Promise.reject(
      new Error('Browser ini tidak mendukung IndexedDB untuk penyimpanan data lokal.')
    );
  }

  if (dbPromise) {
    return dbPromise;
  }

  dbPromise = new Promise<IDBDatabase>((resolve, reject) => {
    const request = window.indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = (event) => {
      const req = event.target as IDBOpenDBRequest;
      const db = req.result;
      const tx = req.transaction;
      if (!tx) return;
      applySchemaMigrations(db, tx, event.oldVersion);
    };

    request.onsuccess = () => {
      const db = request.result;
      db.onversionchange = () => {
        db.close();
        dbPromise = null;
      };
      resolve(db);
    };

    request.onerror = () => {
      dbPromise = null;
      reject(request.error ?? new Error('Gagal membuka database lokal IndexedDB.'));
    };

    request.onblocked = () => {
      dbPromise = null;
      reject(
        new Error('Akses database tertunda oleh tab lain. Tutup tab HADIRIN lain lalu coba lagi.')
      );
    };
  });

  return dbPromise;
}

export async function getAllRecords<T>(storeName: StoreName): Promise<T[]> {
  const db = await openDatabase();
  const tx = db.transaction(storeName, 'readonly');
  const result = await promisifyRequest(tx.objectStore(storeName).getAll());
  return (result as T[]) ?? [];
}

export async function getRecordById<T>(
  storeName: StoreName,
  id: string
): Promise<T | undefined> {
  const db = await openDatabase();
  const tx = db.transaction(storeName, 'readonly');
  const result = await promisifyRequest(tx.objectStore(storeName).get(id));
  return result as T | undefined;
}

export async function getAllGroups(): Promise<Group[]> {
  return getAllRecords<Group>(STORES.GROUPS);
}

export async function getAllMembers(): Promise<Member[]> {
  return getAllRecords<Member>(STORES.MEMBERS);
}

export async function getAttendancesByDate(date: string): Promise<AttendanceRecord[]> {
  const db = await openDatabase();
  const tx = db.transaction(STORES.ATTENDANCES, 'readonly');
  const index = tx.objectStore(STORES.ATTENDANCES).index('date');
  const result = await promisifyRequest(index.getAll(IDBKeyRange.only(date)));
  return (result as AttendanceRecord[]) ?? [];
}

export async function getAllAttendances(): Promise<AttendanceRecord[]> {
  return getAllRecords<AttendanceRecord>(STORES.ATTENDANCES);
}

export async function getDatabaseMetadata(): Promise<{
  name: string;
  version: number;
  stores: string[];
}> {
  const db = await openDatabase();
  return {
    name: db.name,
    version: db.version,
    stores: Array.from(db.objectStoreNames),
  };
}
