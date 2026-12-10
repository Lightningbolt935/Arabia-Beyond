import { Request, Response } from 'express';
import { addClient, getRecentLogs } from '../services/logStreamService';

export const handleStreamLogs = async (req: Request, res: Response) => {
  res.writeHead(200, {
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache',
    'Connection': 'keep-alive',
    'X-Accel-Buffering': 'no',
  });
  res.write('data: {"type":"connected"}\n\n');
  addClient(res);
};

export const handleGetRecentLogs = async (req: Request, res: Response) => {
  try {
    const limit = parseInt(req.query.limit as string) || 100;
    res.json(getRecentLogs(limit));
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
};
