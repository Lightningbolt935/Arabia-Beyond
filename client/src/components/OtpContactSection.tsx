import { useState, useEffect, useRef } from 'react';

const BASE = (import.meta.env && import.meta.env.VITE_API_BASE) || '';

interface Country {
    name: string; code: string; dialCode: string; flag: string;
    phoneLength: number; format?: string;
}

interface Props {
    email: string; setEmail: (v: string) => void;
    phone: string; setPhone: (v: string) => void;
    altPhone: string; setAltPhone: (v: string) => void;
    countryCode: string; setCountryCode: (v: string) => void;
    emailVerified: boolean; setEmailVerified: (v: boolean) => void;
    phoneVerified: boolean; setPhoneVerified: (v: boolean) => void;
    showErrors: boolean;
    errors: Record<string, string>;
    errCls: (field: string) => string;
}

export default function OtpContactSection({
    email, setEmail, phone, setPhone, altPhone, setAltPhone,
    countryCode, setCountryCode, emailVerified, setEmailVerified,
    phoneVerified, setPhoneVerified, showErrors, errors, errCls,
}: Props) {
    const FALLBACK_COUNTRIES: Country[] = [
        { name: 'Saudi Arabia', code: 'SA', dialCode: '+966', flag: '🇸🇦', phoneLength: 9, format: 'XX XXX XXXX' },
        { name: 'United Arab Emirates', code: 'AE', dialCode: '+971', flag: '🇦🇪', phoneLength: 9, format: 'XX XXX XXXX' },
        { name: 'Qatar', code: 'QA', dialCode: '+974', flag: '🇶🇦', phoneLength: 8, format: 'XXXX XXXX' },
        { name: 'Kuwait', code: 'KW', dialCode: '+965', flag: '🇰🇼', phoneLength: 8, format: 'XXXX XXXX' },
        { name: 'Bahrain', code: 'BH', dialCode: '+973', flag: '🇧🇭', phoneLength: 8, format: 'XXXX XXXX' },
        { name: 'Oman', code: 'OM', dialCode: '+968', flag: '🇴🇲', phoneLength: 8, format: 'XXXX XXXX' },
        { name: 'United Kingdom', code: 'GB', dialCode: '+44', flag: '🇬🇧', phoneLength: 10, format: 'XXXX XXXXXX' },
        { name: 'India', code: 'IN', dialCode: '+91', flag: '🇮🇳', phoneLength: 10, format: 'XXXXX XXXXX' },
        { name: 'United States', code: 'US', dialCode: '+1', flag: '🇺🇸', phoneLength: 10, format: '(XXX) XXX-XXXX' },
        { name: 'Canada', code: 'CA', dialCode: '+1', flag: '🇨🇦', phoneLength: 10, format: '(XXX) XXX-XXXX' },
        { name: 'Australia', code: 'AU', dialCode: '+61', flag: '🇦🇺', phoneLength: 9, format: 'XXX XXX XXX' },
        { name: 'Germany', code: 'DE', dialCode: '+49', flag: '🇩🇪', phoneLength: 11, format: 'XXXX XXXXXXX' },
        { name: 'France', code: 'FR', dialCode: '+33', flag: '🇫🇷', phoneLength: 9, format: 'X XX XX XX XX' },
        { name: 'Italy', code: 'IT', dialCode: '+39', flag: '🇮🇹', phoneLength: 10, format: 'XXX XXX XXXX' },
        { name: 'Spain', code: 'ES', dialCode: '+34', flag: '🇪🇸', phoneLength: 9, format: 'XXX XXX XXX' },
        { name: 'Turkey', code: 'TR', dialCode: '+90', flag: '🇹🇷', phoneLength: 10, format: 'XXX XXX XXXX' },
        { name: 'Singapore', code: 'SG', dialCode: '+65', flag: '🇸🇬', phoneLength: 8, format: 'XXXX XXXX' },
        { name: 'Malaysia', code: 'MY', dialCode: '+60', flag: '🇲🇾', phoneLength: 10, format: 'XX XXXX XXXX' },
        { name: 'Thailand', code: 'TH', dialCode: '+66', flag: '🇹🇭', phoneLength: 9, format: 'XX XXX XXXX' },
        { name: 'Japan', code: 'JP', dialCode: '+81', flag: '🇯🇵', phoneLength: 10, format: 'XX XXXX XXXX' },
        { name: 'South Korea', code: 'KR', dialCode: '+82', flag: '🇰🇷', phoneLength: 10, format: 'XX XXXX XXXX' },
        { name: 'China', code: 'CN', dialCode: '+86', flag: '🇨🇳', phoneLength: 11, format: 'XXX XXXX XXXX' },
        { name: 'Indonesia', code: 'ID', dialCode: '+62', flag: '🇮🇩', phoneLength: 11, format: 'XXX XXXX XXXX' },
        { name: 'Pakistan', code: 'PK', dialCode: '+92', flag: '🇵🇰', phoneLength: 10, format: 'XXX XXXXXXX' },
        { name: 'Bangladesh', code: 'BD', dialCode: '+880', flag: '🇧🇩', phoneLength: 10, format: 'XXXX XXXXXX' },
        { name: 'Sri Lanka', code: 'LK', dialCode: '+94', flag: '🇱🇰', phoneLength: 9, format: 'XX XXX XXXX' },
        { name: 'Nepal', code: 'NP', dialCode: '+977', flag: '🇳🇵', phoneLength: 10, format: 'XXXX XXXXXX' },
        { name: 'Nigeria', code: 'NG', dialCode: '+234', flag: '🇳🇬', phoneLength: 10, format: 'XXX XXX XXXX' },
        { name: 'South Africa', code: 'ZA', dialCode: '+27', flag: '🇿🇦', phoneLength: 9, format: 'XX XXX XXXX' },
        { name: 'Egypt', code: 'EG', dialCode: '+20', flag: '🇪🇬', phoneLength: 10, format: 'XX XXXX XXXX' },
        { name: 'Kenya', code: 'KE', dialCode: '+254', flag: '🇰🇪', phoneLength: 9, format: 'XXX XXXXXX' },
        { name: 'Brazil', code: 'BR', dialCode: '+55', flag: '🇧🇷', phoneLength: 11, format: '(XX) XXXXX-XXXX' },
        { name: 'Mexico', code: 'MX', dialCode: '+52', flag: '🇲🇽', phoneLength: 10, format: 'XX XXXX XXXX' },
        { name: 'Russia', code: 'RU', dialCode: '+7', flag: '🇷🇺', phoneLength: 10, format: 'XXX XXX XX XX' },
        { name: 'Philippines', code: 'PH', dialCode: '+63', flag: '🇵🇭', phoneLength: 10, format: 'XXX XXX XXXX' },
        { name: 'Vietnam', code: 'VN', dialCode: '+84', flag: '🇻🇳', phoneLength: 9, format: 'XX XXX XXXX' },
        { name: 'Netherlands', code: 'NL', dialCode: '+31', flag: '🇳🇱', phoneLength: 9, format: 'X XXXX XXXX' },
        { name: 'Belgium', code: 'BE', dialCode: '+32', flag: '🇧🇪', phoneLength: 9, format: 'XXX XX XX XX' },
        { name: 'Switzerland', code: 'CH', dialCode: '+41', flag: '🇨🇭', phoneLength: 9, format: 'XX XXX XX XX' },
        { name: 'Portugal', code: 'PT', dialCode: '+351', flag: '🇵🇹', phoneLength: 9, format: 'XXX XXX XXX' },
        { name: 'Ireland', code: 'IE', dialCode: '+353', flag: '🇮🇪', phoneLength: 9, format: 'XX XXX XXXX' },
        { name: 'New Zealand', code: 'NZ', dialCode: '+64', flag: '🇳🇿', phoneLength: 9, format: 'XX XXX XXXX' },
        { name: 'Qatar', code: 'QA', dialCode: '+974', flag: '🇶🇦', phoneLength: 8, format: 'XXXX XXXX' },
        { name: 'Bahrain', code: 'BH', dialCode: '+973', flag: '🇧🇭', phoneLength: 8, format: 'XXXX XXXX' },
        { name: 'Kuwait', code: 'KW', dialCode: '+965', flag: '🇰🇼', phoneLength: 8, format: 'XXXX XXXX' },
        { name: 'Oman', code: 'OM', dialCode: '+968', flag: '🇴🇲', phoneLength: 8, format: 'XXXX XXXX' },
    ];

    const [countries, setCountries] = useState<Country[]>(FALLBACK_COUNTRIES);
    const [showCountryPicker, setShowCountryPicker] = useState(false);
    const [countrySearch, setCountrySearch] = useState('');
    const [otpModal, setOtpModal] = useState<null | 'email' | 'sms'>(null);
    const [otpCode, setOtpCode] = useState(['', '', '', '', '', '']);
    const [otpLoading, setOtpLoading] = useState(false);
    const [otpMessage, setOtpMessage] = useState('');
    const [otpError, setOtpError] = useState('');
    const [cooldown, setCooldown] = useState(0);
    const otpRefs = useRef<(HTMLInputElement | null)[]>([]);
    const pickerRef = useRef<HTMLDivElement>(null);

    const selectedCountry = countries.find(c => c.dialCode === countryCode)
        || FALLBACK_COUNTRIES[0];

    // Fetch country data (overrides fallback if backend available)
    useEffect(() => {
        fetch(`${BASE}/api/otp/countries`)
            .then(r => r.json())
            .then(d => { if (d.countries?.length) setCountries(d.countries); })
            .catch(() => { /* keep fallback */ });
    }, []);

    // Close country picker on outside click
    useEffect(() => {
        const handler = (e: MouseEvent) => {
            if (pickerRef.current && !pickerRef.current.contains(e.target as Node)) setShowCountryPicker(false);
        };
        document.addEventListener('mousedown', handler);
        return () => document.removeEventListener('mousedown', handler);
    }, []);

    // Cooldown timer
    useEffect(() => {
        if (cooldown <= 0) return;
        const t = setTimeout(() => setCooldown(c => c - 1), 1000);
        return () => clearTimeout(t);
    }, [cooldown]);

    const digitsOnly = phone.replace(/\D/g, '');
    const phoneValid = digitsOnly.length === selectedCountry.phoneLength;
    const emailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

    // Send OTP
    async function requestOtp(channel: 'email' | 'sms') {
        const target = channel === 'email' ? email : `${countryCode}${digitsOnly}`;
        setOtpLoading(true); setOtpError(''); setOtpMessage('');
        setOtpCode(['', '', '', '', '', '']);
        try {
            const res = await fetch(`${BASE}/api/otp/send`, {
                method: 'POST', headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ target, channel }),
            });
            const data = await res.json();
            if (data.success) {
                setOtpModal(channel);
                setOtpMessage(data.message);
                setCooldown(30);
            } else {
                setOtpError(data.message || 'Failed to send OTP');
            }
        } catch { setOtpError('Network error'); }
        setOtpLoading(false);
    }

    // Verify OTP
    async function submitOtp() {
        if (!otpModal) return;
        const code = otpCode.join('');
        if (code.length !== 6) { setOtpError('Please enter the full 6-digit code'); return; }
        const target = otpModal === 'email' ? email : `${countryCode}${digitsOnly}`;
        setOtpLoading(true); setOtpError('');
        try {
            const res = await fetch(`${BASE}/api/otp/verify`, {
                method: 'POST', headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ target, channel: otpModal, code }),
            });
            const data = await res.json();
            if (data.success) {
                if (otpModal === 'email') setEmailVerified(true);
                else setPhoneVerified(true);
                setOtpModal(null);
            } else { setOtpError(data.message || 'Invalid OTP'); }
        } catch { setOtpError('Network error'); }
        setOtpLoading(false);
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
    }
    function handleOtpPaste(e: React.ClipboardEvent) {
        e.preventDefault();
        const text = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
        const next = [...otpCode];
        for (let i = 0; i < 6; i++) next[i] = text[i] || '';
        setOtpCode(next);
        const focusIdx = Math.min(text.length, 5);
        otpRefs.current[focusIdx]?.focus();
    }

    const filteredCountries = countries.filter(c =>
        c.name.toLowerCase().includes(countrySearch.toLowerCase()) ||
        c.dialCode.includes(countrySearch) ||
        c.code.toLowerCase().includes(countrySearch.toLowerCase())
    );

    return (
        <>
            <div className="bg-white border border-[#E6DEC8] shadow-sm rounded-3xl p-7">
                <h2 className="font-display text-2xl font-bold text-[#0F241D] mb-1">Contact &amp; E-Ticket Details</h2>
                <p className="text-xs text-[#5B6E66] mb-6">Your booking confirmation and boarding updates will be sent here</p>

                {/* Email Row */}
                <div className="mb-5">
                    <label className="text-xs text-[#0B4232] mb-1.5 block font-bold uppercase tracking-wider">Email Address *</label>
                    <div className="flex gap-3">
                        <div className="flex-1 relative">
                            <input type="email" placeholder="your@email.com" value={email}
                                onChange={e => { setEmail(e.target.value); setEmailVerified(false); }}
                                className={`w-full bg-[#FAF7F0] text-[#0F241D] border rounded-xl px-4 py-3 text-base focus:outline-none focus:ring-2 placeholder-[#8E9B95] transition-all ${emailVerified ? 'border-emerald-500 ring-2 ring-emerald-500/20' : 'border-[#E6DEC8] focus:border-[#0B4232] focus:ring-[#0B4232]/15'} ${errCls('email')}`}
                            />
                            {emailVerified && (
                                <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-1 text-emerald-700">
                                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" /></svg>
                                    <span className="text-xs font-bold">Verified</span>
                                </div>
                            )}
                        </div>
                        {!emailVerified && (
                            <button type="button" onClick={() => emailValid && requestOtp('email')}
                                disabled={!emailValid || otpLoading}
                                className="px-5 py-3 bg-[#0B4232] text-white text-xs uppercase tracking-wider font-bold rounded-xl hover:bg-[#083326] transition-all disabled:opacity-40 whitespace-nowrap shadow-sm"
                            >
                                {otpLoading && otpModal === null ? 'Sending...' : 'Verify Email'}
                            </button>
                        )}
                    </div>
                    {showErrors && errors.email && <div className="field-error text-sm text-rose-600 mt-1">{errors.email}</div>}
                </div>

                {/* Phone Row */}
                <div className="mb-5">
                    <label className="text-xs text-[#0B4232] mb-1.5 block font-bold uppercase tracking-wider">Phone Number *</label>
                    <div className="flex flex-col sm:flex-row gap-3">
                        <div className="relative" ref={pickerRef}>
                            <button type="button" onClick={() => setShowCountryPicker(!showCountryPicker)}
                                className="flex items-center gap-2 bg-[#FAF7F0] border border-[#E6DEC8] rounded-xl px-3 py-3 text-base hover:border-[#0B4232] transition-all min-w-[120px] w-full sm:w-auto"
                            >
                                <span className="text-lg">{selectedCountry.flag}</span>
                                <span className="font-bold text-[#0F241D]">{selectedCountry.dialCode}</span>
                                <svg className={`w-3.5 h-3.5 text-[#0B4232] ml-auto sm:ml-0 transition-transform ${showCountryPicker ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                                </svg>
                            </button>

                            {showCountryPicker && (
                                <div className="absolute top-full left-0 mt-2 bg-white rounded-2xl shadow-2xl border border-[#E6DEC8] z-50 w-[300px] max-h-[320px] overflow-hidden animate-in fade-in slide-in-from-top-1">
                                    <div className="p-3 border-b border-[#EFE9DB]">
                                        <input type="text" placeholder="Search country..." value={countrySearch}
                                            onChange={e => setCountrySearch(e.target.value)} autoFocus
                                            className="w-full bg-[#FAF7F0] border border-[#E6DEC8] rounded-lg px-3 py-2 text-sm text-[#0F241D] placeholder-[#8E9B95] focus:outline-none focus:border-[#0B4232]"
                                        />
                                    </div>
                                    <div className="max-h-[240px] overflow-y-auto">
                                        {filteredCountries.map(c => (
                                            <button key={c.code + c.dialCode} type="button"
                                                onClick={() => { setCountryCode(c.dialCode); setShowCountryPicker(false); setCountrySearch(''); setPhoneVerified(false); }}
                                                className={`w-full text-left px-4 py-2.5 flex items-center gap-3 hover:bg-[#FAF7F0] text-sm transition-colors ${countryCode === c.dialCode ? 'bg-[#EDF5F2] font-bold' : ''}`}
                                            >
                                                <span className="text-lg">{c.flag}</span>
                                                <span className="flex-1 text-[#0F241D]">{c.name}</span>
                                                <span className="text-[#0B4232] font-mono text-xs">{c.dialCode}</span>
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>

                        <div className="flex-1 relative">
                            <input type="tel" placeholder={selectedCountry.format || 'Phone number'}
                                value={phone} maxLength={selectedCountry.phoneLength + 3}
                                onChange={e => { setPhone(e.target.value.replace(/[^\d\s]/g, '')); setPhoneVerified(false); }}
                                className={`w-full bg-[#FAF7F0] text-[#0F241D] border rounded-xl px-4 py-3 text-base focus:outline-none focus:ring-2 placeholder-[#8E9B95] transition-all ${phoneVerified ? 'border-emerald-500 ring-2 ring-emerald-500/20' : 'border-[#E6DEC8] focus:border-[#0B4232] focus:ring-[#0B4232]/15'} ${errCls('phone')}`}
                            />
                            {phoneVerified && (
                                <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-1 text-emerald-700">
                                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" /></svg>
                                    <span className="text-xs font-bold">Verified</span>
                                </div>
                            )}
                        </div>

                        {!phoneVerified && (
                            <button type="button" onClick={() => phoneValid && requestOtp('sms')}
                                disabled={!phoneValid || otpLoading}
                                className="px-5 py-3 bg-[#0B4232] text-white text-xs uppercase tracking-wider font-bold rounded-xl hover:bg-[#083326] transition-all disabled:opacity-40 whitespace-nowrap shadow-sm"
                            >
                                Verify Phone
                            </button>
                        )}
                    </div>
                    <div className="flex items-center justify-between mt-1.5">
                        <span className={`text-xs ${phoneValid ? 'text-emerald-700 font-semibold' : digitsOnly.length > 0 ? 'text-[#9C721B]' : 'text-[#6E7F78]'}`}>
                            {digitsOnly.length}/{selectedCountry.phoneLength} digits
                            {!phoneValid && digitsOnly.length > 0 && ` (${selectedCountry.name} requires ${selectedCountry.phoneLength})`}
                        </span>
                    </div>
                    {showErrors && errors.phone && <div className="field-error text-sm text-rose-600 mt-1">{errors.phone}</div>}
                </div>

                {/* Alt Phone */}
                <div>
                    <label className="text-xs text-[#0B4232] mb-1.5 block font-bold uppercase tracking-wider">Alternate Phone (optional)</label>
                    <div className="flex gap-3">
                        <div className="flex items-center gap-2 bg-[#FAF7F0] border border-[#E6DEC8] rounded-xl px-3 py-3 text-base min-w-[120px]">
                            <span className="text-lg">{selectedCountry.flag}</span>
                            <span className="font-bold text-[#0F241D]">{selectedCountry.dialCode}</span>
                        </div>
                        <input type="tel" placeholder="Alternate number" value={altPhone}
                            onChange={e => setAltPhone(e.target.value.replace(/[^\d\s]/g, ''))}
                            className="flex-1 bg-[#FAF7F0] text-[#0F241D] border border-[#E6DEC8] rounded-xl px-4 py-3 text-base focus:outline-none focus:ring-2 focus:ring-[#0B4232]/15 focus:border-[#0B4232] placeholder-[#8E9B95] transition-all"
                        />
                    </div>
                </div>

                {/* Verification badges */}
                {(emailVerified || phoneVerified) && (
                    <div className="flex flex-wrap gap-2 mt-5 pt-4 border-t border-[#EFE9DB]">
                        {emailVerified && (
                            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 bg-emerald-50 px-3 py-1.5 rounded-full border border-emerald-200">
                                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" /></svg>
                                Email Verified
                            </span>
                        )}
                        {phoneVerified && (
                            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 bg-emerald-50 px-3 py-1.5 rounded-full border border-emerald-200">
                                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" /></svg>
                                Phone Verified
                            </span>
                        )}
                    </div>
                )}
            </div>

            {/* OTP Modal */}
            {otpModal && (
                <div className="fixed inset-0 bg-black/55 backdrop-blur-sm z-50 flex items-center justify-center p-4" onClick={() => setOtpModal(null)}>
                    <div className="bg-white border border-[#E6DEC8] rounded-3xl shadow-2xl max-w-md w-full p-8 relative text-[#0F241D]" onClick={e => e.stopPropagation()}>
                        <button onClick={() => setOtpModal(null)} className="absolute top-4 right-4 text-[#5B6E66] hover:text-[#0B4232] transition-colors">
                            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                        </button>

                        {/* Top Icon */}
                        <div className="text-center mb-6">
                            <div className="w-16 h-16 mx-auto rounded-2xl flex items-center justify-center mb-4 bg-[#FAF7F0] border border-[#E6DEC8]">
                                {otpModal === 'email' ? (
                                    <svg className="w-8 h-8 text-[#0B4232]" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" /></svg>
                                ) : (
                                    <svg className="w-8 h-8 text-[#0B4232]" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 18h.01M8 21h8a2 2 0 002-2V5a2 2 0 00-2-2H8a2 2 0 00-2 2v14a2 2 0 002 2z" /></svg>
                                )}
                            </div>
                            <h3 className="font-display text-2xl font-bold text-[#0F241D]">Verify Your {otpModal === 'email' ? 'Email' : 'Phone'}</h3>
                            <p className="text-sm text-[#4F635B] mt-1">
                                We sent a 6-digit code to <strong className="text-[#0B4232]">{otpModal === 'email' ? email : `${countryCode} ${phone}`}</strong>
                            </p>
                        </div>

                        {/* OTP Input */}
                        <div className="flex justify-center gap-2.5 mb-6">
                            {otpCode.map((d, i) => (
                                <input key={i} ref={el => { otpRefs.current[i] = el; }} type="text" inputMode="numeric" maxLength={1}
                                    value={d} onChange={e => handleOtpChange(i, e.target.value)}
                                    onKeyDown={e => handleOtpKeyDown(i, e)} onPaste={i === 0 ? handleOtpPaste : undefined}
                                    className="w-12 h-14 text-center text-2xl font-black border border-[#D4C7A9] rounded-xl focus:border-[#0B4232] focus:ring-2 focus:ring-[#0B4232]/20 focus:outline-none transition-all bg-[#FAF7F0] text-[#0F241D]"
                                />
                            ))}
                        </div>

                        {otpMessage && !otpError && <p className="text-sm text-emerald-700 text-center mb-4 font-semibold">{otpMessage}</p>}
                        {otpError && <p className="text-sm text-rose-600 text-center mb-4 font-semibold">{otpError}</p>}

                        <button onClick={submitOtp} disabled={otpLoading || otpCode.join('').length !== 6}
                            className="w-full bg-[#0B4232] text-white font-bold text-xs uppercase tracking-wider py-4 rounded-xl hover:bg-[#083326] transition-all disabled:opacity-45 shadow-md mb-3"
                        >
                            {otpLoading ? 'Verifying...' : 'Verify Code'}
                        </button>

                        <div className="text-center">
                            <button onClick={() => otpModal && requestOtp(otpModal)} disabled={cooldown > 0 || otpLoading}
                                className="text-xs text-[#0B4232] font-bold uppercase tracking-wider hover:underline disabled:opacity-40 disabled:no-underline"
                            >
                                {cooldown > 0 ? `Resend in ${cooldown}s` : 'Resend Code'}
                            </button>
                        </div>

                        {/* Demo OTP hint */}
                        <div className="mt-6 bg-[#FAF7F0] border border-[#E6DEC8] rounded-xl p-3 text-center">
                            <p className="text-[11px] font-bold text-[#4F635B] uppercase tracking-wider flex items-center justify-center gap-2">
                                <span className="w-2 h-2 rounded-full bg-[#C4942E] animate-pulse"></span>
                                Demo Code: <span className="text-[#0B4232] font-black underline cursor-pointer" onClick={() => {
                                    setOtpCode(['0','0','0','0','0','0']);
                                    otpRefs.current[5]?.focus();
                                }}>000000</span>
                            </p>
                        </div>
                    </div>
                </div>
            )}
        </>
    );
}
