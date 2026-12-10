import { useState, useEffect } from 'react';
import type { AuthUser, SavedTraveler } from '../context/AuthContext';
import { useAuth } from '../context/AuthContext';
import { useAppSettings } from '../context/AppSettings';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, User, ShieldCheck, Users, Plus, Trash2, X, Sparkles, Globe, Calendar, FileText, AlertTriangle, CheckCircle } from 'lucide-react';
import Navbar from '../components/Navbar';

const BG_IMAGE = 'https://images.unsplash.com/photo-1506905925346-21bda4d32df4?auto=format&fit=crop&q=90&w=2560';

export default function EditProfilePage() {
    const { user, login } = useAuth();
    const { language } = useAppSettings();
    const navigate = useNavigate();

    const [isLoading, setIsLoading] = useState(false);
    const [successMsg, setSuccessMsg] = useState('');
    const [errorMsg, setErrorMsg] = useState('');

    const [formData, setFormData] = useState({
        name: '', gender: '', dob: '', nationality: '',
        passportNo: '', passportExpiry: '', passportIssueCountry: '',
    });

    const [savedTravelers, setSavedTravelers] = useState<SavedTraveler[]>([]);
    const [isAddingTraveler, setIsAddingTraveler] = useState(false);
    const initialTravelerState = {
        firstName: '', lastName: '', gender: 'male' as const, dob: '',
        passportNo: '', passportExpiry: '', passportIssueCountry: ''
    };
    const [newTraveler, setNewTraveler] = useState<Omit<SavedTraveler, 'id'>>(initialTravelerState);

    useEffect(() => {
        if (!user) { navigate('/'); return; }
        setFormData({
            name: user.name || '', gender: user.gender || '', dob: user.dob || '',
            nationality: user.nationality || '', passportNo: user.passportNo || '',
            passportExpiry: user.passportExpiry || '', passportIssueCountry: user.passportIssueCountry || '',
        });
        setSavedTravelers(user.savedTravelers || []);
    }, [user, navigate]);

    if (!user) return null;

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };
    const handleTravelerChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        setNewTraveler({ ...newTraveler, [e.target.name]: e.target.value });
    };
    const handleAddTraveler = () => {
        if (!newTraveler.firstName || !newTraveler.lastName) { setErrorMsg('First and Last name are required.'); return; }
        const traveler: SavedTraveler = { ...newTraveler, id: `trv_${Date.now()}_${Math.random().toString(36).substring(2, 9)}` };
        setSavedTravelers([...savedTravelers, traveler]);
        setNewTraveler(initialTravelerState);
        setIsAddingTraveler(false);
        setErrorMsg('');
    };
    const handleRemoveTraveler = (id: string) => { setSavedTravelers(savedTravelers.filter(t => t.id !== id)); };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsLoading(true); setErrorMsg(''); setSuccessMsg('');
        try {
            const res = await fetch('/api/auth/complete-profile', {
                method: 'POST', headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    provider: user.channel, identifier: user.identifier, name: formData.name,
                    gender: formData.gender, dob: formData.dob, nationality: formData.nationality,
                    passportNo: formData.passportNo, passportExpiry: formData.passportExpiry,
                    passportIssueCountry: formData.passportIssueCountry, savedTravelers,
                }),
            });
            const contentType = res.headers.get('content-type');
            let data: any = {};
            if (contentType && contentType.includes('application/json')) { data = await res.json(); }
            else { const text = await res.text(); throw new Error(text || `Server returned ${res.status}`); }
            if (!res.ok) throw new Error(data.error || 'Failed to update profile');
            if (data.user) {
                const updatedUser: AuthUser = { ...user, ...data.user };
                login(updatedUser);
                setSuccessMsg('Profile updated successfully!');
                setTimeout(() => setSuccessMsg(''), 3000);
            }
        } catch (err: any) { setErrorMsg(err.message || 'Network error'); }
        finally { setIsLoading(false); }
    };

    const initials = formData.name ? formData.name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2) : user.identifier.charAt(0).toUpperCase();

    // Shared input class
    const inputCls = "w-full h-13 bg-[#FAF7F0] border border-[#E6DEC8] rounded-2xl px-5 text-[#0F241D] focus:outline-none focus:border-[#0B4232] focus:ring-2 focus:ring-[#0B4232]/15 transition-all text-sm font-semibold placeholder:text-[#8E9B95]";

    return (
        <div className={`min-h-screen relative bg-[#FAF7F0] text-[#0F241D] ${language === 'ar' ? 'dir-rtl' : ''}`}>
            <Navbar />

            {/* Extreme Left Back Button */}
            <div className="fixed left-6 md:left-12 top-32 z-50">
                <button onClick={() => navigate('/')}
                    className="flex flex-col items-center gap-2 text-[#5B6E66] hover:text-[#0B4232] transition-all group">
                    <div className="w-12 h-12 rounded-2xl bg-white border border-[#E6DEC8] shadow-sm flex items-center justify-center group-hover:border-[#0B4232] transition-all">
                        <ArrowLeft className="w-5 h-5 group-hover:-translate-x-1 transition-transform" />
                    </div>
                    <span className="text-[9px] font-bold uppercase tracking-wider opacity-0 group-hover:opacity-100 transition-opacity">Home</span>
                </button>
            </div>

            <main className="max-w-[1000px] mx-auto px-4 md:px-6 py-8 relative z-10">
                {/* Header Section */}
                <div className="mb-10 flex flex-col md:flex-row items-center justify-between gap-6 border-b border-[#E6DEC8] pb-8 mt-12 md:mt-0">
                        <div>
                            <p className="text-[11px] font-extrabold uppercase tracking-[0.2em] text-[#9C721B] mb-1">Traveler Account</p>
                            <h1 className="font-display text-4xl md:text-5xl text-[#0F241D] tracking-tight leading-none font-bold">
                                My <span className="text-[#0B4232] italic font-medium">Profile</span>
                            </h1>
                        </div>

                        <div className="flex items-center gap-6 bg-white border border-[#E6DEC8] shadow-sm px-6 py-4 rounded-3xl">
                            <div className="text-center px-4 border-r border-[#EFE9DB]">
                                <p className="text-[10px] font-bold text-[#9C721B] uppercase tracking-wider mb-1">Account</p>
                                <p className="text-sm font-display font-bold text-[#0F241D]">Club Member</p>
                            </div>
                            <div className="text-center px-4">
                                <p className="text-[10px] font-bold text-[#9C721B] uppercase tracking-wider mb-1">Documents</p>
                                <p className="text-sm font-display font-bold text-[#0B4232]">Protected</p>
                            </div>
                        </div>
                    </div>

                {/* Main Profile Card */}
                <div className="bg-white border border-[#E6DEC8] shadow-md rounded-3xl overflow-hidden">

                    {/* Profile Hero Area */}
                    <div className="relative px-8 md:px-12 py-8 overflow-hidden border-b border-[#EFE9DB] bg-[#FAF7F0]">
                        <div className="flex flex-col md:flex-row items-center gap-6 relative z-10">
                            <div className="relative group">
                                <div className="w-24 h-24 rounded-3xl bg-[#0B4232] flex items-center justify-center shadow-lg shrink-0 border-2 border-[#C4942E]">
                                    <span className="font-display text-3xl font-bold text-[#E8C56E]">{initials}</span>
                                </div>
                                <div className="absolute -bottom-1 -right-1 bg-emerald-600 text-white p-1.5 rounded-lg shadow-md ring-2 ring-white">
                                    <ShieldCheck className="w-3.5 h-3.5" />
                                </div>
                            </div>

                            <div className="text-center md:text-left flex-1">
                                <div className="flex flex-wrap items-center justify-center md:justify-start gap-3 mb-1">
                                    <h2 className="font-display text-2xl md:text-3xl font-bold text-[#0F241D] tracking-tight">{formData.name || 'Guest'}</h2>
                                    <span className="text-[10px] font-bold text-[#0B4232] bg-white border border-[#E6DEC8] px-3 py-1 rounded-full uppercase tracking-wider">
                                        {user.channel} Account
                                    </span>
                                </div>
                                <p className="text-[#4F635B] text-sm font-medium flex items-center justify-center md:justify-start gap-2">
                                    <Globe className="w-3.5 h-3.5 text-[#0B4232]" /> {user.identifier}
                                </p>
                            </div>
                        </div>
                    </div>

                    <form onSubmit={handleSubmit} className="px-6 md:px-10 py-8 space-y-8">
                        <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
                            <div className="md:col-span-4 space-y-3">
                                <h3 className="font-display text-lg font-bold text-[#0F241D] flex items-center gap-3 px-2">
                                    <div className="w-8 h-8 rounded-xl bg-[#FAF2DE] border border-[#E6D19C] flex items-center justify-center">
                                        <User className="w-4 h-4 text-[#9C721B]" />
                                    </div>
                                    Account Details
                                </h3>
                                <p className="text-xs text-[#5B6E66] leading-relaxed px-2">
                                    Your sign-in details and saved passport information pre-fill flight checkouts.
                                </p>
                            </div>
                            
                            <div className="md:col-span-8">
                                <div className="group relative">
                                    <label className="absolute -top-2.5 left-5 bg-white px-2.5 text-[10px] font-bold text-[#0B4232] uppercase tracking-wider z-10 rounded">Login Email / Phone</label>
                                    <input type="text" value={user.identifier} disabled
                                        className="w-full h-14 bg-[#FAF7F0] border border-[#E6DEC8] rounded-2xl px-5 text-[#5B6E66] font-semibold text-sm cursor-not-allowed" />
                                    <div className="absolute right-5 top-1/2 -translate-y-1/2">
                                        <ShieldCheck className="w-4 h-4 text-emerald-600" />
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div className="h-px bg-[#EFE9DB]" />

                        {/* Personal Credentials */}
                        <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
                            <div className="md:col-span-4 space-y-3">
                                <h3 className="text-base font-display font-semibold text-[#0F241D] tracking-tight flex items-center gap-3 px-1">
                                    <div className="w-8 h-8 rounded-xl bg-[#FAF2DE] border border-[#E6D19C] flex items-center justify-center">
                                        <Globe className="w-4 h-4 text-[#9C721B]" />
                                    </div>
                                    Personal Information
                                </h3>
                                <p className="text-xs text-[#5B6E66] font-medium leading-relaxed px-1">
                                    Enter your full name and nationality exactly as shown on your travel ID or passport.
                                </p>
                            </div>
                            
                            <div className="md:col-span-8">
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                                    <div className="relative group">
                                        <label className="absolute -top-2.5 left-5 bg-white px-2.5 text-[10px] font-bold text-[#0B4232] uppercase tracking-wider z-10 rounded">Full Name</label>
                                        <input type="text" name="name" value={formData.name} onChange={handleChange} placeholder="e.g. Tariq Al-Mansour" required className={inputCls} />
                                    </div>
                                    <div className="relative group">
                                        <label className="absolute -top-2.5 left-5 bg-white px-2.5 text-[10px] font-bold text-[#0B4232] uppercase tracking-wider z-10 rounded">Gender</label>
                                        <select name="gender" value={formData.gender} onChange={handleChange} className={`${inputCls} appearance-none pr-10`}>
                                            <option value="" disabled>Select...</option>
                                            <option value="male">Male</option><option value="female">Female</option>
                                            <option value="other">Other</option>
                                        </select>
                                    </div>
                                    <div className="relative group">
                                        <label className="absolute -top-2.5 left-5 bg-white px-2.5 text-[10px] font-bold text-[#0B4232] uppercase tracking-wider z-10 rounded">Date of Birth</label>
                                        <input type="date" name="dob" value={formData.dob} onChange={handleChange} className={inputCls} />
                                    </div>
                                    <div className="relative group">
                                        <label className="absolute -top-2.5 left-5 bg-white px-2.5 text-[10px] font-bold text-[#0B4232] uppercase tracking-wider z-10 rounded">Nationality</label>
                                        <input type="text" name="nationality" value={formData.nationality} onChange={handleChange} placeholder="e.g. Saudi Arabian" className={inputCls} />
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div className="h-px bg-[#EFE9DB]" />

                        {/* Passport Details */}
                        <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
                            <div className="md:col-span-4 space-y-3">
                                <h3 className="text-base font-display font-semibold text-[#0F241D] tracking-tight flex items-center gap-3 px-1">
                                    <div className="w-8 h-8 rounded-xl bg-[#EDF5F2] border border-[#C6DED5] flex items-center justify-center">
                                        <FileText className="w-4 h-4 text-[#0B4232]" />
                                    </div>
                                    Passport Details
                                </h3>
                                <p className="text-xs text-[#5B6E66] font-medium leading-relaxed px-1">
                                    Used for international check-ins and automatic passenger pre-filling.
                                </p>
                            </div>
                            
                            <div className="md:col-span-8">
                                <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                                    <div className="relative group md:col-span-1">
                                        <label className="absolute -top-2.5 left-5 bg-white px-2.5 text-[10px] font-bold text-[#0B4232] uppercase tracking-wider z-10 rounded">Passport Number</label>
                                        <input type="text" name="passportNo" value={formData.passportNo} onChange={handleChange} placeholder="L88...23" className={`${inputCls} uppercase`} />
                                    </div>
                                    <div className="relative group md:col-span-1">
                                        <label className="absolute -top-2.5 left-5 bg-white px-2.5 text-[10px] font-bold text-[#0B4232] uppercase tracking-wider z-10 rounded">Expiry Date</label>
                                        <input type="date" name="passportExpiry" value={formData.passportExpiry} onChange={handleChange} className={inputCls} />
                                    </div>
                                    <div className="relative group md:col-span-1">
                                        <label className="absolute -top-2.5 left-5 bg-white px-2.5 text-[10px] font-bold text-[#0B4232] uppercase tracking-wider z-10 rounded">Issuing Country</label>
                                        <input type="text" name="passportIssueCountry" value={formData.passportIssueCountry} onChange={handleChange} placeholder="e.g. Saudi Arabia" className={`${inputCls} uppercase`} />
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div className="h-px bg-[#EFE9DB]" />

                        {/* Saved Passengers */}
                        <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
                            <div className="md:col-span-4 space-y-3">
                                <h3 className="text-base font-display font-semibold text-[#0F241D] tracking-tight flex items-center gap-3 px-1">
                                    <div className="w-8 h-8 rounded-xl bg-[#FAF2DE] border border-[#E6D19C] flex items-center justify-center">
                                        <Users className="w-4 h-4 text-[#9C721B]" />
                                    </div>
                                    Saved Passengers
                                </h3>
                                <p className="text-xs text-[#5B6E66] font-medium leading-relaxed px-1">
                                    Save family members or frequent travel companions for faster checkout.
                                </p>
                                
                                {!isAddingTraveler && (
                                    <button type="button" onClick={() => setIsAddingTraveler(true)}
                                        className="inline-flex items-center gap-2 px-5 py-3 bg-[#0B4232] text-white text-xs font-bold uppercase tracking-wider rounded-2xl hover:bg-[#083326] transition-all shadow-sm">
                                        <Plus className="w-4 h-4" /> Add Passenger
                                    </button>
                                )}
                            </div>
                            
                            <div className="md:col-span-8">
                                {savedTravelers.length > 0 && (
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                        {savedTravelers.map(t => (
                                            <div key={t.id} className="bg-[#FAF7F0] border border-[#E6DEC8] rounded-2xl p-5 flex items-center justify-between group hover:border-[#C4942E] transition-all">
                                                <div className="flex items-center gap-4">
                                                    <div className="w-12 h-12 rounded-2xl bg-[#0B4232] text-[#E8C56E] flex items-center justify-center font-black transition-all">
                                                        {t.firstName[0]}{t.lastName[0]}
                                                    </div>
                                                    <div>
                                                        <p className="text-sm font-bold text-[#0F241D]">{t.firstName} {t.lastName}</p>
                                                        <p className="text-[11px] text-[#5B6E66] font-semibold uppercase tracking-tight">{t.gender} · {t.passportNo || 'No ID'}</p>
                                                    </div>
                                                </div>
                                                <button type="button" onClick={() => handleRemoveTraveler(t.id)}
                                                    className="w-10 h-10 flex items-center justify-center text-[#8E9B95] hover:text-rose-600 hover:bg-rose-50 rounded-xl transition-all">
                                                    <Trash2 className="w-4.5 h-4.5" />
                                                </button>
                                            </div>
                                        ))}
                                    </div>
                                )}

                                {isAddingTraveler && (
                                    <div className="bg-[#FAF7F0] border border-[#0B4232]/40 rounded-3xl p-6 shadow-lg animate-in fade-in slide-in-from-top-4 relative">
                                        <button type="button" onClick={() => setIsAddingTraveler(false)}
                                            className="absolute top-4 right-4 w-8 h-8 flex items-center justify-center text-[#5B6E66] hover:text-[#0F241D] bg-white border border-[#E6DEC8] rounded-full transition-colors">
                                            <X className="w-4 h-4" />
                                        </button>
                                        <h4 className="text-xs font-extrabold text-[#0B4232] mb-6 uppercase tracking-wider">Add Passenger</h4>
                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 mb-6">
                                            <div className="relative group">
                                                <label className="absolute -top-2.5 left-5 bg-white px-2.5 text-[10px] font-bold text-[#0B4232] uppercase tracking-wider z-10 rounded border border-[#E6DEC8]">First Name</label>
                                                <input type="text" name="firstName" value={newTraveler.firstName} onChange={handleTravelerChange} placeholder="Tariq" className="w-full h-13 bg-white border border-[#E6DEC8] rounded-2xl px-5 text-[#0F241D] text-sm font-semibold focus:outline-none focus:border-[#0B4232]" />
                                            </div>
                                            <div className="relative group">
                                                <label className="absolute -top-2.5 left-5 bg-white px-2.5 text-[10px] font-bold text-[#0B4232] uppercase tracking-wider z-10 rounded border border-[#E6DEC8]">Last Name</label>
                                                <input type="text" name="lastName" value={newTraveler.lastName} onChange={handleTravelerChange} placeholder="Al-Harbi" className="w-full h-13 bg-white border border-[#E6DEC8] rounded-2xl px-5 text-[#0F241D] text-sm font-semibold focus:outline-none focus:border-[#0B4232]" />
                                            </div>
                                            <div className="relative group">
                                                <label className="absolute -top-2.5 left-5 bg-white px-2.5 text-[10px] font-bold text-[#0B4232] uppercase tracking-wider z-10 rounded border border-[#E6DEC8]">Gender</label>
                                                <select name="gender" value={newTraveler.gender} onChange={handleTravelerChange} className="w-full h-13 bg-white border border-[#E6DEC8] rounded-2xl px-5 text-[#0F241D] text-sm font-semibold appearance-none pr-10 focus:outline-none focus:border-[#0B4232]">
                                                    <option value="male">Male</option><option value="female">Female</option><option value="other">Other</option>
                                                </select>
                                            </div>
                                            <div className="relative group">
                                                <label className="absolute -top-2.5 left-5 bg-white px-2.5 text-[10px] font-bold text-[#0B4232] uppercase tracking-wider z-10 rounded border border-[#E6DEC8]">Date of Birth</label>
                                                <input type="date" name="dob" value={newTraveler.dob} onChange={handleTravelerChange} className="w-full h-13 bg-white border border-[#E6DEC8] rounded-2xl px-5 text-[#0F241D] text-sm font-semibold focus:outline-none focus:border-[#0B4232]" />
                                            </div>
                                            <div className="relative group sm:col-span-2">
                                                <label className="absolute -top-2.5 left-5 bg-white px-2.5 text-[10px] font-bold text-[#0B4232] uppercase tracking-wider z-10 rounded border border-[#E6DEC8]">Passport Number</label>
                                                <input type="text" name="passportNo" value={newTraveler.passportNo} onChange={handleTravelerChange} placeholder="Passport Number" className="w-full h-13 bg-white border border-[#E6DEC8] rounded-2xl px-5 text-[#0F241D] text-sm font-semibold uppercase focus:outline-none focus:border-[#0B4232]" />
                                            </div>
                                        </div>
                                        <div className="flex justify-end pt-5 border-t border-[#E6DEC8]">
                                            <button type="button" onClick={handleAddTraveler}
                                                className="px-8 py-3.5 bg-[#0B4232] text-white text-xs font-bold uppercase tracking-wider rounded-xl hover:bg-[#083326] transition-all shadow-sm active:scale-95">
                                                Save Passenger
                                            </button>
                                        </div>
                                    </div>
                                )}
                                
                                {savedTravelers.length === 0 && !isAddingTraveler && (
                                    <div className="text-center py-14 bg-[#FAF7F0] border border-dashed border-[#D9CEB4] rounded-3xl">
                                        <div className="w-14 h-14 bg-white border border-[#E6DEC8] rounded-2xl flex items-center justify-center mx-auto mb-4">
                                            <Users className="w-7 h-7 text-[#9C721B]" />
                                        </div>
                                        <p className="text-sm font-bold text-[#0F241D]">No saved passengers yet</p>
                                        <p className="text-xs text-[#5B6E66] mt-1">Add frequent passengers for faster flight bookings</p>
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* Status Messages */}
                        {errorMsg && (
                            <div className="bg-rose-50 text-rose-700 text-xs font-bold uppercase tracking-wider px-6 py-4 rounded-2xl border border-rose-200 text-center">
                                <span className="flex items-center justify-center gap-2"><AlertTriangle className="w-4 h-4" /> {errorMsg}</span>
                            </div>
                        )}
                        {successMsg && (
                            <div className="bg-emerald-50 text-emerald-700 text-xs font-bold uppercase tracking-wider px-6 py-4 rounded-2xl border border-emerald-200 text-center">
                                <span className="flex items-center justify-center gap-2"><CheckCircle className="w-4 h-4" /> {successMsg}</span>
                            </div>
                        )}

                        {/* Submit Action */}
                        <div className="pt-6 flex justify-center">
                            <button type="submit" disabled={isLoading}
                                className="min-w-[280px] h-14 bg-[#0B4232] text-white font-bold rounded-2xl hover:bg-[#083326] shadow-md transition-all hover:-translate-y-0.5 active:scale-95 disabled:opacity-50 text-xs uppercase tracking-wider flex items-center justify-center gap-3">
                                <span>{isLoading ? 'Saving...' : 'Save Changes'}</span>
                                {!isLoading && <ShieldCheck className="w-5 h-5 text-[#E8C56E]" />}
                            </button>
                        </div>
                    </form>
                </div>

                {/* Bottom Trust Strip */}
                <div className="mt-6 flex items-center justify-center gap-4">
                    <span className="text-xs font-medium text-[#5B6E66] flex items-center gap-2">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#0B4232]"></span> Your passenger information is encrypted &amp; secure
                    </span>
                </div>
            </main>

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
