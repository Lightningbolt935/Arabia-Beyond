import { Request, Response } from 'express';
import {
    readCommissionConfig,
    updateCommissionConfig,
    applyCommission,
} from '../services/commissionService';

// GET /api/admin/commission — Get current commission config
export const handleGetCommissionConfig = async (_req: Request, res: Response) => {
    try {
        const config = readCommissionConfig();
        res.json(config);
    } catch (err: any) {
        res.status(500).json({ error: err.message || 'Failed to read commission config' });
    }
};

// PUT /api/admin/commission — Update commission config
export const handleUpdateCommissionConfig = async (req: Request, res: Response) => {
    try {
        const actor = (req as any).adminUser || 'admin';
        const updated = updateCommissionConfig(req.body, actor);
        res.json({ success: true, config: updated });
    } catch (err: any) {
        res.status(500).json({ error: err.message || 'Failed to update commission config' });
    }
};

// POST /api/admin/commission/preview — Preview commission for a test flight
export const handlePreviewCommission = async (req: Request, res: Response) => {
    try {
        const { price, currency, origin, destination, airlineCode } = req.body;
        const breakdown = await applyCommission({
            price: parseFloat(price) || 0,
            currency: currency || 'GBP',
            origin: origin || '',
            destination: destination || '',
            airlineCode: airlineCode || '',
        });
        res.json({ success: true, breakdown });
    } catch (err: any) {
        res.status(500).json({ error: err.message || 'Failed to preview commission' });
    }
};
