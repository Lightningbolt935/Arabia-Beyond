import { useState, useEffect, lazy, Suspense } from 'react';
import CookieConsent from './components/CookieConsent';
import MobileBottomNav from './components/MobileBottomNav';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ErrorBoundary } from 'react-error-boundary';
import { AuthProvider } from './context/AuthContext';
import { GoogleOAuthProvider } from '@react-oauth/google';
import { Routes, Route, useNavigate } from 'react-router-dom';
import HomePage from './pages/HomePage';

/* Route-level code splitting — only the landing page ships in the entry chunk,
   every other route (and its heavy deps like jspdf / html2canvas) loads on demand. */
const FlightsPage = lazy(() => import('./pages/FlightsPage'));
const AuthPage = lazy(() => import('./pages/AuthPage'));
const MyTripsPage = lazy(() => import('./pages/MyTripsPage'));
const FlightBookingPage = lazy(() => import('./pages/FlightBookingPage'));
const FlightAddonsPage = lazy(() => import('./pages/FlightAddonsPage'));
const FlightPaymentPage = lazy(() => import('./pages/FlightPaymentPage'));
const PaymentSuccessPage = lazy(() => import('./pages/PaymentSuccessPage'));
const PaymentCancelPage = lazy(() => import('./pages/PaymentCancelPage'));
const HotelsPage = lazy(() => import('./pages/HotelsPage'));
const MulticityPage = lazy(() => import('./pages/MulticityPage'));
const MulticityResultsPage = lazy(() => import('./pages/MulticityResultsPage'));
const EditProfilePage = lazy(() => import('./pages/EditProfilePage'));
const LoyaltyDashboard = lazy(() => import('./pages/LoyaltyDashboard'));
const FlightAlertsPage = lazy(() => import('./pages/FlightAlertsPage'));
const AdminPanel = lazy(() => import('./pages/AdminPanel'));
const FareSelectPage = lazy(() => import('./pages/FareSelectPage'));
const TravelQuizPage = lazy(() => import('./pages/TravelQuizPage'));
const CollectionsPage = lazy(() => import('./pages/CollectionsPage'));
const SharedCollectionView = lazy(() => import('./pages/SharedCollectionView'));
/* Floating widget — keeps framer-motion out of the first-load bundle */
const ChatWidget = lazy(() => import('./components/ChatWidget'));

/* Shown only while a lazily-loaded route chunk is in flight */
function RouteFallback() {
  return (
    <div className="min-h-screen bg-[#021A14] flex items-center justify-center">
      <div className="w-40 h-1 bg-white/10 rounded-full overflow-hidden">
        <div className="h-full bg-cl-yellow rounded-full w-1/2 animate-shimmer" />
      </div>
    </div>
  );
}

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
          <Suspense fallback={<RouteFallback />}>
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
          </Suspense>
        {/* Mobile Bottom Navigation */}
        <MobileBottomNav />
        {/* GDPR Cookie Consent */}
        <CookieConsent />
        {/* Floating AI Chat (bottom-right) global for all pages */}
        <div className="fixed bottom-6 right-6 z-50 md:bottom-6 bottom-20">
          <Suspense fallback={null}>
            <ChatWidget />
          </Suspense>
        </div>
          </ErrorBoundary>
        </AuthProvider>
      </QueryClientProvider>
    </GoogleOAuthProvider>
  );
}