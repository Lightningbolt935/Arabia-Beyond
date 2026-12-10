import xmlrpc from 'xmlrpc';

// ──────────────────────────────────────────────────────────────
// Odoo XML-RPC Service
// ──────────────────────────────────────────────────────────────
// Plug-and-play: fill in ODOO_URL, ODOO_DB, ODOO_USER, ODOO_API_KEY
// in .env and this module works automatically.

// ─── Configuration ───────────────────────────────────────────

function getOdooConfig() {
    return {
        url: process.env.ODOO_URL || '',
        db: process.env.ODOO_DB || '',
        user: process.env.ODOO_USER || '',
        apiKey: process.env.ODOO_API_KEY || '',
    };
}

export function isOdooConfigured(): boolean {
    const c = getOdooConfig();
    return !!(c.url && c.db && c.user && c.apiKey);
}

// ─── XML-RPC Client helpers ──────────────────────────────────

function createClient(path: string) {
    const { url } = getOdooConfig();
    const parsed = new URL(url);
    const secure = parsed.protocol === 'https:';
    const options = {
        host: parsed.hostname,
        port: parsed.port ? parseInt(parsed.port, 10) : (secure ? 443 : 80),
        path,
    };
    return secure ? xmlrpc.createSecureClient(options) : xmlrpc.createClient(options);
}

function rpcCall(client: xmlrpc.Client, method: string, params: any[]): Promise<any> {
    return new Promise((resolve, reject) => {
        client.methodCall(method, params, (err: any, value: any) => {
            if (err) reject(err);
            else resolve(value);
        });
    });
}

// ─── Authentication ──────────────────────────────────────────

let cachedUid: number | null = null;

export async function authenticate(): Promise<number> {
    if (cachedUid !== null) return cachedUid;

    const { db, user, apiKey } = getOdooConfig();
    const common = createClient('/xmlrpc/2/common');
    const uid = await rpcCall(common, 'authenticate', [db, user, apiKey, {}]);

    if (!uid || uid === false) {
        throw new Error('Odoo authentication failed. Check ODOO_URL, ODOO_DB, ODOO_USER, and ODOO_API_KEY.');
    }

    cachedUid = uid as number;
    return cachedUid;
}

/** Reset cached UID (useful for testing or reconnecting) */
export function resetAuth() {
    cachedUid = null;
}

// ─── Generic CRUD operations ─────────────────────────────────

async function execute(model: string, method: string, args: any[], kwargs: Record<string, any> = {}): Promise<any> {
    const { db, apiKey } = getOdooConfig();
    const uid = await authenticate();
    const models = createClient('/xmlrpc/2/object');
    return rpcCall(models, 'execute_kw', [db, uid, apiKey, model, method, args, kwargs]);
}

/** Create a new record. Returns the new record's ID. */
export async function create(model: string, data: Record<string, any>): Promise<number> {
    return execute(model, 'create', [[data]]);
}

/** Search for record IDs matching a domain filter. */
export async function search(model: string, domain: any[][] = [], options: { limit?: number; offset?: number } = {}): Promise<number[]> {
    return execute(model, 'search', [domain], options);
}

/** Read specific fields from records by ID. */
export async function read(model: string, ids: number[], fields: string[] = []): Promise<any[]> {
    return execute(model, 'read', [ids], { fields });
}

/** Update records by ID. */
export async function write(model: string, ids: number[], data: Record<string, any>): Promise<boolean> {
    return execute(model, 'write', [ids, data]);
}

/** Delete records by ID. */
export async function unlink(model: string, ids: number[]): Promise<boolean> {
    return execute(model, 'unlink', [ids]);
}

/** Combined search + read in one call. */
export async function searchRead(
    model: string,
    domain: any[][] = [],
    fields: string[] = [],
    options: { limit?: number; offset?: number; order?: string } = {}
): Promise<any[]> {
    return execute(model, 'search_read', [domain], { fields, ...options });
}

/** Get the count of records matching a domain. */
export async function searchCount(model: string, domain: any[][] = []): Promise<number> {
    return execute(model, 'search_count', [domain]);
}

export default {
    isOdooConfigured,
    authenticate,
    resetAuth,
    create,
    search,
    read,
    write,
    unlink,
    searchRead,
    searchCount,
};
