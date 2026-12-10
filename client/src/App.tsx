import { useState, useEffect } from 'react';
import ChatWidget from './components/ChatWidget';
import CookieConsent from './components/CookieConsent';
import MobileBottomNav from './components/MobileBottomNav';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ErrorBoundary } from 'react-error-boundary';
import { AuthProvider } from './context/AuthContext';
import { GoogleOAuthProvider } from '@react-oauth/google';
import { Routes, Route, useNavigate } from 'react-router-dom';
import HomePage from './pages/HomePage';
import FlightsPage from './pages/FlightsPage';
import AuthPage from './pages/AuthPage';
import MyTripsPage from './pages/MyTripsPage';
import FlightBookingPage from './pages/FlightBookingPage';
import FlightAddonsPage from './pages/FlightAddonsPage';
import FlightPaymentPage from './pages/FlightPaymentPage';
import PaymentSuccessPage from './pages/PaymentSuccessPage';
import PaymentCancelPage from './pages/PaymentCancelPage';
import HotelsPage from './pages/HotelsPage';
import MulticityPage from './pages/MulticityPage';
import MulticityResultsPage from './pages/MulticityResultsPage';
import EditProfilePage from './pages/EditProfilePage';
import LoyaltyDashboard from './pages/LoyaltyDashboard';
import FlightAlertsPage from './pages/FlightAlertsPage';
import AdminPanel from './pages/AdminPanel';
import FareSelectPage from './pages/FareSelectPage';
import TravelQuizPage from './pages/TravelQuizPage';
import CollectionsPage from './pages/CollectionsPage';
import SharedCollectionView from './pages/SharedCollectionView';

/* ── 404 Page ── */
function NotFoundPage() {
  const nav = useNavigate();
  return (
    <div className="min-h-screen bg-[#021A14] arabian-lattice flex items-center justify-center p-6 text-white">
      <div className="text-center max-w-md editorial-glass rounded-[32px] p-10">
        <div className="text-8xl font-display font-bold text-[#D4AF37] mb-2">404</div>
        <div className="text-5xl mb-6">✦</div>
        <h1 className="font-display text-3xl font-bold text-white mb-2">Route Off Our Radar</h1>
        <p className="text-[#C7D6CF] text-sm mb-8">The terminal or destination you requested has moved or does not exist.</p>
        <button onClick={() => nav('/')} className="bg-[#D4AF37] text-[#021A14] px-8 py-3.5 rounded-full font-black text-xs uppercase tracking-[0.2em] hover:bg-[#F3E5AB] transition-colors shadow-lg">Return to Arabia Beyond</button>
      </div>
    </div>
  );
}

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 2,
      refetchOnWindowFocus: false,
    },
  },
});

function GlobalErrorFallback({ error, resetErrorBoundary }: any) {
  return (
    <div className="min-h-screen bg-[#021A14] flex flex-col items-center justify-center p-6 text-center text-white">
      <div className="editorial-glass p-8 rounded-3xl max-w-md w-full border border-red-400/30">
        <div className="w-16 h-16 bg-red-500/15 text-red-400 rounded-full flex items-center justify-center mx-auto mb-4 text-3xl border border-red-400/30">⚠️</div>
        <h2 className="font-display text-2xl font-bold text-white mb-2">Unexpected Interruption</h2>
        <p className="text-sm text-[#C7D6CF] mb-6">{error.message || 'An unexpected error occurred in the application.'}</p>
        <button onClick={resetErrorBoundary} className="bg-[#D4AF37] text-[#021A14] font-black py-3 px-6 rounded-full hover:bg-[#F3E5AB] transition-colors w-full uppercase tracking-widest text-xs">
          Restore Session
        </button>
      </div>
    </div>
  );
}

export default function App() {
  const [isLoading, setIsLoading] = useState(true);
  const [fadeOut, setFadeOut] = useState(false);

  useEffect(() => {
    // Wait for 1.5 seconds, then start fade out
    const timer = setTimeout(() => {
      setFadeOut(true);
      // Wait for fade out animation to finish (500ms) before unmounting
      setTimeout(() => setIsLoading(false), 500);
    }, 1500);
    return () => clearTimeout(timer);
  }, []);

  return (
    <GoogleOAuthProvider clientId={(import.meta.env && import.meta.env.VITE_GOOGLE_CLIENT_ID) || 'dummy-client-id'}>
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <ErrorBoundary FallbackComponent={GlobalErrorFallback} onReset={() => window.location.href = '/'}>
            {isLoading && (
          <div
            className={`fixed inset-0 z-[9999] bg-[#021A14] arabian-lattice flex flex-col items-center justify-center transition-opacity duration-500 ease-in-out ${fadeOut ? 'opacity-0' : 'opacity-100'
              }`}
          >
            <div className="relative flex flex-col items-center gap-8">
              <img
                src="/arabia-beyond-logo.png"
                alt="Arabia Beyond"
                className="h-24 md:h-36 w-auto object-contain animate-pulse drop-shadow-[0_0_24px_rgba(212,175,55,0.28)]"
              />
              <div className="w-48 h-1 bg-white/10 rounded-full overflow-hidden">
                <div className="h-full bg-cl-yellow rounded-full w-1/2 animate-shimmer" />
              </div>
            </div>
          </div>
        )}
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/flights" element={<FlightsPage />} />
          <Route path="/fare-select" element={<FareSelectPage />} />
          <Route path="/book" element={<FlightBookingPage />} />
          <Route path="/addons" element={<FlightAddonsPage />} />
          <Route path="/payment" element={<FlightPaymentPage />} />
          <Route path="/payment-success" element={<PaymentSuccessPage />} />
          <Route path="/payment-cancel" element={<PaymentCancelPage />} />
          <Route path="/hotels" element={<HotelsPage />} />
          <Route path="/multicity" element={<MulticityPage />} />
          <Route path="/multicity-results" element={<MulticityResultsPage />} />
          <Route path="/auth" element={<AuthPage />} />
          <Route path="/travel-quiz" element={<TravelQuizPage />} />
          <Route path="/my-trips" element={<MyTripsPage />} />
          <Route path="/profile" element={<EditProfilePage />} />
          <Route path="/loyalty" element={<LoyaltyDashboard />} />
          <Route path="/flight-alerts" element={<FlightAlertsPage />} />
          <Route path="/collections" element={<CollectionsPage />} />
          <Route path="/collections/shared/:shareId" element={<SharedCollectionView />} />
          <Route path="/admin" element={<AdminPanel />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
        {/* Mobile Bottom Navigation */}
        <MobileBottomNav />
        {/* GDPR Cookie Consent */}
        <CookieConsent />
        {/* Floating AI Chat (bottom-right) global for all pages */}
        <div className="fixed bottom-6 right-6 z-50 md:bottom-6 bottom-20">
          <ChatWidget />
          </div>
          </ErrorBoundary>
        </AuthProvider>
      </QueryClientProvider>
    </GoogleOAuthProvider>
  );
}