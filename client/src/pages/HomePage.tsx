import { useState, useEffect } from 'react';
import FlightSearch from '../components/FlightSearch';
import HotelSearch from '../components/HotelSearch';
import { useAppSettings } from '../context/AppSettings';
import { useNavigate, useSearchParams } from 'react-router-dom';
import ExploreDestinations from '../components/ExploreDestinations';
import TopDeals from '../components/TopDeals';
import Footer from '../components/Footer';
import Navbar from '../components/Navbar';

type Tab = 'flights' | 'hotels';

const HERO_SCENES = [
  {
    image: '/hero-diriyah-sunlit.jpg',
    label: 'Diriyah',
    subtitle: 'Sunlit Heritage Oasis',
    routeCode: 'RUH',
    baseGbp: 95,
  },
  {
    image: '/hero-alula-night.jpg',
    label: 'AlUla',
    subtitle: 'Sandstone Canyons',
    routeCode: 'ULH',
    baseGbp: 118,
  },
  {
    image: '/hero-redsea-twilight.jpg',
    label: 'Red Sea',
    subtitle: 'Coral Reef Villas',
    routeCode: 'JED',
    baseGbp: 145,
  },
  {
    image: '/hero-riyadh-dusk.jpg',
    label: 'Riyadh',
    subtitle: 'Capital Skyline',
    routeCode: 'RUH',
    baseGbp: 95,
  },
];

export default function HomePage() {
  const [activeTab, setActiveTab] = useState<Tab>('flights');
  const [bgIndex, setBgIndex] = useState(0);
  const { t, language, convertPrice } = useAppSettings();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  useEffect(() => {
    const tab = searchParams.get('tab');
    if (tab === 'flights' || tab === 'hotels') {
      setActiveTab(tab);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [searchParams]);

  useEffect(() => {
    const timer = setInterval(() => {
      setBgIndex((prev) => (prev + 1) % HERO_SCENES.length);
    }, 6500);
    return () => clearInterval(timer);
  }, []);

  const getFutureDate = (daysAhead: number) => {
    const d = new Date();
    d.setDate(d.getDate() + daysAhead);
    return d.toISOString().split('T')[0];
  };

  const recentSearches = (() => {
    try {
      return JSON.parse(localStorage.getItem('ab_recent_searches') || '[]').slice(0, 4);
    } catch {
      return [];
    }
  })();

  return (
    <div className={`min-h-screen bg-[#FAF7F0] text-[#0F241D] relative overflow-x-hidden ${language.startsWith('ar') ? 'dir-rtl' : ''}`}>
      <Navbar transparent={true} />

      {/* ═══ SPLIT SUNLIT HERO SECTION ═══ */}
      <section className="relative min-h-[660px] lg:min-h-[calc(100vh-84px)] flex items-center py-12 lg:py-16 overflow-hidden bg-[#06201A]">
        {/* Crisp 2752px full-bleed photography — no white haze, no colour wash */}
        {HERO_SCENES.map((scene, idx) => (
          <div
            key={scene.label}
            className={`absolute inset-0 transition-opacity duration-[1400ms] ease-in-out ${bgIndex === idx ? 'opacity-100' : 'opacity-0'}`}
          >
            <img
              src={scene.image}
              alt={scene.label}
              width={2752}
              height={1484}
              loading={idx === 0 ? 'eager' : 'lazy'}
              fetchPriority={idx === 0 ? 'high' : 'auto'}
              decoding="async"
              className={`w-full h-full object-cover object-center ${bgIndex === idx ? 'animate-kenburns' : ''}`}
            />
          </div>
        ))}
        {/* Neutral cinematic scrim — darkens only where copy sits, keeps the photo untouched on the right */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background: 'linear-gradient(95deg, rgba(4,12,10,0.82) 0%, rgba(4,12,10,0.52) 38%, rgba(4,12,10,0.16) 62%, rgba(4,12,10,0.04) 100%)'
          }}
        />

        <div className="max-w-[1440px] mx-auto px-6 lg:px-10 w-full relative z-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">

            {/* LEFT COLUMN: Clear Editorial Copy + Scene Pill Switcher */}
            <div className="lg:col-span-6 space-y-6">
              <div className="inline-flex items-center gap-2.5 px-4 py-1.5 rounded-full bg-white/12 backdrop-blur-md border border-white/30 text-[11px] font-bold uppercase tracking-[0.2em] text-white shadow-[0_2px_18px_rgba(0,0,0,0.25)]">
                <span className="w-2 h-2 rounded-full bg-[#E8C56E] animate-pulse-soft" />
                Riyadh · Jeddah · Dammam · AlUla
              </div>

              <h1 className="font-display text-5xl sm:text-6xl xl:text-7xl font-bold leading-[1.02] text-white tracking-[-0.015em] drop-shadow-[0_6px_30px_rgba(0,0,0,0.45)]">
                {t('discover')}{' '}
                <span className="block mt-1">
                  {t('theArtOf')} <span className="text-[#E8C56E] italic font-semibold">{t('travel')}</span>
                </span>
              </h1>

              <p className="text-base md:text-lg text-white/90 max-w-xl leading-relaxed border-l-2 border-[#E8C56E] pl-5 drop-shadow-[0_2px_12px_rgba(0,0,0,0.5)]">
                {t('description')}
              </p>

              {/* Quick Routes from Saudi Gateways */}
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#E8C56E] mr-1">Popular Routes:</span>
                {[
                  { label: 'Riyadh → Dubai', origin: 'RUH', dest: 'DXB' },
                  { label: 'Jeddah → London', origin: 'JED', dest: 'LHR' },
                  { label: 'Riyadh → AlUla', origin: 'RUH', dest: 'ULH' },
                  { label: 'Dammam → Istanbul', origin: 'DMM', dest: 'IST' },
                ].map(item => (
                  <button
                    key={item.label}
                    onClick={() => navigate(`/flights?origin=${item.origin}&destination=${item.dest}&depart=${getFutureDate(14)}&adults=1&cabin=ECONOMY`)}
                    className="px-3.5 py-1.5 rounded-full bg-white/15 hover:bg-[#0B4232] backdrop-blur-md text-white border border-white/30 hover:border-[#E8C56E] text-xs font-semibold transition-all"
                  >
                    {item.label}
                  </button>
                ))}
              </div>

              {/* Scenic Backdrop Switcher with autoplay progress */}
              <div className="flex flex-wrap items-center gap-2 pt-2">
                {HERO_SCENES.map((scene, idx) => (
                  <button
                    key={scene.label}
                    type="button"
                    onClick={() => setBgIndex(idx)}
                    aria-pressed={bgIndex === idx}
                    className={`relative overflow-hidden flex items-center gap-2 px-3.5 py-2 rounded-full text-xs font-bold transition-all backdrop-blur-md border ${
                      bgIndex === idx
                        ? 'bg-white text-[#0B4232] border-white shadow-lg'
                        : 'bg-black/30 text-white/90 border-white/25 hover:bg-black/45'
                    }`}
                  >
                    <span className={`w-1.5 h-1.5 rounded-full ${bgIndex === idx ? 'bg-[#C4942E]' : 'bg-white/50'}`} />
                    <span>{scene.label}</span>
                    <span className={`text-[10px] font-semibold ${bgIndex === idx ? 'text-[#9C721B]' : 'text-[#E8C56E]'}`}>
                      · {convertPrice(scene.baseGbp, 'GBP')}
                    </span>
                    {bgIndex === idx && (
                      <span
                        key={bgIndex}
                        className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#C4942E] origin-left"
                        style={{ animation: 'scene-progress 6500ms linear forwards' }}
                      />
                    )}
                  </button>
                ))}
              </div>
            </div>

            {/* RIGHT COLUMN: Pure White Luminous Search Console */}
            <div className="lg:col-span-6">
              <div className="bg-white/97 backdrop-blur-xl rounded-[28px] p-5 sm:p-7 shadow-[0_28px_70px_rgba(11,66,50,0.22)] border border-[#E6DEC8] text-[#0F241D] relative">
                {/* Console Tab Switcher */}
                <div className="flex flex-wrap items-center justify-between gap-3 mb-5 pb-4 border-b border-[#EFE9DB]">
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setActiveTab('flights')}
                      className={`px-5 py-2.5 rounded-full text-xs font-bold tracking-wide transition-all ${
                        activeTab === 'flights'
                          ? 'bg-[#0B4232] text-white shadow-sm'
                          : 'bg-[#FAF7F0] text-[#4F635B] hover:text-[#0F241D] border border-[#E6DEC8]'
                      }`}
                    >
                      {t('flights')}
                    </button>
                    <button
                      onClick={() => setActiveTab('hotels')}
                      className={`px-5 py-2.5 rounded-full text-xs font-bold tracking-wide transition-all ${
                        activeTab === 'hotels'
                          ? 'bg-[#0B4232] text-white shadow-sm'
                          : 'bg-[#FAF7F0] text-[#4F635B] hover:text-[#0F241D] border border-[#E6DEC8]'
                      }`}
                    >
                      {t('Stays')}
                    </button>
                  </div>

                  <button
                    onClick={() => navigate('/multicity')}
                    className="px-4 py-2 rounded-full border border-[#E6D19C] bg-[#FAF2DE] hover:bg-[#C4942E] text-[#8F6514] hover:text-white text-xs font-bold transition-all"
                  >
                    + Multi-City
                  </button>
                </div>

                {activeTab === 'flights' ? <FlightSearch /> : <HotelSearch />}

                <div className="mt-4 pt-3 border-t border-[#EFE9DB] flex flex-wrap items-center justify-between gap-2 text-[11px] font-semibold text-[#5B6E66]">
                  <span className="flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-emerald-600" /> Prices shown in SAR · Taxes included
                  </span>
                  <span>mada · Apple Pay · Tabby · Visa</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ═══ ASSURANCE RIBBON ═══ */}
      <section className="relative z-10 bg-white border-t border-[#E6DEC8]">
        <div className="max-w-[1440px] mx-auto px-6 lg:px-10">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-8 gap-y-4 py-5">
            {[
              { label: 'Ministry of Tourism', value: 'Licensed Saudi travel operator' },
              { label: 'IATA Accredited', value: 'Direct airline ticket issuance' },
              { label: 'Transparent SAR Fares', value: 'Taxes and fees shown up-front' },
              { label: 'Riyadh Service Desk', value: '24/7 in Arabic, English & Urdu' },
            ].map(item => (
              <div key={item.label} className="flex items-start gap-3">
                <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-[#C4942E] shrink-0" />
                <div>
                  <div className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-[#9C721B]">{item.label}</div>
                  <div className="text-xs font-semibold text-[#374B44] mt-0.5">{item.value}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ═══ RECENT SEARCHES RIBBON ═══ */}
      {recentSearches.length > 0 && (
        <section className="relative z-10 bg-white py-6 border-y border-[#E6DEC8]">
          <div className="max-w-[1440px] mx-auto px-6 lg:px-10">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="flex items-center gap-2.5">
                <span className="text-[#C4942E]">✦</span>
                <span className="text-xs font-extrabold uppercase tracking-[0.18em] text-[#0B4232]">Continue Your Search</span>
              </div>
              <div className="flex flex-wrap gap-3">
                {recentSearches.map((s: any, i: number) => (
                  <button
                    key={i}
                    onClick={() => navigate(`/flights?origin=${s.origin}&destination=${s.destination}&depart=${s.depart}${s.return ? `&return=${s.return}` : ''}&adults=${s.adults || 1}`)}
                    className="px-4 py-2 rounded-full bg-[#FAF7F0] border border-[#E6DEC8] hover:border-[#0B4232] text-left transition-all flex items-center gap-3 group"
                  >
                    <span className="text-xs font-extrabold text-[#0F241D] group-hover:text-[#0B4232]">{s.origin} → {s.destination}</span>
                    <span className="text-[11px] text-[#5B6E66]">{s.depart}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* ═══ DESTINATIONS GRID ═══ */}
      <ExploreDestinations />

      {/* ═══ POPULAR DEALS ═══ */}
      <TopDeals />

      {/* ═══ ARABIA BEYOND CLUB BAND ═══ */}
      <section className="relative py-20 md:py-24 bg-gradient-to-b from-[#FCF7EC] via-[#F8F0DE] to-[#FCF7EC] border-t border-[#E6DEC8] overflow-hidden">
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background: 'radial-gradient(circle at 12% 12%, rgba(196, 148, 46, 0.16), transparent 45%), radial-gradient(circle at 88% 82%, rgba(11, 66, 50, 0.08), transparent 50%)'
          }}
        />
        <div className="max-w-[1440px] mx-auto px-6 lg:px-10 relative z-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            <div className="lg:col-span-6 space-y-6">
              <div className="flex items-center gap-3">
                <span className="h-px w-10 bg-[#C4942E]" />
                <span className="text-[11px] font-extrabold uppercase tracking-[0.28em] text-[#9C721B]">Arabia Beyond Club</span>
              </div>
              <h2 className="font-display text-4xl md:text-5xl xl:text-6xl font-bold text-[#0F241D] leading-[1.05]">
                Earn Points on <span className="text-[#0B4232] italic">Every Trip</span>
              </h2>
              <p className="text-[#4F635B] text-base max-w-xl leading-relaxed">
                Collect rewards in SAR whenever you book flights or hotels across Saudia, Riyadh Air, and global partners. Unlock lounge privileges and tailor trip ideas to your travel preferences.
              </p>
              <div className="flex flex-wrap gap-3 pt-1">
                <button
                  onClick={() => navigate('/loyalty')}
                  className="px-7 py-3.5 rounded-full bg-[#0B4232] text-white text-xs font-bold uppercase tracking-wider hover:bg-[#083326] transition-all shadow-[0_14px_34px_-12px_rgba(11,66,50,0.55)] hover:-translate-y-0.5"
                >
                  Explore Membership
                </button>
                <button
                  onClick={() => navigate('/travel-quiz')}
                  className="px-7 py-3.5 rounded-full border border-[#E6DEC8] bg-white/70 text-[#0B4232] text-xs font-bold uppercase tracking-wider hover:border-[#C4942E] transition-all"
                >
                  Take Travel Style Quiz →
                </button>
              </div>
            </div>

            <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
              {[
                { tier: 'Gold Member', perk: '1.5x SAR points & priority route alerts', code: 'GOLD' },
                { tier: 'Platinum', perk: '2.0x points & complimentary airport lounges', code: 'PLATINUM' },
                { tier: 'Family Pooling', perk: 'Share points across up to six travellers', code: 'POOL' },
                { tier: 'Instant Redemption', perk: 'Pay part of any fare with points at checkout', code: 'REDEEM' },
              ].map(card => (
                <div
                  key={card.tier}
                  className="bg-white/90 border border-[#E6DEC8] hover:border-[#C4942E] rounded-2xl p-5 shadow-[0_10px_30px_-18px_rgba(11,66,50,0.35)] transition-all hover:-translate-y-0.5"
                >
                  <span className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-[#9C721B]">{card.code}</span>
                  <h4 className="font-display text-xl font-bold text-[#0F241D] mt-1">{card.tier}</h4>
                  <p className="text-xs text-[#4F635B] mt-1 leading-relaxed">{card.perk}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
