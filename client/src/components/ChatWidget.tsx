import { useState, useRef, useEffect } from 'react';
import { MessageSquare, X, Send, Loader2, Utensils, ImagePlus, PlaneTakeoff } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { sendMessageToAI, analyzeImage } from '../services/api';
import { useNavigate } from 'react-router-dom';
import { useAppSettings } from '../context/AppSettings';
import { useAuth } from '../context/AuthContext';

// Types for our messages
interface Message {
  id: number;
  role: 'user' | 'ai';
  text: string;
  flights?: any[];
  bookingStage?: string;
  showFlights?: boolean; // flag: should this message render flight cards?
  showSeatMap?: boolean; // flag: should this message render seat map?
  showMealPicker?: boolean; // flag: should this message render meal picker?
}

// ─── Seat Map Component ──────────────────────────────────────────
interface SeatMapProps {
  onSeatSelect: (seat: string) => void;
  selectedSeat: string | null;
}

function SeatMap({ onSeatSelect, selectedSeat }: SeatMapProps) {
  const rows = 12; // Shorter for display
  const columns = ['A', 'B', 'C', 'D', 'E', 'F'];
  const occupied = new Set(['1A', '1B', '2C', '3D', '4A', '5F', '8A', '10C', '12F']);

  return (
    <div className="bg-white rounded-2xl border border-[#E6DEC8] shadow-sm p-4 mt-3">
      <div className="text-[10px] font-extrabold text-[#0B4232] uppercase tracking-widest mb-4 flex items-center justify-center gap-2">
         Select Your Seat
      </div>

      <div className="flex justify-center gap-4 mb-4 text-[9px] font-bold uppercase tracking-tighter text-[#5B6E66]">
        <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 bg-[#FAF7F0] border border-[#D4C7A9] rounded-full" /> Available</span>
        <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 bg-[#0B4232] rounded-full" /> Selected</span>
        <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 bg-slate-200 rounded-full" /> Taken</span>
      </div>

      <div className="max-h-[180px] overflow-y-auto no-scrollbar px-2">
        <div className="grid grid-cols-6 gap-2 justify-items-center mb-2">
           {columns.map((col, i) => (
             <div key={col} className={`text-[9px] font-black text-[#9C721B] ${i === 3 ? 'ml-4' : ''}`}>{col}</div>
           ))}
        </div>
        {Array.from({ length: rows }, (_, r) => {
          const rowNum = r + 1;
          return (
            <div key={rowNum} className="flex justify-center gap-2 mb-2">
              {columns.map((col, i) => {
                const seatId = `${rowNum}${col}`;
                const isOccupied = occupied.has(seatId);
                const isSelected = selectedSeat === seatId;

                return (
                  <button
                    key={seatId}
                    disabled={isOccupied}
                    onClick={() => onSeatSelect(seatId)}
                    className={`w-6 h-7 rounded-lg text-[8px] font-black transition-all ${i === 3 ? 'ml-4' : ''} ${isSelected
                      ? 'bg-[#0B4232] text-white shadow-md scale-110'
                      : isOccupied
                        ? 'bg-slate-100 text-slate-300 border border-slate-200 cursor-not-allowed'
                        : 'bg-[#FAF7F0] border border-[#E6DEC8] text-[#0F241D] hover:border-[#0B4232] hover:text-[#0B4232]'
                      }`}
                  >
                    {rowNum}
                  </button>
                );
              })}
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ─── Meal Picker Component ───────────────────────────────────────
interface MealPickerProps {
  onMealSelect: (meal: string) => void;
}

const MEAL_OPTIONS = [
  { id: 'standard', label: 'Standard', emoji: '🍽️', desc: 'Regular meal' },
  { id: 'vegetarian', label: 'Vegetarian', emoji: '🥗', desc: 'No meat' },
  { id: 'vegan', label: 'Vegan', emoji: '🌱', desc: 'No animal products' },
  { id: 'halal', label: 'Halal', emoji: '🥩', desc: 'Halal certified' },
  { id: 'kosher', label: 'Kosher', emoji: '✡️', desc: 'Kosher certified' },
  { id: 'none', label: 'No Meal', emoji: '❌', desc: 'Skip meal' },
];

function MealPicker({ onMealSelect }: MealPickerProps) {
  return (
    <div className="bg-white rounded-2xl border border-[#E6DEC8] shadow-sm p-4 mt-3">
      <div className="text-[10px] font-extrabold text-[#0B4232] uppercase tracking-widest mb-4 flex items-center justify-center gap-2">
        <Utensils size={12} className="text-[#C4942E]" /> Choose Your Meal
      </div>
      <div className="grid grid-cols-2 gap-2">
        {MEAL_OPTIONS.map((meal) => (
          <button
            key={meal.id}
            onClick={() => onMealSelect(meal.label)}
            className="flex items-center gap-3 p-3 rounded-xl bg-[#FAF7F0] border border-[#E6DEC8] hover:border-[#0B4232] hover:bg-[#EDF5F2] transition-all text-left group"
          >
            <span className="text-xl group-hover:scale-110 transition-transform">{meal.emoji}</span>
            <div>
              <div className="text-[11px] font-bold text-[#0F241D] group-hover:text-[#0B4232]">{meal.label}</div>
              <div className="text-[9px] text-[#5B6E66] font-medium">{meal.desc}</div>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}

// ─── Formatted Text Component ────────────────────────────────────
function FormattedText({ text }: { text: string }) {
  if (!text) return null;

  // Split text into lines to handle \n
  const lines = text.split('\n');

  return (
    <>
      {lines.map((line, lineIdx) => {
        // Regex to find **bold** or *italic*
        // Group 1: Bold, Group 2: Italic
        const parts = line.split(/(\*\*.*?\*\*|\*.*?\*)/g);

        return (
          <div key={lineIdx} className={lineIdx > 0 ? 'mt-2' : ''}>
            {parts.map((part, partIdx) => {
              if (part.startsWith('**') && part.endsWith('**')) {
                return <strong key={partIdx} className="font-extrabold text-inherit">{part.slice(2, -2)}</strong>;
              }
              if (part.startsWith('*') && part.endsWith('*')) {
                return <em key={partIdx} className="italic opacity-90">{part.slice(1, -1)}</em>;
              }
              return part;
            })}
          </div>
        );
      })}
    </>
  );
}

// ─── Main Chat Widget ────────────────────────────────────────────
export default function ChatWidget() {
  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    {
      id: 1,
      role: 'ai',
      text: "Hello! I'm your **Arabia Beyond Travel Assistant**.\n\nTell me where you'd like to fly from Saudi Arabia or worldwide, or choose a preferred language & currency:\n\nLanguage: English, العربية, Français, Deutsch, Español\nCurrency: SAR, AED, USD, GBP, EUR",
      bookingStage: 'preferences',
    }
  ]);
  const [chips, setChips] = useState<string[]>(['English & SAR', 'العربية & SAR', 'English & AED', 'English & USD', 'English & GBP']);
  const [selectedFlightData, setSelectedFlightData] = useState<any>(null);
  const [allFlightResults, setAllFlightResults] = useState<any[]>([]);
  const [flightsShownOnce, setFlightsShownOnce] = useState(false); // track if flights were shown
  const [selectedSeat, setSelectedSeat] = useState<string | null>(null);
  const [seatMapShown, setSeatMapShown] = useState(false);
  const [mealPickerShown, setMealPickerShown] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();
  const { convertPrice, currency, setCurrency, language, setLanguage } = useAppSettings();
  const { user } = useAuth();

  // Auto-scroll to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isLoading]);

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onloadend = async () => {
      try {
        const base64String = reader.result as string;
        
        // Add User Message for Image Upload context
        const userMsg: Message = { id: Date.now(), role: 'user', text: "📸 [Inspiration Image Uploaded]" };
        setMessages(prev => [...prev, userMsg]);
        setIsLoading(true);
        setChips([]);

        // Call analyzeImage API
        const aiResponse = await analyzeImage(base64String, file.type);
        
        // Trigger a fake text send with the context found
        if (aiResponse && aiResponse.destination) {
          const generatedPrompt = `I uploaded an image! I am looking for a ${aiResponse.vibe || "trip"} near ${aiResponse.destination} for ${aiResponse.duration || 3} days. Can you find flights for me?`;
          // Need to call handleSend but pass the prompt programmatically.
          // Since handleSend itself adds a user message, we might skip the secondary user message to avoid duplicate chat bubbles
          // but calling handleSend directly adds another user message. 
          // Let's modify the UI so the user only sees "User: Image Uploaded", but the AI receives the generatedPrompt in the background history.
          // A simple way is to delete the latest userMsg and just pass `generatedPrompt` to handleSend, which will add it as text automatically.
          
          // Let's just remove the placeholder and use handleSend
          setMessages(prev => prev.filter(m => m.id !== userMsg.id));
          handleSend(`📸 [Uploaded Image]\n\nBased on your image, I'm looking for a ${aiResponse.vibe || "trip"} near ${aiResponse.destination} for ${aiResponse.duration || 3} days...`);
        } else {
          setMessages(prev => prev.filter(m => m.id !== userMsg.id));
          handleSend("I uploaded an image to find a travel destination, but couldn't identify a location.");
        }
      } catch (err) {
        console.error('Image analysis failed:', err);
        const aiMsg: Message = { id: Date.now() + 1, role: 'ai', text: "Sorry, I couldn't analyze the image to find a destination. Please try another one." };
        setMessages(prev => [...prev, aiMsg]);
        setIsLoading(false);
      }
      if (fileInputRef.current) fileInputRef.current.value = "";
    };
    reader.readAsDataURL(file);
  };

  const handleSend = async (text: string) => {
    if (!text.trim()) return;

    // 1. Add User Message
    const userMsg: Message = { id: Date.now(), role: 'user', text };
    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setIsLoading(true);
    setChips([]);

    // 2. Build conversation history for Gemini
    const history = messages
      .filter(m => m.id !== 1)
      .map(m => ({
        role: m.role === 'user' ? 'user' : 'model',
        parts: [{ text: m.text }],
      }));

    // 3. Call AI Backend with history
    const response = await sendMessageToAI(text, history, user?.savedTravelers);

    // Sync preferred currency/language to global app state so other pages respect it
    if (response.preferred_currency && response.preferred_currency !== currency) {
      setCurrency(response.preferred_currency);
    }
    if (response.preferred_language && response.preferred_language !== language && typeof response.preferred_language === 'string') {
      // Map AI's full language name back to short code if possible, or just exact match
      const langMatch = ['en', 'ar', 'hi', 'fr', 'de', 'zh', 'es'].find(code =>
        (response.preferred_language as string).toLowerCase().includes(code) ||
        (code === 'en' && response.preferred_language === 'English') ||
        (code === 'hi' && response.preferred_language === 'हिन्दी') ||
        (code === 'ar' && response.preferred_language === 'العربية')
      );
      if (langMatch) setLanguage(langMatch);
    }

    // 4. Store flight results if present (only the first time)
    const hasNewFlights = response.flight_results && Array.isArray(response.flight_results) && response.flight_results.length > 0;
    if (hasNewFlights && response.flight_results) {
      setAllFlightResults(response.flight_results as any[]);
    }

    // 5. Handle flight selection — track the selected flight
    if (response.selected_flight_index !== null && response.selected_flight_index !== undefined) {
      const idx = Number(response.selected_flight_index);
      if (allFlightResults[idx]) {
        setSelectedFlightData(allFlightResults[idx]);
      }
    }

    // 6. Handle payment redirect
    if (response.redirect_to_payment === true || response.redirect_to_payment === "true" as any) {
      const flight = selectedFlightData || allFlightResults[0];
      if (flight) {
        const bookingState = {
          flight,
          passenger: response.passenger_info || {},
          contact: response.contact_info || {},
          seatPreference: response.seat_preference || selectedSeat || '',
          mealPreference: response.meal_preference || '',
          cancellationPlan: 'free',
          isRoundTrip: false,
        };

        const aiMsg: Message = {
          id: Date.now() + 1,
          role: 'ai',
          text: response.message + "\n\n✈️ Redirecting you to the payment page...",
          bookingStage: 'confirm',
        };
        setMessages(prev => [...prev, aiMsg]);
        setIsLoading(false);

        setTimeout(() => {
          navigate('/payment', { state: bookingState });
        }, 1500);
        return;
      }
    }

    // 7. Determine which rich UI to show on this message
    const shouldShowFlights = hasNewFlights && !flightsShownOnce;
    const shouldShowSeatMap = response.booking_stage === 'seat_selection' && !seatMapShown;
    const shouldShowMealPicker = response.booking_stage === 'meal_selection' && !mealPickerShown;

    if (shouldShowFlights) {
      setFlightsShownOnce(true);
    }
    if (shouldShowSeatMap) {
      setSeatMapShown(true);
    }
    if (shouldShowMealPicker) {
      setMealPickerShown(true);
    }

    // 8. Add AI Response
    const aiMsg: Message = {
      id: Date.now() + 1,
      role: 'ai',
      text: response.message,
      flights: response.flight_results,
      bookingStage: response.booking_stage,
      showFlights: shouldShowFlights,
      showSeatMap: shouldShowSeatMap,
      showMealPicker: shouldShowMealPicker,
    };

    setMessages(prev => [...prev, aiMsg]);
    setChips(response.suggested_chips || []);
    setIsLoading(false);
  };

  // Handle flight card selection
  const handleFlightSelect = (index: number) => {
    setSelectedFlightData(allFlightResults[index]);
    handleSend(`I'll take flight ${index + 1}`);
  };

  // Handle seat selection from seat map
  const handleSeatSelect = (seatId: string) => {
    setSelectedSeat(seatId);
    handleSend(`I'd like seat ${seatId}`);
  };

  // Handle meal selection
  const handleMealSelect = (meal: string) => {
    handleSend(`I'd like the ${meal} meal`);
  };

  return (
    <div className="fixed bottom-6 right-6 z-[9999] flex flex-col items-end font-sans" style={{ pointerEvents: 'none' }}>

      {/* CHAT WINDOW */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.93 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.93 }}
            transition={{ type: 'spring', stiffness: 300, damping: 28 }}
            style={{ pointerEvents: 'all' }}
            className="w-[360px] sm:w-[390px] h-[590px] max-h-[calc(100vh-7rem)] bg-white rounded-[28px] shadow-[0_24px_60px_rgba(11,66,50,0.22)] flex flex-col overflow-hidden border border-[#E6DEC8] mb-4"
          >
            {/* Header */}
            <div className="bg-[#0B4232] p-5 flex justify-between items-center shrink-0 border-b border-[#C4942E]/35 relative overflow-hidden">
              <div className="flex items-center gap-3.5 relative z-10">
                <div className="w-12 h-12 bg-white rounded-2xl flex items-center justify-center p-2 shadow-sm overflow-hidden">
                  <img src="/arabia-beyond-icon.png" alt="Arabia Beyond Logo" className="w-full h-full object-contain" />
                </div>
                <div>
                  <h3 className="text-white font-display text-xl font-bold leading-tight">
                    Arabia Beyond <span className="text-[#E8C56E] italic">Assistant</span>
                  </h3>
                  <div className="flex items-center gap-1.5 mt-0.5">
                    <span className="w-1.5 h-1.5 bg-emerald-400 rounded-full animate-pulse" />
                    <p className="text-[#D2E2DC] text-[10px] font-bold uppercase tracking-wider">Online · Flight &amp; Trip Help</p>
                  </div>
                </div>
              </div>
              <button onClick={() => setIsOpen(false)} className="text-white/75 hover:text-white bg-white/10 hover:bg-white/20 p-2 rounded-full transition-all hover:rotate-90 relative z-10">
                <X size={18} />
              </button>
            </div>

            {/* Messages Area */}
            <div className="flex-1 overflow-y-auto p-5 space-y-5 bg-[#FAF7F0]">
              {messages.map((msg) => (
                <div key={msg.id} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                  <div className={`max-w-[85%] space-y-2 ${msg.role === 'user' ? 'items-end' : 'items-start'}`}>
                    <div
                      className={`px-4 py-3 rounded-2xl text-[13px] font-medium leading-relaxed shadow-sm transition-all ${msg.role === 'user'
                        ? 'bg-[#0B4232] text-white rounded-br-none'
                        : 'bg-white border border-[#E6DEC8] text-[#0F241D] rounded-bl-none'
                        }`}
                    >
                      <FormattedText text={msg.text} />
                    </div>

                    {/* RICH FLIGHT RESULTS */}
                    {msg.showFlights && msg.flights && msg.flights.length > 0 && (
                      <div className="mt-3 space-y-3 w-full">
                        {msg.flights.slice(0, 4).map((flight: any, index: number) => (
                          <div
                            key={index}
                            className="bg-white p-4 rounded-2xl border border-[#E6DEC8] shadow-sm hover:border-[#C4942E] transition-all group"
                          >
                            <div className="flex items-center gap-2 mb-3">
                              <div className="w-8 h-8 rounded-lg bg-white flex items-center justify-center p-1 border border-[#E6DEC8] shrink-0">
                                <img
                                  src={`https://images.kiwi.com/airlines/64/${flight.airlineCode}.png`}
                                  alt={flight.airline}
                                  className="w-full h-full object-contain"
                                  onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }}
                                />
                              </div>
                              <span className="font-bold text-[#0F241D] text-[10px] uppercase tracking-wider">{flight.airline}</span>
                              <span className="text-[10px] font-bold text-[#9C721B] ml-auto">{flight.flightNumbers}</span>
                            </div>
                            <div className="flex items-center justify-between mb-4">
                              <div className="text-center">
                                <div className="text-lg font-display font-bold text-[#0F241D]">{flight.departureTime}</div>
                                <div className="text-[10px] font-bold text-[#5B6E66] uppercase">{flight.origin}</div>
                              </div>
                              <div className="flex-1 mx-4 flex flex-col items-center">
                                <div className="text-[9px] font-bold text-[#0B4232] uppercase tracking-wider mb-1">{flight.duration}</div>
                                <div className="w-full h-[2px] bg-[#E6DEC8] relative">
                                  <div className="absolute left-0 top-1/2 -translate-y-1/2 w-1.5 h-1.5 bg-[#C4942E] rounded-full" />
                                  <div className="absolute right-0 top-1/2 -translate-y-1/2 w-1.5 h-1.5 bg-[#0B4232] rounded-full" />
                                  <PlaneTakeoff size={10} className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 text-[#0B4232]" />
                                </div>
                                <div className="text-[8px] font-bold text-[#6E7F78] uppercase mt-1">{flight.stops === 0 ? 'Non-stop' : `${flight.stops} stop`}</div>
                              </div>
                              <div className="text-center">
                                <div className="text-lg font-display font-bold text-[#0F241D]">{flight.arrivalTime}</div>
                                <div className="text-[10px] font-bold text-[#5B6E66] uppercase">{flight.destination}</div>
                              </div>
                            </div>
                            <div className="flex items-center justify-between pt-3 border-t border-[#EFE9DB]">
                              <div className="font-extrabold text-[#0B4232] text-sm">
                                {convertPrice(flight.price, flight.currency || 'GBP')}
                              </div>
                              <button
                                onClick={() => handleFlightSelect(index)}
                                className="bg-[#0B4232] text-white text-[10px] font-bold uppercase tracking-wider px-5 py-2 rounded-full hover:bg-[#083326] transition-all"
                              >
                                Select
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* SEAT MAP — only shown once when stage is seat_selection */}
                    {msg.showSeatMap && (
                      <SeatMap onSeatSelect={handleSeatSelect} selectedSeat={selectedSeat} />
                    )}

                    {/* MEAL PICKER — only shown once when stage is meal_selection */}
                    {msg.showMealPicker && (
                      <MealPicker onMealSelect={handleMealSelect} />
                    )}
                  </div>
                </div>
              ))}

              {/* Loading Indicator */}
              {isLoading && (
                <div className="flex justify-start">
                  <div className="bg-white px-4 py-3 rounded-2xl rounded-bl-none border border-[#E6DEC8] shadow-sm flex items-center gap-2.5">
                    <Loader2 size={16} className="animate-spin text-[#0B4232]" />
                    <span className="text-xs text-[#5B6E66]">Searching options...</span>
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Chips Area */}
            {chips.length > 0 && (
              <div className="px-5 py-2.5 bg-white border-t border-[#EFE9DB] flex gap-2 overflow-x-auto no-scrollbar">
                {chips.map((chip, idx) => (
                  <button
                    key={idx}
                    onClick={() => handleSend(chip)}
                    className="whitespace-nowrap bg-[#FAF7F0] hover:bg-[#0B4232] text-[#0B4232] hover:text-white px-4 py-2 rounded-full text-[11px] font-bold border border-[#E6DEC8] shadow-sm transition-all"
                  >
                    {chip}
                  </button>
                ))}
              </div>
            )}

            {/* Input Area */}
            <div className="p-4 bg-white border-t border-[#E6DEC8]">
              <input 
                type="file" 
                accept="image/*" 
                ref={fileInputRef} 
                onChange={handleImageUpload} 
                className="hidden" 
              />
              <form
                onSubmit={(e) => { e.preventDefault(); handleSend(input); }}
                className="flex items-center gap-2.5"
              >
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={isLoading}
                  className="bg-[#FAF7F0] hover:bg-[#EDF5F2] text-[#4F635B] hover:text-[#0B4232] p-3 rounded-2xl border border-[#E6DEC8] transition-all disabled:opacity-50 flex-shrink-0"
                  title="Search with a photo"
                >
                  <ImagePlus size={20} />
                </button>
                <input
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="Ask about flights, dates, or cities..."
                  className="flex-1 bg-[#FAF7F0] border border-[#E6DEC8] rounded-2xl px-4 py-3 text-sm font-medium text-[#0F241D] focus:outline-none focus:border-[#0B4232] transition-all placeholder:text-[#8E9B95]"
                />
                <button
                  type="submit"
                  disabled={isLoading || !input.trim()}
                  className="bg-[#0B4232] hover:bg-[#083326] text-white p-3.5 rounded-2xl transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-sm"
                >
                  <Send size={19} />
                </button>
              </form>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Travel Assistant FAB ── */}
      <div className="relative" style={{ pointerEvents: 'all' }}>

        <motion.button
          whileHover={{ scale: 1.08, y: -4 }}
          whileTap={{ scale: 0.94 }}
          onClick={() => setIsOpen(v => !v)}
          className="relative flex items-center justify-center cursor-pointer group outline-none"
          style={{ width: 64, height: 64 }}
        >
          {/* Main Bubble Shape */}
          <div className="relative w-full h-full bg-[#0B4232] rounded-[22px] rounded-br-none border-2 border-[#C4942E] shadow-[0_14px_35px_rgba(11,66,50,0.35)] flex items-center justify-center overflow-hidden transition-all duration-300">
            <AnimatePresence mode="wait">
              {isOpen ? (
                <motion.div
                  key="close"
                  initial={{ rotate: -90, opacity: 0, scale: 0.5 }}
                  animate={{ rotate: 0, opacity: 1, scale: 1 }}
                  exit={{ rotate: 90, opacity: 0, scale: 0.5 }}
                  transition={{ duration: 0.25 }}
                >
                  <X size={24} className="text-white" />
                </motion.div>
              ) : (
                <motion.div
                  key="chat"
                  initial={{ rotate: 90, opacity: 0, scale: 0.5 }}
                  animate={{ rotate: 0, opacity: 1, scale: 1 }}
                  exit={{ rotate: -90, opacity: 0, scale: 0.5 }}
                  transition={{ duration: 0.25 }}
                  className="flex flex-col items-center justify-center"
                >
                  <div className="relative">
                    <div className="w-10 h-10 flex items-center justify-center bg-white/10 rounded-xl border border-white/15">
                      <MessageSquare size={20} className="text-[#E8C56E]" />
                    </div>
                    <div className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-emerald-400 rounded-full border-2 border-[#0B4232]" />
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </motion.button>
      </div>
    </div>
  );
}