import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import type { ReactNode } from 'react';

// ─── Types ────────────────────────────────────────────────────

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

export interface AuthUser {
    id?: string;
    identifier: string;      // email, phone number, or social ID
    channel: 'email' | 'sms' | 'google' | 'apple';
    name?: string;
    gender?: 'male' | 'female' | 'other' | 'prefer_not_to_say';
    dob?: string;
    nationality?: string;
    stateProvince?: string;
    passportNo?: string;
    passportExpiry?: string;
    passportIssueCountry?: string;
    savedTravelers?: SavedTraveler[];
    profileComplete?: boolean;
    travel_DNA?: any;        // Stores AI-curated travel preferences
    loginAt: number;   
    collections?: any[]; // Fix: Stops errors in CollectionsPage.tsx      // Unix timestamp (ms)
}

interface AuthContextType {
    user: AuthUser | null;
    isAuthenticated: boolean;
    isLoading: boolean;
    login: (user: AuthUser) => void;
    logout: () => void;
    updateProfile: (profile: Partial<AuthUser>) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

// ─── Constants ────────────────────────────────────────────────

const STORAGE_KEY = 'ab_auth_user';
const SESSION_EXPIRY_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

// ─── Provider ─────────────────────────────────────────────────

export function AuthProvider({ children }: { children: ReactNode }) {
    const [user, setUser] = useState<AuthUser | null>(null);
    const [isLoading, setIsLoading] = useState(true);

    // Restore session from localStorage on mount
    useEffect(() => {
        try {
            const stored = localStorage.getItem(STORAGE_KEY);
            if (stored) {
                const parsed: AuthUser = JSON.parse(stored);
                // Check if session is still valid (not expired)
                if (parsed.loginAt && Date.now() - parsed.loginAt < SESSION_EXPIRY_MS) {
                    setUser(parsed);
                } else {
                    localStorage.removeItem(STORAGE_KEY);
                }
            }
        } catch {
            localStorage.removeItem(STORAGE_KEY);
        }
        setIsLoading(false);
    }, []);

    const login = useCallback((newUser: AuthUser) => {
        // preserve loginAt if it exists and is recent, else create
        const loginAt = newUser.loginAt || Date.now();
        const userWithTimestamp = { ...newUser, loginAt };
        setUser(userWithTimestamp);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(userWithTimestamp));
    }, []);

    const logout = useCallback(() => {
        setUser(null);
        localStorage.removeItem(STORAGE_KEY);
    }, []);

    const updateProfile = useCallback((profile: Partial<AuthUser>) => {
        setUser((prev) => {
            if (!prev) return null;
            const updated = { ...prev, ...profile };
            localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
            return updated;
        });
    }, []);

    return (
        <AuthContext.Provider value={{
            user,
            isAuthenticated: !!user,
            isLoading,
            login,
            logout,
            updateProfile
        }}>
            {children}
        </AuthContext.Provider>
    );
}

// ─── Hook ─────────────────────────────────────────────────────

export function useAuth() {
    const context = useContext(AuthContext);
    if (!context) {
        throw new Error('useAuth must be used within an AuthProvider');
    }
    return context;
}
