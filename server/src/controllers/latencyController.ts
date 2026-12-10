import { Request, Response } from 'express';
import { getLatencySummary, getLatencyHistory } from '../services/latencyMonitor';

export const handleGetLatencySummary = async (_req: Request, res: Response) => {
  try {
    res.json(getLatencySummary());
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
};

export const handleGetLatencyHistory = async (req: Request, res: Response) => {
  try {
    const source = req.query.source as any || undefined;
    const limit = parseInt(req.query.limit as string) || 200;
    res.json(getLatencyHistory(source, limit));
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
};
