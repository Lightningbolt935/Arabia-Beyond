import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

const STEPS = [
    { num: 1, label: 'Flights' },
    { num: 2, label: 'Fare' },
    { num: 3, label: 'Details' },
    { num: 4, label: 'Add-ons' },
    { num: 5, label: 'Payment' },
    { num: 6, label: 'Confirm' },
];

export default function CheckoutHeader({ currentStep }: { currentStep: number }) {
    const navigate = useNavigate();
    const [showExpiryWarning, setShowExpiryWarning] = useState(false);

    // 🛡️ NO-BLUFF: Robust Expiry-based Timer
    const getInitialExpiry = () => {
        const storedExpiry = sessionStorage.getItem('ab_checkout_expiry');
        if (storedExpiry) {
            const expiry = parseInt(storedExpiry, 10);
            if (expiry > Date.now()) return expiry;
        }
        const newExpiry = Date.now() + (15 * 60 * 1000);
        sessionStorage.setItem('ab_checkout_expiry', String(newExpiry));
        return newExpiry;
    };

    const [expiryTime] = useState(getInitialExpiry);
    const [timeLeft, setTimeLeft] = useState(Math.max(0, Math.floor((expiryTime - Date.now()) / 1000)));

    useEffect(() => {
        const t = setInterval(() => {
            const remaining = Math.max(0, Math.floor((expiryTime - Date.now()) / 1000));
            setTimeLeft(remaining);
            if (remaining === 0) clearInterval(t);
        }, 1000);
        return () => clearInterval(t);
    }, [expiryTime]);

    // Show warning when timer drops below 2 minutes
    useEffect(() => {
        if (timeLeft === 120 && !showExpiryWarning) setShowExpiryWarning(true);
    }, [timeLeft]);

    const m = Math.floor(timeLeft / 60);
    const s = timeLeft % 60;

    return (
        <div className="w-full bg-white/95 backdrop-blur-xl z-40 sticky top-16 md:top-20 border-b border-[#E6DEC8] shadow-sm text-[#0F241D]">
            {/* Minimal Stepper Row */}
            <div className="max-w-[1440px] w-full mx-auto px-4 lg:px-12 h-16 sm:h-20 flex items-center justify-between gap-4">
                
                {/* Back button */}
                <div className="flex items-center gap-4 whitespace-nowrap shrink-0">
                    <button 
                        onClick={() => navigate(-1)} 
                        className="text-[#4F635B] hover:text-[#0B4232] transition-all py-2 px-4 rounded-full hover:bg-[#FAF7F0] bg-white border border-[#E6DEC8] flex items-center gap-2 text-xs font-bold shadow-sm group" 
                        title="Go back"
                    >
                        <svg className="w-3.5 h-3.5 transition-transform group-hover:-translate-x-1" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M15 19l-7-7 7-7" /></svg>
                        Back
                    </button>
                    <div className="hidden 2xl:block w-px h-6 bg-[#E6DEC8]" />
                    <span className="hidden 2xl:block text-[11px] font-bold text-[#9C721B] uppercase tracking-[0.16em]">Checkout</span>
                </div>

                {/* Stepper Center (Desktop) */}
                <div className="flex-1 max-w-[800px] hidden md:flex items-center justify-center mx-4">
                    {STEPS.map((step, i) => {
                        const isCompleted = currentStep > step.num;
                        const isActive = currentStep === step.num;
                        return (
                            <React.Fragment key={step.num}>
                                <div className="flex items-center gap-2 relative group shrink-0">
                                    <div className={`w-7 h-7 sm:w-8 sm:h-8 rounded-full flex items-center justify-center text-[11px] font-extrabold transition-all duration-300 ${isCompleted ? 'bg-[#EDF5F2] text-[#0B4232] border border-[#0B4232]/40' :
                                        isActive ? 'bg-[#0B4232] text-white shadow-md scale-110 ring-2 ring-[#C4942E]/40' :
                                            'bg-[#FAF7F0] border border-[#E6DEC8] text-[#8E9B95]'
                                        }`}>
                                        {isCompleted ? <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={4} d="M5 13l4 4L19 7" /></svg> : step.num}
                                    </div>
                                    <span className={`hidden lg:block text-[10px] font-bold uppercase tracking-wider transition-colors ${isCompleted ? 'text-[#0B4232]' :
                                        isActive ? 'text-[#0B4232]' :
                                            'text-[#8E9B95]'
                                        }`}>
                                        {step.label}
                                    </span>
                                </div>
                                {i < STEPS.length - 1 && (
                                    <div className={`flex-1 min-w-[8px] xl:min-w-[16px] h-[2px] mx-2 transition-all duration-500 ${currentStep > step.num ? 'bg-[#C4942E]' : 'bg-[#EFE9DB]'
                                        }`} />
                                )}
                            </React.Fragment>
                        );
                    })}
                </div>

                {/* Right side - Timer */}
                <div className="shrink-0 flex justify-end">
                    <div className="flex items-center gap-2.5 bg-[#FAF7F0] border border-[#E6DEC8] px-4 py-2 rounded-full text-[#0F241D]">
                        <svg className="w-4 h-4 text-[#C4942E]" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                        <span className="text-[11px] font-bold flex gap-1.5 items-center tracking-wide">
                            Fare held <span className="text-sm font-black tabular-nums text-[#0B4232]">{m.toString().padStart(2, '0')}:{s.toString().padStart(2, '0')}</span>
                        </span>
                    </div>
                </div>
            </div>

            {/* Mobile Stepper (condensed view) */}
            <div className="md:hidden flex items-center justify-between px-6 pb-4 pt-1">
                <div className="flex-1">
                    <div className="flex items-center justify-between mb-2">
                        <span className="text-[10px] font-extrabold text-[#9C721B] uppercase tracking-widest">Step {currentStep} of {STEPS.length}</span>
                        <span className="text-[10px] text-[#0B4232] font-extrabold uppercase tracking-widest">
                            {STEPS.find(s => s.num === currentStep)?.label}
                        </span>
                    </div>
                    <div className="w-full h-1.5 bg-[#EFE9DB] rounded-full overflow-hidden">
                        <div className="h-full bg-[#0B4232] transition-all duration-700 rounded-full" style={{ width: `${(currentStep / STEPS.length) * 100}%` }} />
                    </div>
                </div>
            </div>

            {/* Session Expiry Warning Modal */}
            {showExpiryWarning && (
                <div className="fixed inset-0 bg-slate-950/40 backdrop-blur-md z-[9999] flex items-center justify-center p-6 animate-in fade-in duration-300">
                    <div className="bg-white rounded-[40px] shadow-2xl max-w-sm w-full p-10 text-center relative overflow-hidden border border-slate-100">
                        <div className="absolute top-0 left-0 right-0 h-1.5 bg-rose-500" />
                        <div className="w-20 h-20 bg-rose-50 text-rose-500 rounded-3xl flex items-center justify-center text-3xl mx-auto mb-6 shadow-inner">
                            <svg className="w-10 h-10 animate-pulse" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                        </div>
                        <h3 className="text-2xl font-black text-slate-950 mb-3 tracking-tight uppercase">Session Expiring</h3>
                        <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-2">Price Held For</p>
                        <div className="text-5xl font-black text-rose-500 mb-6 tabular-nums tracking-tighter">{m}:{s.toString().padStart(2, '0')}</div>
                        <div className="space-y-3">
                            <button
                                onClick={() => { setTimeLeft(15 * 60); setShowExpiryWarning(false); }}
                                className="w-full bg-[#064E3B] text-white font-black text-xs uppercase tracking-[0.2em] py-4 rounded-2xl hover:bg-[#047857] transition-all shadow-xl shadow-emerald-950/20"
                            >
                                Extend Session
                            </button>
                            <button
                                onClick={() => setShowExpiryWarning(false)}
                                className="w-full bg-slate-50 text-slate-400 font-black text-xs uppercase tracking-[0.2em] py-4 rounded-2xl hover:bg-slate-100 transition-all"
                            >
                                Continue
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
