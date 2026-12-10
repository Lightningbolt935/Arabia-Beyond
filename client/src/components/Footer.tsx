import { useState } from 'react';
import { Link } from 'react-router-dom';

export default function Footer() {
    const [email, setEmail] = useState('');
    const [subscribed, setSubscribed] = useState(false);
    const year = new Date().getFullYear();

    const handleSubscribe = (e: React.FormEvent) => {
        e.preventDefault();
        if (email.trim()) { setSubscribed(true); setEmail(''); }
    };

    return (
        <footer className="bg-[#0B4232] text-[#FAF7F0] relative overflow-hidden border-t-4 border-[#C4942E]">
            {/* Newsletter Band */}
            <div className="border-b border-white/15 bg-[#083326]/65">
                <div className="max-w-7xl mx-auto px-6 lg:px-10 py-10 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
                    <div className="space-y-1.5">
                        <div className="inline-flex items-center gap-2 text-[11px] font-extrabold uppercase tracking-[0.22em] text-[#E8C56E]">
                            Weekly Fare Alerts
                        </div>
                        <h3 className="font-display text-2xl md:text-3xl font-bold text-white">
                            Save on Routes from Saudi Arabia
                        </h3>
                        <p className="text-xs text-[#D2E2DC]">
                            Get updates on direct flights and seasonal SAR offers from Riyadh, Jeddah, and Dammam.
                        </p>
                    </div>
                    {subscribed ? (
                        <div className="flex items-center gap-2.5 text-[#E8C56E] text-sm font-bold bg-white/10 border border-[#E8C56E]/35 px-5 py-3 rounded-2xl">
                            <span>✓</span> You&apos;re subscribed to Arabia Beyond fare updates.
                        </div>
                    ) : (
                        <form onSubmit={handleSubscribe} className="flex gap-2.5 w-full lg:w-auto">
                            <input
                                type="email"
                                value={email}
                                onChange={e => setEmail(e.target.value)}
                                placeholder="you@example.com"
                                required
                                className="flex-1 lg:w-72 bg-white text-[#0F241D] border border-white/20 rounded-full px-5 py-3 text-sm placeholder-[#7A8C84] focus:outline-none focus:ring-2 focus:ring-[#E8C56E]"
                            />
                            <button
                                type="submit"
                                className="bg-[#C4942E] hover:bg-[#B08322] text-white px-7 py-3 rounded-full text-xs font-extrabold uppercase tracking-wider transition-all shadow-md shrink-0"
                            >
                                Subscribe
                            </button>
                        </form>
                    )}
                </div>
            </div>

            {/* Main Grid */}
            <div className="max-w-7xl mx-auto px-6 lg:px-10 py-14 relative z-10">
                <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-10">
                    {/* Brand */}
                    <div className="col-span-2 md:col-span-4 lg:col-span-2 pr-4">
                        <img src="/arabia-beyond-logo.png" alt="Arabia Beyond" className="h-14 w-auto object-contain mb-5" />
                        <p className="text-sm text-[#D2E2DC] leading-relaxed max-w-md mb-5">
                            Book flights, hotels, and multi-city trips from Riyadh, Jeddah, Dammam, and AlUla to destinations worldwide.
                        </p>
                        <div className="inline-flex items-center gap-2.5 text-xs font-semibold text-[#E8C56E] border border-[#E8C56E]/30 rounded-full px-4 py-1.5 bg-[#083326]/70">
                            <span>Headquartered in Riyadh, Saudi Arabia</span>
                        </div>
                    </div>

                    {/* Explore */}
                    <div>
                        <h4 className="text-[11px] font-extrabold text-[#E8C56E] uppercase tracking-[0.2em] mb-4">Travel</h4>
                        <ul className="space-y-2.5 text-sm text-[#D2E2DC]">
                            <li><Link to="/?tab=flights" className="hover:text-[#E8C56E] transition-colors">Flights</Link></li>
                            <li><Link to="/?tab=hotels" className="hover:text-[#E8C56E] transition-colors">Hotels</Link></li>
                            <li><Link to="/multicity" className="hover:text-[#E8C56E] transition-colors">Multi-City</Link></li>
                            <li><Link to="/loyalty" className="hover:text-[#E8C56E] transition-colors">Rewards Club</Link></li>
                            <li><Link to="/flight-alerts" className="hover:text-[#E8C56E] transition-colors">Flight Status</Link></li>
                        </ul>
                    </div>

                    {/* Legal & Trust */}
                    <div>
                        <h4 className="text-[11px] font-extrabold text-[#E8C56E] uppercase tracking-[0.2em] mb-4">About &amp; Legal</h4>
                        <ul className="space-y-2.5 text-sm text-[#D2E2DC]">
                            {['Ministry of Tourism License', 'IATA Accredited', 'Terms & Conditions', 'Privacy Policy', 'Refund Policy'].map(item => (
                                <li key={item}><a href="#" className="hover:text-[#E8C56E] transition-colors">{item}</a></li>
                            ))}
                        </ul>
                    </div>

                    {/* Customer Support */}
                    <div>
                        <h4 className="text-[11px] font-extrabold text-[#E8C56E] uppercase tracking-[0.2em] mb-4">Support</h4>
                        <ul className="space-y-3 text-sm text-[#D2E2DC]">
                            <li>
                                <div className="font-bold text-white">+966 11 510 0000</div>
                                <div className="text-xs text-[#D2E2DC]/75">Daily Arabic &amp; English Support</div>
                            </li>
                            <li>support@arabiabeyond.com</li>
                            <li className="text-xs leading-relaxed text-[#D2E2DC]/80">
                                Olaya Towers, King Fahd Road,<br />Riyadh 12214, Saudi Arabia
                            </li>
                        </ul>
                    </div>
                </div>
            </div>

            {/* Plaques & Payment Methods */}
            <div className="border-t border-white/15 bg-[#083326]/65">
                <div className="max-w-7xl mx-auto px-6 lg:px-10 py-6 flex flex-col lg:flex-row items-center justify-between gap-4">
                    <div className="flex flex-wrap items-center justify-center gap-3">
                        {[
                            { code: 'MT', label: 'Saudi Tourism · 73104829' },
                            { code: 'IATA', label: 'Agent 71-2 8491 0' },
                            { code: 'mada', label: 'SAMA Verified' },
                            { code: 'PCI', label: 'Level 1 Secure' },
                        ].map(b => (
                            <div key={b.code} className="flex items-center gap-2 bg-[#0B4232] border border-white/15 rounded-full px-3.5 py-1.5 text-[11px]">
                                <span className="font-black text-[#E8C56E]">{b.code}</span>
                                <span className="text-[#D2E2DC]">{b.label}</span>
                            </div>
                        ))}
                    </div>
                    <div className="flex flex-wrap items-center justify-center gap-2">
                        {['mada', 'STC Pay', 'Apple Pay', 'Tabby', 'Tamara', 'VISA', 'Mastercard'].map(m => (
                            <span key={m} className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-md border border-white/15 text-[#D2E2DC] bg-white/5">
                                {m}
                            </span>
                        ))}
                    </div>
                </div>
            </div>

            {/* Copyright */}
            <div className="border-t border-white/15">
                <div className="max-w-7xl mx-auto px-6 lg:px-10 py-5 flex flex-col md:flex-row items-center justify-between gap-2 text-xs text-[#D2E2DC]/75">
                    <span>© {year} Arabia Beyond Travel &amp; Tourism LLC. CR No. 1010847291, Riyadh, Saudi Arabia.</span>
                    <div className="flex items-center gap-4">
                        <a href="#" className="hover:text-[#E8C56E] transition-colors">Sitemap</a>
                        <span>·</span>
                        <a href="#" className="hover:text-[#E8C56E] transition-colors">Accessibility</a>
                    </div>
                </div>
            </div>
        </footer>
    );
}
