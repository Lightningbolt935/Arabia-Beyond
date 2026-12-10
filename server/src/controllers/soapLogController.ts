import { Request, Response } from 'express';
import { getSoapLogs, getSoapLogById } from '../services/soapLogService';

export const handleGetSoapLogs = async (req: Request, res: Response) => {
  try {
    const source = req.query.source as string || undefined;
    const status = req.query.status as string || undefined;
    const limit = parseInt(req.query.limit as string) || 50;
    const offset = parseInt(req.query.offset as string) || 0;
    res.json(getSoapLogs({ source, status, limit, offset }));
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
};

export const handleGetSoapLogById = async (req: Request, res: Response) => {
  try {
    const entry = getSoapLogById(String(req.params.id));
    if (!entry) return res.status(404).json({ error: 'SOAP log not found' });
    res.json(entry);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
};
