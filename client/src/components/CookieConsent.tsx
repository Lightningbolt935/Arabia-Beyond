import { useState, useEffect } from 'react';

export default function CookieConsent() {
    const [visible, setVisible] = useState(false);
    const [showPrefs, setShowPrefs] = useState(false);
    const [prefs, setPrefs] = useState({ necessary: true, analytics: true, marketing: false });

    useEffect(() => {
        const consent = localStorage.getItem('ab_cookie_consent');
        if (!consent) {
            const timer = setTimeout(() => setVisible(true), 1500);
            return () => clearTimeout(timer);
        }
    }, []);

    const acceptAll = () => {
        localStorage.setItem('ab_cookie_consent', JSON.stringify({ necessary: true, analytics: true, marketing: true, date: new Date().toISOString() }));
        setVisible(false);
    };

    const acceptSelected = () => {
        localStorage.setItem('ab_cookie_consent', JSON.stringify({ ...prefs, date: new Date().toISOString() }));
        setVisible(false);
    };

    const rejectAll = () => {
        localStorage.setItem('ab_cookie_consent', JSON.stringify({ necessary: true, analytics: false, marketing: false, date: new Date().toISOString() }));
        setVisible(false);
    };

    if (!visible) return null;

    return (
        <div className="fixed bottom-4 left-4 right-4 md:left-6 md:right-auto md:max-w-lg z-[9998] animate-[slideUp_0.5s_ease-out]">
            <style>{`@keyframes slideUp { from { transform: translateY(100%); opacity: 0; } to { transform: translateY(0); opacity: 1; } }`}</style>
            <div className="bg-white/98 backdrop-blur-xl rounded-2xl border border-[#E6DEC8] shadow-[0_18px_50px_rgba(11,66,50,0.18)] text-[#0F241D]">
                <div className="p-4 md:p-5">
                    {!showPrefs ? (
                        <div className="space-y-3.5">
                            <div className="flex items-start gap-3">
                                <div className="w-9 h-9 bg-[#EDF5F2] border border-[#D4E6DF] rounded-xl flex items-center justify-center shrink-0 mt-0.5">
                                    <svg className="w-4.5 h-4.5 text-[#0B4232]" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" /></svg>
                                </div>
                                <div>
                                    <h3 className="text-sm font-bold text-[#0F241D] mb-0.5">Your Privacy Choices</h3>
                                    <p className="text-xs text-[#4F635B] leading-relaxed">
                                        We use cookies to remember your SAR currency, language, and saved trip preferences.
                                        <a href="#" className="underline text-[#0B4232] font-semibold ml-1">Privacy Policy</a>
                                    </p>
                                </div>
                            </div>
                            <div className="flex items-center gap-2 justify-end">
                                <button onClick={() => setShowPrefs(true)} className="text-xs font-bold text-[#4F635B] px-3.5 py-2 border border-[#E6DEC8] rounded-full hover:bg-[#FAF7F0] transition-colors">
                                    Preferences
                                </button>
                                <button onClick={rejectAll} className="text-xs font-bold text-[#4F635B] px-3.5 py-2 border border-[#E6DEC8] rounded-full hover:bg-[#FAF7F0] transition-colors">
                                    Decline
                                </button>
                                <button onClick={acceptAll} className="text-xs font-extrabold text-white bg-[#0B4232] px-5 py-2 rounded-full hover:bg-[#083326] transition-colors shadow-sm">
                                    Accept All
                                </button>
                            </div>
                        </div>
                    ) : (
                        <div>
                            <h3 className="text-xs font-extrabold text-[#0B4232] uppercase tracking-widest mb-3.5">Cookie Preferences</h3>
                            <div className="space-y-2.5 mb-4">
                                {[
                                    { key: 'necessary', label: 'Essential', desc: 'Required for session security and booking checkout.', locked: true },
                                    { key: 'analytics', label: 'Analytics', desc: 'Helps us improve search speed and route results.', locked: false },
                                    { key: 'marketing', label: 'Personalization', desc: 'Shows seasonal deals matching your preferences.', locked: false },
                                ].map(cookie => (
                                    <div key={cookie.key} className="flex items-center justify-between bg-[#FAF7F0] rounded-xl px-4 py-2.5 border border-[#E6DEC8]">
                                        <div>
                                            <div className="text-sm font-semibold text-[#0F241D]">{cookie.label}</div>
                                            <div className="text-xs text-[#5B6E66]">{cookie.desc}</div>
                                        </div>
                                        <label className="relative inline-flex items-center cursor-pointer">
                                            <input type="checkbox" checked={(prefs as any)[cookie.key]} disabled={cookie.locked}
                                                onChange={e => !cookie.locked && setPrefs(p => ({ ...p, [cookie.key]: e.target.checked }))}
                                                className="sr-only peer" />
                                            <div className={`w-11 h-6 rounded-full transition-colors ${cookie.locked ? 'bg-[#0B4232]' : 'bg-[#D5CEBC] peer-checked:bg-[#C4942E]'} after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:after:translate-x-5`} />
                                        </label>
                                    </div>
                                ))}
                            </div>
                            <div className="flex items-center gap-2 justify-end">
                                <button onClick={() => setShowPrefs(false)} className="text-xs font-bold text-[#4F635B] px-4 py-2 border border-[#E6DEC8] rounded-full hover:bg-[#FAF7F0] transition-colors">
                                    Back
                                </button>
                                <button onClick={acceptSelected} className="text-xs font-bold text-white bg-[#0B4232] px-5 py-2 rounded-full hover:bg-[#083326] transition-colors shadow-sm">
                                    Save Preferences
                                </button>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
