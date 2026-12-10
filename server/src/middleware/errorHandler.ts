import { Request, Response, NextFunction } from 'express';

// Consistent JSON error structure
export const errorHandler = (err: any, req: Request, res: Response, next: NextFunction) => {
    console.error(`[Error] ${req.method} ${req.originalUrl}`);
    console.error(err.stack || err);

    const statusCode = err.statusCode || 500;
    const message = err.message || 'Internal Server Error';

    res.status(statusCode).json({
        success: false,
        error: {
            message,
            // Only include stack trace if we are not in production
            ...(process.env.NODE_ENV !== 'production' && { stack: err.stack })
        }
    });
};
