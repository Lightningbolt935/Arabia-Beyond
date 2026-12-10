import { useState, useRef, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAppSettings, CURRENCIES, LANGUAGES } from '../context/AppSettings';
import { useAuth } from '../context/AuthContext';
import {
  Plane,
  Bed,
  Repeat,
  Award,
  Bell,
  ChevronDown,
  Navigation,
  Sparkles
} from 'lucide-react';

interface NavbarProps {
  transparent?: boolean;
}

export default function Navbar({ transparent = false }: NavbarProps) {
  const { currency, setCurrency, language, setLanguage, t } = useAppSettings();
  const { user, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [showLangMenu, setShowLangMenu] = useState(false);
  const [showCurrMenu, setShowCurrMenu] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  const langRef = useRef<HTMLDivElement>(null);
  const currRef = useRef<HTMLDivElement>(null);
  const userRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 18);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (langRef.current && !langRef.current.contains(e.target as Node)) setShowLangMenu(false);
      if (currRef.current && !currRef.current.contains(e.target as Node)) setShowCurrMenu(false);
      if (userRef.current && !userRef.current.contains(e.target as Node)) setShowUserMenu(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const currentLang = LANGUAGES.find(l => l.code === language) || LANGUAGES[0];
  const currentCurr = CURRENCIES.find(c => c.code === currency) || CURRENCIES[0];

  const categories = [
    { name: t('flights') || 'Flights', key: 'flights', icon: <Plane size={15} />, path: '/?tab=flights' },
    { name: t('Stays') || 'Hotels', key: 'hotels', icon: <Bed size={15} />, path: '/?tab=hotels' },
    { name: 'Multi-City', key: 'multicity', icon: <Repeat size={15} />, path: '/multicity' },
    { name: 'Rewards', key: 'loyalty', icon: <Award size={15} />, path: '/loyalty' },
    { name: 'Flight Status', key: 'alerts', icon: <Bell size={15} />, path: '/flight-alerts' },
  ];

  const isNavActive = (path: string, key: string) => {
    if (key === 'flights') return (location.pathname === '/' && !location.search.includes('hotels')) || location.pathname === '/flights';
    if (key === 'hotels') return location.search.includes('hotels') || location.pathname === '/hotels';
    return location.pathname === path;
  };

  return (
    <nav
      className={`z-[100] w-full transition-all duration-300 sticky top-0 ${
        transparent && !scrolled
          ? 'bg-white/95 backdrop-blur-xl border-b border-[#E6DEC8] text-[#0F241D]'
          : 'bg-white/98 backdrop-blur-2xl border-b border-[#E6DEC8] shadow-[0_8px_30px_rgba(11,66,50,0.08)] text-[#0F241D]'
      }`}
    >
      {/* Top 2-Color Arabian Accent Line */}
      <div className="h-[3px] w-full bg-gradient-to-r from-[#0B4232] via-[#C4942E] to-[#0B4232]" />

      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10">
        <div className="flex justify-between items-center h-16 md:h-20 gap-4">

          {/* Brand Lockup */}
          <Link to="/" className="flex items-center gap-3 shrink-0 group py-1">
            <img
              src="/arabia-beyond-logo.png"
              alt="Arabia Beyond"
              className="h-11 md:h-13 w-auto object-contain transition-transform duration-300 group-hover:scale-[1.03]"
            />
          </Link>

          {/* Center Nav Links */}
          <div className="hidden lg:flex items-center gap-1 bg-[#FAF7F0] border border-[#E6DEC8] rounded-full px-1.5 py-1.5">
            {categories.map((cat) => {
              const active = isNavActive(cat.path, cat.key);
              return (
                <Link
                  key={cat.key}
                  to={cat.path}
                  className={`flex items-center gap-2 px-4 py-2 rounded-full text-xs font-bold tracking-wide transition-all duration-200 ${
                    active
                      ? 'bg-[#0B4232] text-white shadow-sm'
                      : 'text-[#374B44] hover:text-[#0B4232] hover:bg-white'
                  }`}
                >
                  <span className={active ? 'text-[#E8C56E]' : 'text-[#8E6A1C]'}>{cat.icon}</span>
                  <span>{cat.name}</span>
                </Link>
              );
            })}
          </div>

          {/* Right Controls */}
          <div className="flex items-center gap-2 md:gap-2.5">

            {/* Language Selector */}
            <div className="hidden md:block relative" ref={langRef}>
              <button
                onClick={() => { setShowLangMenu(!showLangMenu); setShowCurrMenu(false); }}
                className="flex items-center gap-1.5 px-3 py-2 rounded-full bg-[#FAF7F0] hover:bg-[#F3EDE0] border border-[#E6DEC8] text-[#0F241D] transition-all text-xs font-bold"
              >
                <span>{currentLang.flag}</span>
                <span className="uppercase tracking-wider">{currentLang.code}</span>
                <ChevronDown className={`w-3.5 h-3.5 text-[#0B4232] transition-transform duration-300 ${showLangMenu ? 'rotate-180' : ''}`} />
              </button>
              {showLangMenu && (
                <div className="absolute right-0 mt-3 bg-white rounded-3xl shadow-[0_24px_60px_rgba(11,66,50,0.16)] border border-[#E6DEC8] p-5 w-[320px] md:w-[400px] z-50 text-[#0F241D] animate-in fade-in slide-in-from-top-4">
                  <h3 className="text-[11px] font-extrabold text-[#0B4232] uppercase tracking-[0.2em] mb-3 px-2">Language</h3>
                  <div className="grid grid-cols-2 gap-1.5 max-h-[60vh] overflow-y-auto pr-1">
                    {LANGUAGES.map(lang => (
                      <button
                        key={lang.code}
                        onClick={() => { setLanguage(lang.code); setShowLangMenu(false); }}
                        className={`w-full text-left px-3 py-2.5 rounded-xl flex items-center gap-3 transition-all ${
                          language === lang.code
                            ? 'bg-[#0B4232] text-white font-bold'
                            : 'hover:bg-[#FAF7F0] text-[#374B44] hover:text-[#0F241D]'
                        }`}
                      >
                        <span className="text-lg leading-none">{lang.flag}</span>
                        <span className="text-sm font-semibold">{lang.name}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Currency Selector */}
            <div className="hidden md:block relative" ref={currRef}>
              <button
                onClick={() => { setShowCurrMenu(!showCurrMenu); setShowLangMenu(false); }}
                className="flex items-center gap-1.5 px-3 py-2 rounded-full bg-[#FAF7F0] hover:bg-[#F3EDE0] border border-[#E6DEC8] text-[#0F241D] transition-all text-xs font-bold"
              >
                <span>{currentCurr.flag}</span>
                <span className="uppercase tracking-wider">{currentCurr.code}</span>
                <ChevronDown className={`w-3.5 h-3.5 text-[#0B4232] transition-transform duration-300 ${showCurrMenu ? 'rotate-180' : ''}`} />
              </button>
              {showCurrMenu && (
                <div className="absolute right-0 mt-3 bg-white rounded-3xl shadow-[0_24px_60px_rgba(11,66,50,0.16)] border border-[#E6DEC8] p-5 w-[320px] md:w-[460px] z-50 text-[#0F241D] animate-in fade-in slide-in-from-top-4">
                  <h3 className="text-[11px] font-extrabold text-[#0B4232] uppercase tracking-[0.2em] mb-3 px-2">Currency</h3>
                  <div className="grid grid-cols-3 gap-1.5 max-h-[60vh] overflow-y-auto pr-1">
                    {CURRENCIES.map(curr => (
                      <button
                        key={curr.code}
                        onClick={() => { setCurrency(curr.code); setShowCurrMenu(false); }}
                        className={`w-full text-left px-3 py-2.5 rounded-xl flex items-center gap-2 transition-all ${
                          currency === curr.code
                            ? 'bg-[#0B4232] text-white'
                            : 'hover:bg-[#FAF7F0] text-[#374B44] hover:text-[#0F241D]'
                        }`}
                      >
                        <span className="text-lg leading-none">{curr.flag}</span>
                        <div className="flex flex-col min-w-0">
                          <span className="text-xs font-black">{curr.code}</span>
                          <span className="text-[10px] opacity-75 truncate">{curr.name}</span>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* My Trips */}
            <Link
              to="/my-trips"
              className="hidden md:flex items-center gap-2 px-4 py-2 rounded-full border border-[#E6DEC8] bg-[#FAF7F0] hover:bg-[#F3EDE0] text-[#0F241D] font-bold text-xs tracking-wide transition-all"
            >
              <Navigation size={13} className="text-[#C4942E]" />
              My Trips
            </Link>

            {/* Auth / Member Pill */}
            {isAuthenticated ? (
              <div className="relative" ref={userRef}>
                <button
                  onClick={() => setShowUserMenu(!showUserMenu)}
                  className="flex items-center gap-2.5 p-1 pr-3.5 rounded-full transition-all border border-[#E6DEC8] bg-[#FAF7F0] hover:bg-[#F3EDE0]"
                >
                  <div className="w-8 h-8 rounded-full bg-[#0B4232] flex items-center justify-center text-[#E8C56E] text-xs font-black">
                    {user?.name?.charAt(0).toUpperCase() || 'U'}
                  </div>
                  <div className="flex flex-col items-start">
                    <span className="text-[11px] font-bold truncate max-w-[85px] text-[#0F241D]">{user?.name?.split(' ')[0] || 'Account'}</span>
                    <span className="text-[8px] font-bold text-[#9C721B] tracking-[0.16em]">CLUB MEMBER</span>
                  </div>
                  <ChevronDown className={`w-3.5 h-3.5 text-[#0B4232] transition-transform duration-300 ${showUserMenu ? 'rotate-180' : ''}`} />
                </button>
                {showUserMenu && (
                  <div className="absolute right-0 mt-3 bg-white rounded-3xl shadow-[0_24px_60px_rgba(11,66,50,0.18)] border border-[#E6DEC8] w-64 overflow-hidden z-[110] animate-in fade-in slide-in-from-top-4">
                    <div className="p-5 bg-[#0B4232] text-white">
                      <p className="text-[10px] font-bold text-[#E8C56E] uppercase tracking-[0.18em] mb-1">Welcome back,</p>
                      <h4 className="font-display text-2xl font-bold text-white truncate">{user?.name || 'Traveller'}</h4>
                    </div>
                    <div className="p-3 grid gap-1 text-sm">
                      <Link to="/profile" onClick={() => setShowUserMenu(false)} className="flex items-center gap-3 p-3 rounded-2xl hover:bg-[#FAF7F0] text-[#0F241D] transition-colors">
                        <span className="w-8 h-8 rounded-xl bg-[#EDF5F2] text-[#0B4232] flex items-center justify-center"><Sparkles size={15} /></span>
                        <span className="font-semibold">Account &amp; Passengers</span>
                      </Link>
                      <Link to="/loyalty" onClick={() => setShowUserMenu(false)} className="flex items-center gap-3 p-3 rounded-2xl hover:bg-[#FAF7F0] text-[#0F241D] transition-colors">
                        <span className="w-8 h-8 rounded-xl bg-[#FAF2DE] text-[#9C721B] flex items-center justify-center"><Award size={15} /></span>
                        <span className="font-semibold">Rewards Club</span>
                      </Link>
                      <Link to="/collections" onClick={() => setShowUserMenu(false)} className="flex items-center gap-3 p-3 rounded-2xl hover:bg-[#FAF7F0] text-[#0F241D] transition-colors">
                        <span className="w-8 h-8 rounded-xl bg-[#FAF2DE] text-[#9C721B] flex items-center justify-center">✦</span>
                        <span className="font-semibold">Saved Trips</span>
                      </Link>
                      <div className="h-px bg-[#E6DEC8] my-1" />
                      <button onClick={logout} className="flex items-center gap-3 p-3 rounded-2xl hover:bg-rose-50 text-rose-600 transition-colors w-full text-left font-semibold">
                        Sign Out
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <button
                onClick={() => navigate('/auth')}
                className="px-5 py-2.5 rounded-full font-bold text-xs tracking-wide bg-[#0B4232] hover:bg-[#083326] text-white border border-[#C4942E]/40 shadow-sm transition-all"
              >
                {t('loginSignup')}
              </button>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
}
