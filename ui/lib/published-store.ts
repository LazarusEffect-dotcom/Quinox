export interface PublishedTaskRecord {
  id: string;
  schema: "quinox.task.v1";
  taskId: string;
  baseCommit: string;
  blindMode: boolean;
  receivedAt: string;
  failToPassCount: number;
  passToPassCount: number;
  hasValidationReport: boolean;
  overallStatus: string;
  nopReward?: number;
  oracleReward?: number;
  mutationReward?: number;
  instructionPreview: string;
}

const MAX_RECORDS = 50;

const globalStore = globalThis as typeof globalThis & {
  __quinoxPublishedTasks?: PublishedTaskRecord[];
};

function getStore(): PublishedTaskRecord[] {
  if (!globalStore.__quinoxPublishedTasks) {
    globalStore.__quinoxPublishedTasks = [];
  }
  return globalStore.__quinoxPublishedTasks;
}

export function listPublishedTasks(): PublishedTaskRecord[] {
  return [...getStore()];
}

export function addPublishedTask(
  record: Omit<PublishedTaskRecord, "id" | "receivedAt">
): PublishedTaskRecord {
  const store = getStore();
  const entry: PublishedTaskRecord = {
    ...record,
    id: `pub_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`,
    receivedAt: new Date().toISOString(),
  };

  store.unshift(entry);
  if (store.length > MAX_RECORDS) {
    store.length = MAX_RECORDS;
  }
  return entry;
}

export function clearPublishedTasks(): number {
  const store = getStore();
  const cleared = store.length;
  store.length = 0;
  return cleared;
}
