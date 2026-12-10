import { Request, Response } from 'express';
import { getSurgeRules, createSurgeRule, updateSurgeRule, deleteSurgeRule, calculateSurgeMultiplier } from '../services/surgePricingService';

const getActor = (req: Request) => (req as any).adminUser || 'admin';

export const handleGetSurgeRules = async (_req: Request, res: Response) => {
  try {
    res.json(getSurgeRules());
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
};

export const handleCreateSurgeRule = async (req: Request, res: Response) => {
  try {
    const { description, type, factor, enabled, config } = req.body;
    if (!type || !factor) return res.status(400).json({ error: 'type and factor are required' });
    const rule = createSurgeRule({ description: description || '', type, factor, enabled: enabled !== false, config: config || {} }, getActor(req));
    res.status(201).json(rule);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
};

export const handleUpdateSurgeRule = async (req: Request, res: Response) => {
  try {
    const id = String(req.params.id);
    const updated = updateSurgeRule(id, req.body, getActor(req));
    if (!updated) return res.status(404).json({ error: 'Surge rule not found' });
    res.json(updated);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
};

export const handleDeleteSurgeRule = async (req: Request, res: Response) => {
  try {
    const ok = deleteSurgeRule(String(req.params.id));
    if (!ok) return res.status(404).json({ error: 'Surge rule not found' });
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
};

export const handleGetSurgeMultiplier = async (_req: Request, res: Response) => {
  try {
    res.json({ multiplier: calculateSurgeMultiplier(), computedAt: new Date().toISOString() });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
};
