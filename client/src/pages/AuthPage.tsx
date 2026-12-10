import { useState, useEffect, useRef } from 'react';
import { Mail, Lock, Phone, ArrowLeft, Shield, User as UserIcon, CheckCircle2, Globe, MapPin, Sparkles, Instagram, Facebook, Twitter, ShieldCheck, Star, ChevronRight } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useAppSettings } from '../context/AppSettings';
import { useAuth } from '../context/AuthContext';
import { useGoogleLogin } from '@react-oauth/google';
import AppleSignin from 'react-apple-signin-auth';
import Navbar from '../components/Navbar';

// Safely access env vars
const BASE = (import.meta.env && import.meta.env.VITE_API_BASE) || '';
const APPLE_CLIENT_ID = (import.meta.env && import.meta.env.VITE_APPLE_CLIENT_ID) || 'dummy.apple.id';

interface Country {
    name: string; code: string; dialCode: string; flag: string;
    phoneLength: number; format?: string;
}

const FALLBACK_COUNTRIES: Country[] = [
    { name: 'Saudi Arabia', code: 'SA', dialCode: '+966', flag: '🇸🇦', phoneLength: 9, format: '5X XXX XXXX' },
    { name: 'United Arab Emirates', code: 'AE', dialCode: '+971', flag: '🇦🇪', phoneLength: 9, format: '5X XXX XXXX' },
    { name: 'United Kingdom', code: 'GB', dialCode: '+44', flag: '🇬🇧', phoneLength: 10, format: 'XXXX XXXXXX' },
    { name: 'India', code: 'IN', dialCode: '+91', flag: '🇮🇳', phoneLength: 10, format: 'XXXXX XXXXX' },
    { name: 'United States', code: 'US', dialCode: '+1', flag: '🇺🇸', phoneLength: 10, format: '(XXX) XXX-XXXX' },
];

const BACKGROUND_IMAGES = [
  'https://images.unsplash.com/photo-1540962351504-03099e0a754b?auto=format&fit=crop&q=90&w=2560', // Private Jet
  'https://images.unsplash.com/photo-1582719478250-c89cae4df85b?auto=format&fit=crop&q=90&w=2560', // Luxury Lounge
  'https://images.unsplash.com/photo-1571896349842-33c89424de2d?auto=format&fit=crop&q=90&w=2560', // Infinity Pool
  'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&q=90&w=2560', // Grand Hotel
];

type Step = 'login' | 'register' | 'phone-details' | 'otp' | 'profile';

export default function AuthPage() {
    const { language, t } = useAppSettings();
    const { login, isAuthenticated, user, updateProfile } = useAuth();
    const navigate = useNavigate();

    const [bgIndex, setBgIndex] = useState(0);

    // Background Slideshow
    useEffect(() => {
        const timer = setInterval(() => {
            setBgIndex((prev) => (prev + 1) % BACKGROUND_IMAGES.length);
        }, 8000);
        return () => clearInterval(timer);
    }, []);

    // Auth Redirects
    useEffect(() => {
        if (isAuthenticated && user?.profileComplete) {
            if (!user.travel_DNA) {
                navigate('/travel-quiz', { replace: true });
            } else {
                navigate('/', { replace: true });
            }
        }
    }, [isAuthenticated, user, navigate]);

    useEffect(() => {
        if (isAuthenticated && user && !user.profileComplete) {
            setStep('profile');
        }
    }, [isAuthenticated, user]);

    const [step, setStep] = useState<Step>('login');
    const [channel, setChannel] = useState<'email' | 'sms' | 'google' | 'apple'>('email');

    // Email state
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [registerName, setRegisterName] = useState('');

    // Phone state
    const [phone, setPhone] = useState('');
    const [countryCode, setCountryCode] = useState('+966');
    const [countries, setCountries] = useState<Country[]>(FALLBACK_COUNTRIES);
    const [showCountryPicker, setShowCountryPicker] = useState(false);
    const [countrySearch, setCountrySearch] = useState('');
    const pickerRef = useRef<HTMLDivElement>(null);

    // Profile State
    const [profileName, setProfileName] = useState(user?.name || '');
    const [profileGender, setProfileGender] = useState<'male' | 'female' | 'other' | 'prefer_not_to_say' | ''>('');
    const [profileDob, setProfileDob] = useState('');
    const [profileNationality, setProfileNationality] = useState('');
    const [profileStateProvince, setProfileStateProvince] = useState('');
    const [profileLoading, setProfileLoading] = useState(false);

    // OTP state
    const [otpCode, setOtpCode] = useState(['', '', '', '', '', '']);
    const [otpLoading, setOtpLoading] = useState(false);
    const [otpError, setOtpError] = useState('');
    const [cooldown, setCooldown] = useState(0);
    const [sendingOtp, setSendingOtp] = useState(false);
    const otpRefs = useRef<(HTMLInputElement | null)[]>([]);

    const selectedCountry = countries.find(c => c.dialCode === countryCode) || FALLBACK_COUNTRIES[0];
    const digitsOnly = phone.replace(/\D/g, '');
    const phoneValid = digitsOnly.length === selectedCountry.phoneLength;
    const emailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

    // Fetch countries
    useEffect(() => {
        fetch(`${BASE}/api/otp/countries`)
            .then(r => r.json())
            .then(d => { if (d.countries?.length) setCountries(d.countries); })
            .catch(() => { /* keep fallback */ });
    }, []);

    // Cooldown timer
    useEffect(() => {
        if (cooldown <= 0) return;
        const t = setTimeout(() => setCooldown(c => c - 1), 1000);
        return () => clearTimeout(t);
    }, [cooldown]);

    // Close country picker
    useEffect(() => {
        const handler = (e: MouseEvent) => {
            if (pickerRef.current && !pickerRef.current.contains(e.target as Node)) setShowCountryPicker(false);
        };
        document.addEventListener('mousedown', handler);
        return () => document.removeEventListener('mousedown', handler);
    }, []);

    // ─── Actions ─────────────────────────────────────────────────

    async function handleEmailLogin(e: React.FormEvent) {
        e.preventDefault();
        setChannel('email');
        setSendingOtp(true);
        setOtpError('');
        setOtpCode(['', '', '', '', '', '']);
        try {
            const res = await fetch(`${BASE}/api/otp/send`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ target: email, channel: 'email' }),
            });
            const data = await res.json();
            if (data.success) {
                setStep('otp');
                setCooldown(30);
            } else {
                setOtpError(data.message || 'Failed to send verification code');
            }
        } catch {
            setOtpError('Network error. Please try again.');
        }
        setSendingOtp(false);
    }

    async function handleRegister(e: React.FormEvent) {
        e.preventDefault();
        setChannel('email');
        setProfileName(registerName);
        setSendingOtp(true);
        setOtpError('');
        setOtpCode(['', '', '', '', '', '']);
        try {
            const res = await fetch(`${BASE}/api/otp/send`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ target: email, channel: 'email' }),
            });
            const data = await res.json();
            if (data.success) {
                setStep('otp');
                setCooldown(30);
            } else {
                setOtpError(data.message || 'Failed to send verification code');
            }
        } catch {
            setOtpError('Network error. Please try again.');
        }
        setSendingOtp(false);
    }

    async function sendPhoneOtp() {
        const target = `${countryCode}${digitsOnly}`;
        setSendingOtp(true);
        setOtpError('');
        setOtpCode(['', '', '', '', '', '']);
        try {
            const res = await fetch(`${BASE}/api/otp/send`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ target, channel: 'sms' }),
            });
            const data = await res.json();
            if (data.success) {
                setStep('otp');
                setCooldown(30);
            } else {
                setOtpError(data.message || 'Failed to send OTP');
            }
        } catch {
            setOtpError('Network error. Please try again.');
        }
        setSendingOtp(false);
    }

    async function verifyOtp() {
        const code = otpCode.join('');
        if (code.length !== 6) { setOtpError('Please enter the full 6-digit code'); return; }
        const target = channel === 'email' ? email : `${countryCode}${digitsOnly}`;
        setOtpLoading(true);
        setOtpError('');
        try {
            const res = await fetch(`${BASE}/api/otp/verify`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ target, channel, code }),
            });
            const data = await res.json();
            if (data.success) {
                const authProfileInfo = {
                    identifier: target,
                    channel,
                    loginAt: Date.now(),
                    ...data.user,
                };
                login(authProfileInfo);
                if (data.user?.name) setProfileName(data.user.name);
                if (data.isNew || !data.user.profileComplete) {
                    setStep('profile');
                } else {
                    navigate('/', { replace: true });
                }
            } else {
                setOtpError(data.message || 'Invalid OTP');
            }
        } catch {
            setOtpError('Network error. Please try again.');
        }
        setOtpLoading(false);
    }

    // Google Login Handler
    const handleGoogleResponse = async (tokenResponse: any) => {
        try {
            const res = await fetch(`${BASE}/api/auth/google`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ credential: tokenResponse.access_token || tokenResponse.credential }),
            });
            const data = await res.json();
            if (data.success) {
                login({ identifier: data.user.identifier, channel: 'google', loginAt: Date.now(), ...data.user });
                if (data.user?.name) setProfileName(data.user.name);
                if (!data.user.profileComplete) { setStep('profile'); } else { navigate('/', { replace: true }); }
            } else { setOtpError(data.error || 'Google login failed'); }
        } catch (e) { console.error('Google login error', e); setOtpError('Google login network error'); }
    };

    const loginGoogle = useGoogleLogin({
        onSuccess: handleGoogleResponse,
        onError: () => setOtpError('Google Login Failed'),
    });

    // Apple Login Handler
    const handleAppleResponse = async (response: any) => {
        try {
            const res = await fetch(`${BASE}/api/auth/apple`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    id_token: response.authorization?.id_token,
                    name: response.user?.name ? `${response.user.name.firstName} ${response.user.name.lastName}` : '',
                    email: response.user?.email
                }),
            });
            const data = await res.json();
            if (data.success) {
                login({ identifier: data.user.identifier, channel: 'apple', loginAt: Date.now(), ...data.user });
                if (data.user?.name) setProfileName(data.user.name);
                if (!data.user.profileComplete) { setStep('profile'); } else { navigate('/', { replace: true }); }
            } else { setOtpError(data.error || 'Apple login failed'); }
        } catch (e) { console.error('Apple login error', e); setOtpError('Apple login network error'); }
    };

    // Profile Submission
    async function submitProfile(e: React.FormEvent) {
        e.preventDefault();
        setProfileLoading(true);
        try {
            const res = await fetch(`${BASE}/api/auth/complete-profile`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    provider: user?.channel, identifier: user?.identifier, name: profileName,
                    gender: profileGender, dob: profileDob, nationality: profileNationality, stateProvince: profileStateProvince,
                }),
            });
            const data = await res.json();
            if (data.success) {
                updateProfile({ name: profileName, gender: profileGender === '' ? undefined : profileGender, dob: profileDob, nationality: profileNationality, stateProvince: profileStateProvince, profileComplete: true });
                navigate('/', { replace: true });
            } else { setOtpError(data.error || 'Failed to complete profile'); }
        } catch { setOtpError('Network error saving profile'); }
        setProfileLoading(false);
    }

    // OTP input handlers
    function handleOtpChange(idx: number, val: string) {
        if (!/^\d*$/.test(val)) return;
        const digit = val.slice(-1);
        const next = [...otpCode];
        next[idx] = digit;
        setOtpCode(next);
        if (digit && idx < 5) otpRefs.current[idx + 1]?.focus();
    }
    function handleOtpKeyDown(idx: number, e: React.KeyboardEvent) {
        if (e.key === 'Backspace' && !otpCode[idx] && idx > 0) otpRefs.current[idx - 1]?.focus();
        if (e.key === 'Enter' && otpCode.join('').length === 6) verifyOtp();
    }
    function handleOtpPaste(e: React.ClipboardEvent) {
        e.preventDefault();
        const text = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
        const next = [...otpCode];
        for (let i = 0; i < 6; i++) next[i] = text[i] || '';
        setOtpCode(next);
        otpRefs.current[Math.min(text.length, 5)]?.focus();
    }

    const filteredCountries = countries.filter(c =>
        c.name.toLowerCase().includes(countrySearch.toLowerCase()) ||
        c.dialCode.includes(countrySearch) ||
        c.code.toLowerCase().includes(countrySearch.toLowerCase())
    );

    function goBack() {
        if (step === 'otp') {
            setStep(channel === 'sms' ? 'phone-details' : 'login');
            setOtpCode(['', '', '', '', '', '']);
            setOtpError('');
        } else if (step === 'phone-details') {
            setStep('login');
            setOtpError('');
        } else if (step === 'register') {
            setStep('login');
            setOtpError('');
        }
    }

    // ─── Social Login Buttons ──────────────────────────
    const SocialButtons = () => (
        <div className="flex items-center justify-center gap-4 mt-2">
            <button
                onClick={() => loginGoogle()}
                className="flex-1 flex items-center justify-center gap-3 py-4 rounded-2xl bg-white border border-[#E6DEC8] hover:border-[#0B4232] transition-all shadow-sm group"
            >
                <svg className="w-5 h-5" viewBox="0 0 24 24">
                    <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
                    <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.16v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
                    <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.16C1.43 8.55 1 10.22 1 12s.43 3.45 1.16 4.93l3.68-2.84z" fill="#FBBC05" />
                    <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.16 7.07l3.68 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
                </svg>
                <span className="text-xs font-bold uppercase tracking-wider text-[#0F241D]">Google</span>
            </button>

            <AppleSignin
                authOptions={{ clientId: APPLE_CLIENT_ID, scope: 'email name', redirectURI: `${BASE}/api/auth/apple/callback`, usePopup: true }}
                uiType="light"
                onSuccess={handleAppleResponse}
                onError={() => setOtpError('Apple login failed')}
                render={(props: any) => (
                    <button {...props} className="flex-1 flex items-center justify-center gap-3 py-4 rounded-2xl bg-white border border-[#E6DEC8] hover:border-[#0B4232] transition-all shadow-sm group">
                        <svg className="w-5 h-5 text-[#0F241D]" viewBox="0 0 24 24" fill="currentColor">
                            <path d="M16.365 10.875c-.021-2.906 2.373-4.303 2.484-4.373-1.348-1.972-3.443-2.24-4.175-2.28-1.782-.18-3.483 1.05-4.398 1.05-.913 0-2.31-1.018-3.791-1.018-1.92 0-3.692 1.116-4.685 2.838-2.008 3.484-.513 8.653 1.442 11.474.966 1.385 2.115 2.94 3.633 2.887 1.454-.052 2.012-.937 3.77-.937 1.744 0 2.274.937 3.791.905 1.554-.033 2.548-1.428 3.515-2.84 1.121-1.638 1.583-3.235 1.606-3.32-.036-.015-3.111-1.196-3.192-4.386zM14.86 7.218c.797-.965 1.332-2.306 1.186-3.642-1.155.046-2.541.768-3.355 1.733-.65.772-1.294 2.133-1.127 3.447 1.285.1 2.502-.573 3.3-1.538z" />
                        </svg>
                        <span className="text-xs font-bold uppercase tracking-wider text-[#0F241D]">Apple</span>
                    </button>
                )}
            />
        </div>
    );

    return (
        <div className={`min-h-screen w-screen overflow-x-hidden flex flex-col md:flex-row bg-[#FAF7F0] text-[#0F241D] ${language === 'ar' ? 'dir-rtl' : ''}`}>

                {/* ═══ LEFT: Crisp Saudi Photography Showcase ═══ */}
                <div className="w-full md:w-[45%] min-h-[260px] md:min-h-screen relative overflow-hidden">
                    <div className="absolute inset-0 overflow-hidden">
                        {BACKGROUND_IMAGES.map((src, i) => (
                            <div key={i} className={`absolute inset-0 transition-all duration-[2000ms] ease-in-out ${bgIndex === i ? 'opacity-100 scale-100' : 'opacity-0 scale-105'}`}>
                                <img src={src} alt="" className="w-full h-full object-cover" />
                            </div>
                        ))}
                    </div>
                    <div className="absolute top-6 left-6 z-50 pointer-events-none bg-white/95 rounded-2xl px-3.5 py-2 shadow-md">
                        <img src="/arabia-beyond-logo.png" alt="Arabia Beyond" className="h-11 md:h-12 w-auto object-contain" />
                    </div>

                    <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/30 to-transparent flex flex-col justify-end p-8 md:p-14">
                        <div className="space-y-5 relative z-10">
                            <div className="flex gap-5 items-center">
                                <div className="w-1 h-24 bg-[#C4942E] shrink-0 rounded-full" />
                                <div>
                                    <h2 className="font-display text-4xl md:text-5xl text-white leading-[1.08] drop-shadow-xl tracking-tight">
                                        Book Flights &amp; Stays<br />
                                        <span className="text-[#E8C56E] italic font-medium">Across Saudi Arabia</span>
                                    </h2>
                                </div>
                            </div>
                            <p className="text-white/90 text-sm font-medium max-w-sm leading-relaxed">
                                Manage direct trips from Riyadh, Jeddah, and AlUla, save passenger details, and track your rewards in SAR.
                            </p>
                            <div className="flex items-center gap-4 pt-1">
                                <div className="flex items-center gap-2">
                                    <ShieldCheck className="w-4 h-4 text-[#E8C56E]" />
                                    <span className="text-[10px] font-extrabold text-white uppercase tracking-widest">MT LICENSED</span>
                                </div>
                                <div className="w-px h-3 bg-white/30" />
                                <div className="flex items-center gap-2">
                                    <Star className="w-4 h-4 text-[#E8C56E]" />
                                    <span className="text-[10px] font-extrabold text-white uppercase tracking-widest">IATA</span>
                                </div>
                                <div className="w-px h-3 bg-white/30" />
                                <span className="text-[10px] font-extrabold text-white uppercase tracking-widest">MADA &amp; SAMA</span>
                            </div>
                        </div>
                    </div>
                </div>

                {/* ═══ RIGHT: Clean Light Alabaster Auth Panel ═══ */}
                <div className="w-full md:w-[55%] min-h-screen flex flex-col bg-[#FAF7F0] md:border-l border-[#E6DEC8]">
                    <div className="flex items-center justify-end px-8 md:px-12 pt-8">
                        <button onClick={step === 'login' || step === 'register' ? () => navigate('/') : goBack}
                            className="flex items-center gap-3 px-6 py-2.5 bg-white hover:bg-[#0B4232] text-[#0B4232] hover:text-white font-bold text-xs uppercase tracking-wider rounded-full transition-all border border-[#E6DEC8] group shadow-sm">
                            <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" /> Back
                        </button>
                    </div>

                    <div className="flex-1 flex flex-col justify-center px-6 md:px-14 py-6 max-w-xl mx-auto w-full">

                        {/* ════ LOGIN ════ */}
                        {step === 'login' && (
                            <div className="animate-in fade-in slide-in-from-right-4 duration-500">
                                <div className="mb-8">
                                    <span className="text-[11px] font-extrabold uppercase tracking-[0.2em] text-[#9C721B] block mb-2">Account Sign In</span>
                                    <h1 className="font-display text-4xl md:text-5xl font-bold text-[#0F241D] tracking-tight mb-1">Welcome <span className="text-[#0B4232] italic">Back</span></h1>
                                    <p className="text-[#4F635B] text-sm">Sign in to manage bookings and saved travelers</p>
                                </div>

                                <div className="bg-white border border-[#E6DEC8] shadow-sm rounded-3xl p-7 space-y-5">
                                    <form onSubmit={handleEmailLogin} className="space-y-5">
                                        <div className="relative group">
                                            <label className="text-[11px] font-bold text-[#0B4232] uppercase tracking-wider block mb-1.5">Email Address</label>
                                            <div className="relative">
                                                <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-[#9C721B]" />
                                                <input type="email" placeholder="name@example.com" value={email} onChange={e => setEmail(e.target.value)} required
                                                    className="w-full h-14 bg-[#FAF7F0] border border-[#E6DEC8] rounded-2xl pl-12 pr-5 text-[#0F241D] focus:outline-none focus:border-[#0B4232] transition-all text-sm font-semibold placeholder:text-[#8E9B95]" />
                                            </div>
                                        </div>
                                        <div className="relative group">
                                            <label className="text-[11px] font-bold text-[#0B4232] uppercase tracking-wider block mb-1.5">Password (Optional for OTP)</label>
                                            <div className="relative">
                                                <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-[#9C721B]" />
                                                <input type="password" placeholder="••••••••" value={password} onChange={e => setPassword(e.target.value)}
                                                    className="w-full h-14 bg-[#FAF7F0] border border-[#E6DEC8] rounded-2xl pl-12 pr-5 text-[#0F241D] focus:outline-none focus:border-[#0B4232] transition-all text-sm font-semibold placeholder:text-[#8E9B95]" />
                                            </div>
                                        </div>
                                        <div className="flex items-center justify-between">
                                            <span className="text-[11px] font-bold text-emerald-700 uppercase tracking-wider flex items-center gap-1.5"><span className="w-1.5 h-1.5 rounded-full bg-emerald-600" /> OTP Protected</span>
                                            <button type="button" onClick={() => setStep('phone-details')} className="text-xs font-bold text-[#0B4232] hover:underline">Use Phone SMS Instead</button>
                                        </div>

                                        {otpError && <p className="text-xs font-bold text-rose-700 text-center bg-rose-50 border border-rose-200 p-3 rounded-xl">{otpError}</p>}

                                        <button type="submit" disabled={sendingOtp || !emailValid}
                                            className="w-full h-14 bg-[#0B4232] text-white font-bold rounded-2xl hover:bg-[#083326] transition-all disabled:opacity-45 shadow-md text-xs uppercase tracking-wider"
                                        >
                                            {sendingOtp ? 'Sending Code...' : 'Sign In with Email'}
                                        </button>
                                    </form>
                                </div>

                                <div className="relative flex items-center my-6">
                                    <div className="flex-grow border-t border-[#E6DEC8]" />
                                    <span className="flex-shrink-0 mx-4 text-[#5B6E66] text-[10px] font-extrabold uppercase tracking-wider">or continue with</span>
                                    <div className="flex-grow border-t border-[#E6DEC8]" />
                                </div>

                                <SocialButtons />

                                <div className="text-center space-y-3 mt-6">
                                    <p className="text-sm text-[#4F635B]">
                                        New to Arabia Beyond? <button onClick={() => { setStep('register'); setOtpError(''); }} className="text-[#0B4232] font-bold hover:underline">Create Account</button>
                                    </p>
                                    <Link to="/admin" className="inline-flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wider text-[#5B6E66] hover:text-[#0B4232] transition-colors">
                                        <Shield className="w-3 h-3" /> Operations Portal
                                    </Link>
                                </div>
                            </div>
                        )}

                        {/* ════ REGISTER ════ */}
                        {step === 'register' && (
                            <div className="animate-in fade-in slide-in-from-right-4 duration-500 space-y-6">
                                <div>
                                    <span className="text-[11px] font-extrabold uppercase tracking-[0.2em] text-[#9C721B] block mb-2">New Account</span>
                                    <h1 className="font-display text-4xl md:text-5xl font-bold text-[#0F241D] tracking-tight mb-1">Create Your Account</h1>
                                    <p className="text-[#4F635B] text-sm">Save passenger details and earn points on every booking</p>
                                </div>

                                <form onSubmit={handleRegister} className="bg-white border border-[#E6DEC8] shadow-sm rounded-3xl p-7 space-y-4">
                                    <div>
                                        <label className="text-[11px] font-bold text-[#0B4232] uppercase tracking-wider block mb-1.5">Full Name</label>
                                        <div className="relative">
                                            <UserIcon className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-[#9C721B]" />
                                            <input type="text" placeholder="e.g. Abdullah Al-Rashid" value={registerName} onChange={e => setRegisterName(e.target.value)} required
                                                className="w-full h-14 bg-[#FAF7F0] border border-[#E6DEC8] rounded-2xl pl-12 pr-5 text-[#0F241D] focus:outline-none focus:border-[#0B4232] transition-all text-sm font-semibold placeholder:text-[#8E9B95]" />
                                        </div>
                                    </div>
                                    <div>
                                        <label className="text-[11px] font-bold text-[#0B4232] uppercase tracking-wider block mb-1.5">Email Address</label>
                                        <div className="relative">
                                            <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-[#9C721B]" />
                                            <input type="email" placeholder="your@email.com" value={email} onChange={e => setEmail(e.target.value)} required
                                                className="w-full h-14 bg-[#FAF7F0] border border-[#E6DEC8] rounded-2xl pl-12 pr-5 text-[#0F241D] focus:outline-none focus:border-[#0B4232] transition-all text-sm font-semibold placeholder:text-[#8E9B95]" />
                                        </div>
                                    </div>
                                    <div>
                                        <label className="text-[11px] font-bold text-[#0B4232] uppercase tracking-wider block mb-1.5">Password (Optional)</label>
                                        <div className="relative">
                                            <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-[#9C721B]" />
                                            <input type="password" placeholder="••••••••••••" value={password} onChange={e => setPassword(e.target.value)}
                                                className="w-full h-14 bg-[#FAF7F0] border border-[#E6DEC8] rounded-2xl pl-12 pr-5 text-[#0F241D] focus:outline-none focus:border-[#0B4232] transition-all text-sm font-semibold placeholder:text-[#8E9B95]" />
                                        </div>
                                    </div>

                                    {otpError && <p className="text-xs font-bold text-rose-700 text-center bg-rose-50 border border-rose-200 p-3 rounded-xl">{otpError}</p>}

                                    <button type="submit" disabled={sendingOtp || !emailValid}
                                        className="w-full h-14 bg-[#0B4232] text-white font-bold rounded-2xl hover:bg-[#083326] transition-all disabled:opacity-45 text-xs uppercase tracking-wider shadow-md"
                                    >
                                        {sendingOtp ? 'Creating...' : 'Create Account'}
                                    </button>
                                </form>

                                <p className="text-center text-sm text-[#4F635B]">
                                    Already registered? <button onClick={() => { setStep('login'); setOtpError(''); }} className="text-[#0B4232] font-bold hover:underline">Sign In</button>
                                </p>
                            </div>
                        )}

                        {/* ════ PHONE ════ */}
                        {step === 'phone-details' && (
                            <div className="animate-in fade-in slide-in-from-right-4 duration-500 space-y-6">
                                <div>
                                    <h1 className="font-display text-4xl font-bold text-[#0F241D] tracking-tight mb-1">Mobile Sign In</h1>
                                    <p className="text-[#4F635B] text-sm">Verify your mobile number via SMS</p>
                                </div>
                                <div className="bg-white border border-[#E6DEC8] shadow-sm rounded-3xl p-7 space-y-4" ref={pickerRef}>
                                    <button type="button" onClick={() => setShowCountryPicker(!showCountryPicker)}
                                        className="w-full h-14 flex items-center justify-between bg-[#FAF7F0] border border-[#E6DEC8] rounded-2xl px-5 text-sm transition-all hover:border-[#0B4232]"
                                    >
                                        <div className="flex items-center gap-3">
                                            <span className="text-xl">{selectedCountry.flag}</span>
                                            <span className="font-bold text-[#0F241D]">{selectedCountry.dialCode}</span>
                                        </div>
                                        <span className="text-[#0B4232] text-xs font-bold uppercase tracking-wider">{selectedCountry.name}</span>
                                    </button>
                                    {showCountryPicker && (
                                        <div className="bg-white border border-[#E6DEC8] rounded-2xl shadow-2xl z-[100] w-full max-h-[250px] overflow-hidden">
                                            <div className="p-3 border-b border-[#EFE9DB]">
                                                <input type="text" placeholder="Search country..." value={countrySearch} onChange={e => setCountrySearch(e.target.value)} autoFocus
                                                    className="w-full bg-[#FAF7F0] border border-[#E6DEC8] rounded-xl px-4 py-2 text-xs text-[#0F241D] focus:outline-none focus:border-[#0B4232]" />
                                            </div>
                                            <div className="max-h-[180px] overflow-y-auto p-2">
                                                {filteredCountries.map(c => (
                                                    <button key={c.code + c.dialCode} type="button"
                                                        onClick={() => { setCountryCode(c.dialCode); setShowCountryPicker(false); setCountrySearch(''); }}
                                                        className={`w-full text-left px-3 py-2.5 flex items-center gap-3 rounded-xl hover:bg-[#FAF7F0] transition-colors text-sm ${countryCode === c.dialCode ? 'bg-[#EDF5F2] text-[#0B4232] font-bold' : 'text-[#0F241D]'}`}
                                                    >
                                                        <span className="text-lg">{c.flag}</span>
                                                        <span className="flex-1 text-xs font-bold">{c.name}</span>
                                                        <span className="text-[#0B4232] font-mono text-xs">{c.dialCode}</span>
                                                    </button>
                                                ))}
                                            </div>
                                        </div>
                                    )}
                                    <input type="tel" placeholder={selectedCountry.format || '5X XXX XXXX'} value={phone}
                                        maxLength={selectedCountry.phoneLength + 3}
                                        onChange={e => setPhone(e.target.value.replace(/[^\d\s]/g, ''))}
                                        onKeyDown={e => { if (e.key === 'Enter' && phoneValid) sendPhoneOtp(); }}
                                        autoFocus
                                        className="w-full h-14 bg-[#FAF7F0] border border-[#E6DEC8] rounded-2xl px-5 text-[#0F241D] text-lg font-bold focus:outline-none focus:border-[#0B4232] transition-all"
                                    />
                                    <button onClick={sendPhoneOtp} disabled={sendingOtp || !phoneValid}
                                        className="w-full h-14 bg-[#0B4232] text-white font-bold rounded-2xl hover:bg-[#083326] transition-all disabled:opacity-45 text-xs uppercase tracking-wider shadow-md"
                                    >
                                        {sendingOtp ? 'Sending...' : 'Send SMS Code'}
                                    </button>
                                </div>
                            </div>
                        )}

                        {/* ════ OTP ════ */}
                        {step === 'otp' && (
                            <div className="animate-in fade-in slide-in-from-right-4 duration-500">
                                <div className="mb-8">
                                    <h1 className="font-display text-4xl md:text-5xl font-bold text-[#0F241D] tracking-tight mb-1">Verify <span className="text-[#0B4232]">Account</span></h1>
                                    <p className="text-[#4F635B] text-sm">Enter the 6-digit verification code sent to you</p>
                                </div>

                                <div className="bg-white border border-[#E6DEC8] shadow-sm rounded-3xl p-8 space-y-6">
                                    <div className="flex justify-between gap-2">
                                        {otpCode.map((d, i) => (
                                            <input key={i} ref={el => { otpRefs.current[i] = el; }} type="text" inputMode="numeric" maxLength={1} value={d}
                                                onChange={e => handleOtpChange(i, e.target.value)}
                                                onKeyDown={e => handleOtpKeyDown(i, e)}
                                                onPaste={i === 0 ? handleOtpPaste : undefined}
                                                autoFocus={i === 0}
                                                className="w-11 sm:w-12 h-14 sm:h-16 text-center text-2xl font-black border border-[#D4C7A9] rounded-xl focus:border-[#0B4232] focus:ring-2 focus:ring-[#0B4232]/20 focus:outline-none transition-all bg-[#FAF7F0] text-[#0F241D]"
                                            />
                                        ))}
                                    </div>

                                    {otpError && <p className="text-xs font-bold text-rose-700 text-center bg-rose-50 border border-rose-200 p-3 rounded-xl">{otpError}</p>}

                                    <div className="bg-[#FAF7F0] border border-[#E6DEC8] rounded-xl p-3 text-center">
                                        <p className="text-[11px] font-bold text-[#4F635B] uppercase tracking-wider flex items-center justify-center gap-2">
                                            <Shield className="w-3.5 h-3.5 text-[#0B4232]" /> Demo Code: <span className="text-[#0B4232] font-black underline cursor-pointer" onClick={() => {
                                                setOtpCode(['0','0','0','0','0','0']);
                                                otpRefs.current[5]?.focus();
                                            }}>000000</span>
                                        </p>
                                    </div>

                                    <button onClick={verifyOtp} disabled={otpLoading || otpCode.join('').length !== 6}
                                        className="w-full h-14 bg-[#0B4232] text-white font-bold rounded-2xl hover:bg-[#083326] transition-all disabled:opacity-45 text-xs uppercase tracking-wider shadow-md"
                                    >
                                        {otpLoading ? 'Verifying...' : 'Verify & Continue'}
                                    </button>

                                    <div className="text-center">
                                        {cooldown > 0 ? (
                                            <p className="text-[11px] font-bold text-[#5B6E66] uppercase tracking-wider">Resend in {cooldown}s</p>
                                        ) : (
                                            <button onClick={channel === 'email' ? () => handleEmailLogin({ preventDefault: () => {} } as any) : sendPhoneOtp}
                                                disabled={sendingOtp} className="text-xs font-bold text-[#0B4232] uppercase tracking-wider hover:underline flex items-center justify-center gap-2 mx-auto">
                                                <Sparkles className="w-3 h-3" /> Resend Code
                                            </button>
                                        )}
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* ════ PROFILE ════ */}
                        {step === 'profile' && (
                            <div className="animate-in fade-in slide-in-from-right-4 duration-500">
                                <div className="mb-8">
                                    <h1 className="font-display text-4xl md:text-5xl font-bold text-[#0F241D] tracking-tight mb-1">Your <span className="text-[#0B4232]">Profile</span></h1>
                                    <p className="text-[#4F635B] text-sm">Complete your profile for faster checkouts</p>
                                </div>

                                <div className="bg-white border border-[#E6DEC8] shadow-sm rounded-3xl p-7">
                                    <form onSubmit={submitProfile} className="space-y-5">
                                        <div>
                                            <label className="text-[11px] font-bold text-[#0B4232] uppercase tracking-wider block mb-1.5">Full Name</label>
                                            <div className="relative">
                                                <UserIcon className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-[#9C721B]" />
                                                <input type="text" required value={profileName} onChange={e => setProfileName(e.target.value)} placeholder="e.g. Abdullah Al-Rashid"
                                                    className="w-full h-14 bg-[#FAF7F0] border border-[#E6DEC8] rounded-2xl pl-12 pr-5 text-[#0F241D] focus:outline-none focus:border-[#0B4232] transition-all text-sm font-semibold placeholder:text-[#8E9B95]" />
                                            </div>
                                        </div>
                                        <div className="grid grid-cols-2 gap-4">
                                            <div>
                                                <label className="text-[11px] font-bold text-[#0B4232] uppercase tracking-wider block mb-1.5">Date of Birth</label>
                                                <input type="date" required value={profileDob} onChange={e => setProfileDob(e.target.value)}
                                                    className="w-full h-14 bg-[#FAF7F0] border border-[#E6DEC8] rounded-2xl px-4 text-[#0F241D] focus:outline-none focus:border-[#0B4232] transition-all text-sm font-semibold" />
                                            </div>
                                            <div>
                                                <label className="text-[11px] font-bold text-[#0B4232] uppercase tracking-wider block mb-1.5">Gender</label>
                                                <select required value={profileGender} onChange={e => setProfileGender(e.target.value as any)}
                                                    className="w-full h-14 bg-[#FAF7F0] border border-[#E6DEC8] rounded-2xl px-4 text-[#0F241D] focus:outline-none focus:border-[#0B4232] transition-all text-sm font-semibold appearance-none pr-10">
                                                    <option value="" disabled>Select</option>
                                                    <option value="male">Male</option>
                                                    <option value="female">Female</option>
                                                    <option value="other">Other</option>
                                                    <option value="prefer_not_to_say">Prefer not to say</option>
                                                </select>
                                            </div>
                                        </div>
                                        <div className="grid grid-cols-2 gap-4">
                                            <div>
                                                <label className="text-[11px] font-bold text-[#0B4232] uppercase tracking-wider block mb-1.5">Nationality</label>
                                                <input type="text" required value={profileNationality} onChange={e => setProfileNationality(e.target.value)} placeholder="e.g. Saudi Arabian"
                                                    className="w-full h-14 bg-[#FAF7F0] border border-[#E6DEC8] rounded-2xl px-4 text-[#0F241D] focus:outline-none focus:border-[#0B4232] transition-all text-sm font-semibold placeholder:text-[#8E9B95]" />
                                            </div>
                                            <div>
                                                <label className="text-[11px] font-bold text-[#0B4232] uppercase tracking-wider block mb-1.5">City</label>
                                                <input type="text" required value={profileStateProvince} onChange={e => setProfileStateProvince(e.target.value)} placeholder="e.g. Riyadh"
                                                    className="w-full h-14 bg-[#FAF7F0] border border-[#E6DEC8] rounded-2xl px-4 text-[#0F241D] focus:outline-none focus:border-[#0B4232] transition-all text-sm font-semibold placeholder:text-[#8E9B95]" />
                                            </div>
                                        </div>

                                        {otpError && <p className="text-xs font-bold text-rose-700 text-center bg-rose-50 border border-rose-200 p-3 rounded-xl">{otpError}</p>}

                                        <button type="submit" disabled={profileLoading}
                                            className="w-full h-14 bg-[#0B4232] text-white font-bold rounded-2xl hover:bg-[#083326] transition-all disabled:opacity-45 shadow-md text-xs uppercase tracking-wider mt-2"
                                        >
                                            {profileLoading ? 'Saving...' : 'Complete Profile'}
                                        </button>
                                    </form>
                                </div>
                            </div>
                        )}
                    </div>

                    <div className="px-10 pb-6 flex items-center justify-between border-t border-[#E6DEC8] pt-4">
                        <div className="flex items-center gap-2">
                            <div className="w-7 h-7 bg-[#0B4232] rounded-lg flex items-center justify-center text-[9px] text-[#E8C56E] font-black">4.9</div>
                            <span className="text-[11px] font-bold text-[#5B6E66] uppercase tracking-wider">Verified Guest Rating</span>
                        </div>
                        <div className="flex items-center gap-4 text-[10px] font-extrabold text-[#9C721B]">
                            <span>MT</span>
                            <span>MADA</span>
                            <span>IATA</span>
                        </div>
                    </div>
                </div>

            <style>{`
                .font-display { font-family: 'Cormorant Garamond', Georgia, serif; }
                select {
                    background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 24 24' stroke='%230B4232'%3E%3Cpath stroke-linecap='round' stroke-linejoin='round' stroke-width='2' d='M19 9l-7 7-7-7'%3E%3C/path%3E%3C/svg%3E");
                    background-repeat: no-repeat;
                    background-position: right 1rem center;
                    background-size: 1rem;
                }
            `}</style>
        </div>
    );
}