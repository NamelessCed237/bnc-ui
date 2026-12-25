import { applyListQuery } from '../data/query';
import { HttpError, type DataProvider, type GetListParams, type Id } from '../data/types';
import { defaultStorage, readStorage, writeStorage, type KeyValueStorage } from '../storage';

type Row = Record<string, unknown>;

export interface MemoryDataProviderOptions {
  /** Champ identifiant. Défaut : 'id'. */
  idField?: string;
  /** Latence simulée, en ms. Défaut : 0. */
  delay?: number;
  /** Clé de stockage : les données survivent au rechargement de la page ou de l'app. */
  persistKey?: string;
  /** Où les garder avec `persistKey`. Défaut : localStorage sur le web. */
  storage?: KeyValueStorage;
}

function readPersisted(
  storage: KeyValueStorage,
  key: string | undefined,
): Record<string, Row[]> | null {
  if (!key) return null;
  try {
    const raw = readStorage(storage, key);
    return raw ? (JSON.parse(raw) as Record<string, Row[]>) : null;
  } catch {
    return null;
  }
}

/** structuredClone n'existe pas partout (anciens moteurs React Native) ; les données sont du JSON. */
const deepClone = <T>(value: T): T =>
  typeof structuredClone === 'function'
    ? structuredClone(value)
    : (JSON.parse(JSON.stringify(value)) as T);

/** crypto.randomUUID n'existe pas partout (React Native sans polyfill). */
function randomId(): string {
  const cryptoApi = (globalThis as { crypto?: { randomUUID?: () => string } }).crypto;
  if (cryptoApi?.randomUUID) return cryptoApi.randomUUID();
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

/**
 * Data provider en mémoire : tests, prototypes, ou backend simulé.
 * Accepte les mêmes filtres, tris et recherches qu'un vrai backend.
 */
export function memoryDataProvider(
  seed: Record<string, object[]> = {},
  options: MemoryDataProviderOptions = {},
): DataProvider & { reset: () => void; snapshot: () => Record<string, Row[]> } {
  const idField = options.idField ?? 'id';
  const storage = options.storage ?? defaultStorage();
  const clone = (value: Record<string, object[]>) => deepClone(value) as Record<string, Row[]>;
  // Une resource ajoutée au projet après la première visite reçoit ses données de départ.
  let db: Record<string, Row[]> = {
    ...clone(seed),
    ...readPersisted(storage, options.persistKey),
  };

  const wait = () =>
    options.delay
      ? new Promise((resolve) => setTimeout(resolve, options.delay))
      : Promise.resolve();
  const save = () => {
    if (options.persistKey) writeStorage(storage, options.persistKey, JSON.stringify(db));
  };
  const table = (resource: string) => (db[resource] ??= []);
  const find = (resource: string, id: Id) => {
    const row = table(resource).find((item) => String(item[idField]) === String(id));
    if (!row) throw new HttpError(`${resource} #${id} introuvable`, 404);
    return row;
  };
  const nextId = (rows: Row[]) => {
    const numeric = rows
      .map((row) => row[idField])
      .filter((id): id is number => typeof id === 'number');
    return numeric.length === rows.length ? Math.max(0, ...numeric) + 1 : randomId();
  };
  const copy = <T>(row: Row) => deepClone(row) as T;

  return {
    async getList<T>(params: GetListParams) {
      await wait();
      const { data, total } = applyListQuery(table(params.resource), params);
      return { data: data.map((row) => copy<T>(row)), total };
    },
    async getOne<T>({ resource, id }: { resource: string; id: Id }) {
      await wait();
      return { data: copy<T>(find(resource, id)) };
    },
    async getMany<T>({ resource, ids }: { resource: string; ids: Id[] }) {
      await wait();
      const wanted = new Set(ids.map(String));
      return {
        data: table(resource)
          .filter((row) => wanted.has(String(row[idField])))
          .map((row) => copy<T>(row)),
      };
    },
    async create<T>({ resource, variables }: { resource: string; variables: Row }) {
      await wait();
      const rows = table(resource);
      const row = { [idField]: nextId(rows), ...variables };
      rows.push(row);
      save();
      return { data: copy<T>(row) };
    },
    async update<T>({ resource, id, variables }: { resource: string; id: Id; variables: Row }) {
      await wait();
      const row = find(resource, id);
      Object.assign(row, variables, { [idField]: row[idField] });
      save();
      return { data: copy<T>(row) };
    },
    async deleteOne<T>({ resource, id }: { resource: string; id: Id }) {
      await wait();
      const row = find(resource, id);
      db[resource] = table(resource).filter((item) => item !== row);
      save();
      return { data: copy<T>(row) };
    },
    async upload({ file }: { file: File }) {
      const url = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(reader.error ?? new Error('Lecture du fichier impossible'));
        reader.readAsDataURL(file);
      });
      return { url };
    },
    reset() {
      db = clone(seed);
      save();
    },
    snapshot: () => deepClone(db),
  };
}
