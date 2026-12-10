import { Request, Response } from 'express';
import { getSnapshots, getSnapshotById, saveSnapshot } from '../services/configHistoryService';

const getActor = (req: Request) => (req as any).adminUser || 'admin';

export const handleGetSnapshots = async (req: Request, res: Response) => {
  try {
    const configType = req.query.configType as string || undefined;
    const limit = parseInt(req.query.limit as string) || 50;
    res.json(getSnapshots(configType, limit));
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
};

export const handleGetSnapshotById = async (req: Request, res: Response) => {
  try {
    const snap = getSnapshotById(String(req.params.id));
    if (!snap) return res.status(404).json({ error: 'Snapshot not found' });
    res.json(snap);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
};

export const handleSaveSnapshot = async (req: Request, res: Response) => {
  try {
    const { configType, snapshot, description } = req.body;
    if (!configType || !snapshot) return res.status(400).json({ error: 'configType and snapshot are required' });
    const entry = saveSnapshot(configType, snapshot, getActor(req), description || '');
    res.status(201).json(entry);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
};
