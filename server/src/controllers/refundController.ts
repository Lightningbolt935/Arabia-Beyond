import { Request, Response } from 'express';
import { editPassengerName, cancelBooking, processRefund, getRefundRequests, updateRefundStatus } from '../services/refundService';

const getActor = (req: Request) => (req as any).adminUser || 'admin';

export const handleEditPassengerName = async (req: Request, res: Response) => {
  try {
    const { orderId, firstName, lastName } = req.body;
    if (!orderId || !firstName) return res.status(400).json({ error: 'orderId and firstName are required' });
    const result = editPassengerName(orderId, firstName, lastName || '', getActor(req));
    if (!result.success) return res.status(404).json({ error: result.error });
    res.json(result);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
};

export const handleCancelBooking = async (req: Request, res: Response) => {
  try {
    const { orderId, reason } = req.body;
    if (!orderId) return res.status(400).json({ error: 'orderId is required' });
    const result = cancelBooking(orderId, reason || 'No reason provided', getActor(req));
    if (!result.success) return res.status(404).json({ error: result.error });
    res.json(result);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
};

export const handleProcessRefund = async (req: Request, res: Response) => {
  try {
    const { orderId, amount, currency, reason } = req.body;
    if (!orderId || amount === undefined) return res.status(400).json({ error: 'orderId and amount are required' });
    const refund = processRefund(orderId, Number(amount), currency || 'GBP', reason || '', getActor(req));
    res.status(201).json(refund);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
};

export const handleGetRefundRequests = async (_req: Request, res: Response) => {
  try {
    res.json(getRefundRequests());
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
};

export const handleUpdateRefundStatus = async (req: Request, res: Response) => {
  try {
    const { status } = req.body;
    if (!status) return res.status(400).json({ error: 'status is required' });
    const updated = updateRefundStatus(String(req.params.id), status, getActor(req));
    if (!updated) return res.status(404).json({ error: 'Refund request not found' });
    res.json(updated);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
};
