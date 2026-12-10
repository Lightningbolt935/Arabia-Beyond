import fs from 'fs';
import path from 'path';

export interface ConfigSnapshot {
  id: string;
  timestamp: string;
  actor: string;
  configType: string;
  snapshot: any;
  description: string;
}

interface HistoryStore {
  snapshots: ConfigSnapshot[];
}

const STORE_PATH = path.join(__dirname, '..', 'data', 'configHistory.json');

function readStore(): HistoryStore {
  try {
    if (!fs.existsSync(STORE_PATH)) return { snapshots: [] };
    return JSON.parse(fs.readFileSync(STORE_PATH, 'utf-8'));
  } catch { return { snapshots: [] }; }
}

function writeStore(store: HistoryStore): void {
  fs.writeFileSync(STORE_PATH, JSON.stringify(store, null, 2), 'utf-8');
}

export function saveSnapshot(configType: string, snapshot: any, actor: string, description: string): ConfigSnapshot {
  const store = readStore();
  const entry: ConfigSnapshot = {
    id: `snap_${Date.now().toString(36)}`,
    timestamp: new Date().toISOString(),
    actor,
    configType,
    snapshot,
    description,
  };
  store.snapshots.unshift(entry);
  if (store.snapshots.length > 200) store.snapshots = store.snapshots.slice(0, 200);
  writeStore(store);
  return entry;
}

export function getSnapshots(configType?: string, limit = 50): ConfigSnapshot[] {
  const store = readStore();
  let entries = configType ? store.snapshots.filter(s => s.configType === configType) : store.snapshots;
  return entries.slice(0, limit);
}

export function getSnapshotById(id: string): ConfigSnapshot | undefined {
  return readStore().snapshots.find(s => s.id === id);
}

export function restoreSnapshot(id: string): ConfigSnapshot | null {
  const snap = getSnapshotById(id);
  if (!snap) return null;
  return snap;
}
