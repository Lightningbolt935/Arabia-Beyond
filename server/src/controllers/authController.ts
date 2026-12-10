import { Request, Response } from 'express';
// We'll use google-auth-library to verify google tokens
import { OAuth2Client } from 'google-auth-library';
import userService from '../services/userService';

const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID || 'dummy-client-id';
const googleClient = new OAuth2Client(GOOGLE_CLIENT_ID);

export async function handleGoogleLogin(req: Request, res: Response) {
    try {
        const { credential } = req.body;
        if (!credential) {
            return res.status(400).json({ error: 'Missing Google credential' });
        }

        let email = '';
        let givenName = '';
        let familyName = '';

        // If it's a dummy id for development and no network check is desired, handle smoothly:
        if (GOOGLE_CLIENT_ID === 'dummy-client-id') {
            console.warn('[Auth] Using dummy Google client. Assuming token is valid for dev.');
            // Try to extract email from JWT payload directly without verification
            try {
                const payloadStr = Buffer.from(credential.split('.')[1], 'base64').toString();
                const payload = JSON.parse(payloadStr);
                email = payload.email;
                givenName = payload.given_name || '';
                familyName = payload.family_name || '';
            } catch (e) {
                return res.status(400).json({ error: 'Invalid mock JWT' });
            }
        } else {
            // Real verification
            const ticket = await googleClient.verifyIdToken({
                idToken: credential,
                audience: GOOGLE_CLIENT_ID,
            });
            const payload = ticket.getPayload();
            if (!payload || !payload.email) {
                return res.status(400).json({ error: 'Invalid Google token payload' });
            }
            email = payload.email;
            givenName = payload.given_name || '';
            familyName = payload.family_name || '';
        }

        const { user, isNew } = userService.findOrCreateUser('google', email);

        // If we got names from Google but the profile isn't technically complete yet
        // We can pre-fill
        if (isNew && (givenName || familyName)) {
            user.name = `${givenName} ${familyName}`.trim();
            // Don't mark complete yet, they need to supply DOB/Nationality/State etc.
        }

        return res.json({
            success: true,
            user,
            isNew,
            message: 'Google login successful'
        });

    } catch (err: any) {
        console.error('Google login error:', err.message);
        res.status(500).json({ error: 'Failed to verify Google login', details: err.message });
    }
}

export async function handleAppleLogin(req: Request, res: Response) {
    // Apple login verification would map here.
    // For now we will accept the passed identifier directly (In production use apple-signin-auth verification)
    try {
        const { id_token, email, name: appleName } = req.body;
        if (!id_token) {
            return res.status(400).json({ error: 'Missing Apple token' });
        }

        let extractedEmail = email;
        if (!extractedEmail) {
            // Extract from JWT
            try {
                const payloadStr = Buffer.from(id_token.split('.')[1], 'base64').toString();
                const payload = JSON.parse(payloadStr);
                extractedEmail = payload.email;
            } catch (e) {
                return res.status(400).json({ error: 'Invalid Apple token payload' });
            }
        }

        if (!extractedEmail) {
            return res.status(400).json({ error: 'Could not resolve Apple email' });
        }

        const { user, isNew } = userService.findOrCreateUser('apple', extractedEmail);

        if (isNew && appleName) {
            user.name = appleName;
        }

        return res.json({
            success: true,
            user,
            isNew,
            message: 'Apple login successful'
        });

    } catch (err: any) {
        console.error('Apple login error:', err.message);
        res.status(500).json({ error: 'Failed to verify Apple login', details: err.message });
    }
}

export async function handleCompleteProfile(req: Request, res: Response) {
    try {
        const { provider, identifier, name, gender, dob, nationality, stateProvince, passportNo, passportExpiry, passportIssueCountry, savedTravelers } = req.body;

        if (!provider || !identifier) {
            return res.status(400).json({ error: 'provider and identifier are required' });
        }

        const user = userService.completeUserProfile(provider, identifier, {
            name, gender, dob, nationality, stateProvince, passportNo, passportExpiry, passportIssueCountry, savedTravelers
        });

        if (!user) {
            return res.status(404).json({ error: 'User not found' });
        }

        return res.json({
            success: true,
            user,
            message: 'Profile completed successfully'
        });

    } catch (err: any) {
        console.error('Complete Profile error:', err.message);
        res.status(500).json({ error: 'Failed to complete profile', details: err.message });
    }
}
