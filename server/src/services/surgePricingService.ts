import fs from 'fs';
import path from 'path';

export interface SurgeRule {
  id: string;
  description: string;
  type: 'time_of_day' | 'day_of_week' | 'seasonal' | 'route_demand';
  factor: number;
  enabled: boolean;
  config: Record<string, any>;
  createdAt: string;
  updatedAt: string;
}

interface SurgeStore {
  rules: SurgeRule[];
}

const STORE_PATH = path.join(__dirname, '..', 'data', 'surgePricing.json');

function readStore(): SurgeStore {
  try {
    if (!fs.existsSync(STORE_PATH)) return { rules: [] };
    return JSON.parse(fs.readFileSync(STORE_PATH, 'utf-8'));
  } catch { return { rules: [] }; }
}

function writeStore(store: SurgeStore): void {
  fs.writeFileSync(STORE_PATH, JSON.stringify(store, null, 2), 'utf-8');
}

function genId(): string {
  return `sr_${Date.now().toString(36)}_${Math.random().toString(36).substring(2, 6)}`;
}

export function getSurgeRules(): SurgeRule[] {
  return readStore().rules;
}

export function createSurgeRule(data: Omit<SurgeRule, 'id' | 'createdAt' | 'updatedAt'>, actor: string): SurgeRule {
  const store = readStore();
  const rule: SurgeRule = {
    ...data,
    id: genId(),
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  store.rules.push(rule);
  writeStore(store);
  return rule;
}

export function updateSurgeRule(id: string, updates: Partial<SurgeRule>, actor: string): SurgeRule | null {
  const store = readStore();
  const idx = store.rules.findIndex(r => r.id === id);
  if (idx === -1) return null;
  store.rules[idx] = { ...store.rules[idx], ...updates, id: store.rules[idx].id, createdAt: store.rules[idx].createdAt, updatedAt: new Date().toISOString() };
  writeStore(store);
  return store.rules[idx];
}

export function deleteSurgeRule(id: string): boolean {
  const store = readStore();
  const idx = store.rules.findIndex(r => r.id === id);
  if (idx === -1) return false;
  store.rules.splice(idx, 1);
  writeStore(store);
  return true;
}

export function calculateSurgeMultiplier(): number {
  const rules = readStore().rules.filter(r => r.enabled);
  let multiplier = 1.0;
  const now = new Date();
  for (const rule of rules) {
    if (rule.type === 'time_of_day') {
      const hour = now.getHours();
      const start = rule.config.startHour ?? 0;
      const end = rule.config.endHour ?? 23;
      if (hour >= start && hour <= end) multiplier *= rule.factor;
    } else if (rule.type === 'day_of_week') {
      const day = now.getDay();
      const days: number[] = rule.config.days || [];
      if (days.includes(day)) multiplier *= rule.factor;
    } else if (rule.type === 'seasonal') {
      const month = now.getMonth() + 1;
      const months: number[] = rule.config.months || [];
      if (months.includes(month)) multiplier *= rule.factor;
    }
  }
  return Math.round(multiplier * 100) / 100;
}
