import fs from 'fs';
import path from 'path';

export interface SavedTraveler {
    id: string;
    firstName: string;
    lastName: string;
    gender: 'male' | 'female' | 'other' | 'prefer_not_to_say';
    dob: string;
    passportNo: string;
    passportExpiry: string;
    passportIssueCountry: string;
}

export interface UserProfile {
    name?: string;
    gender?: 'male' | 'female' | 'other' | 'prefer_not_to_say';
    dob?: string;
    nationality?: string;
    stateProvince?: string;
    passportNo?: string;
    passportExpiry?: string;
    passportIssueCountry?: string;
    savedTravelers?: SavedTraveler[];
}

export interface User extends UserProfile {
    id: string;
    authProvider: 'email' | 'sms' | 'google' | 'apple';
    identifier: string; // The email, phone number, or social ID
    createdAt: number;
    profileComplete: boolean;
}

// In a real app this would be a Postgres/MongoDB database, 
// but for the current setup we'll use an in-memory store backed by a JSON file.
const DATA_DIR = path.join(__dirname, '..', 'data');
const USERS_FILE = path.join(DATA_DIR, 'users.json');

let users: Record<string, User> = {};

function loadUsers() {
    try {
        if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
        if (fs.existsSync(USERS_FILE)) {
            const data = fs.readFileSync(USERS_FILE, 'utf-8');
            users = JSON.parse(data);
        }
    } catch (e) {
        console.error('Failed to load users', e);
    }
}

function saveUsers() {
    try {
        fs.writeFileSync(USERS_FILE, JSON.stringify(users, null, 2), 'utf-8');
    } catch (e) {
        console.error('Failed to save users', e);
    }
}

// Initialize
loadUsers();

/**
 * Find a user by their provider and identifier, or create a new one.
 * Returns the user and a boolean indicating if they are newly created.
 */
export function findOrCreateUser(authProvider: User['authProvider'], identifier: string): { user: User; isNew: boolean } {
    const key = `${authProvider}:${identifier}`;

    if (users[key]) {
        return { user: users[key], isNew: false };
    }

    const newUser: User = {
        id: `usr_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`,
        authProvider,
        identifier,
        createdAt: Date.now(),
        profileComplete: false,
    };

    users[key] = newUser;
    saveUsers();

    return { user: newUser, isNew: true };
}

export function getUser(authProvider: User['authProvider'], identifier: string): User | null {
    const key = `${authProvider}:${identifier}`;
    return users[key] || null;
}

export function completeUserProfile(authProvider: User['authProvider'], identifier: string, profile: UserProfile): User | null {
    const key = `${authProvider}:${identifier}`;
    const user = users[key];

    if (!user) return null;

    users[key] = {
        ...user,
        ...profile,
        profileComplete: true,
    };

    saveUsers();
    return users[key];
}

export default {
    findOrCreateUser,
    getUser,
    completeUserProfile
};
