import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import FlightSegmentCard from '../components/FlightSegmentCard';
import { ArrowLeft, Heart, MessageSquare } from 'lucide-react';

export default function SharedCollectionView() {
    const { shareId } = useParams();
    const [board, setBoard] = useState<any>(null);
    const [loading, setLoading] = useState(true);
    const [joined, setJoined] = useState(false);

    useEffect(() => {
        setTimeout(() => {
            setBoard({
                name: "Red Sea & Mediterranean Escapes",
                icon: "🌴",
                shared: true,
                shareId: shareId,
                author: "Tariq A.",
                flights: [
                    {
                        airline: "Saudia",
                        airlineCode: "SV",
                        origin: "RUH",
                        destination: "IST",
                        departureTime: "09:45",
                        arrivalTime: "14:05",
                        duration: "4h 20m",
                        flightNumbers: "SV 257",
                        price: "1,490",
                        currency: "SAR",
                        stops: 0
                    }
                ]
            });
            setLoading(false);
        }, 1200);
    }, [shareId]);

    if (loading) {
        return (
            <div className="min-h-screen bg-[#FAF7F0] text-[#0F241D] flex flex-col items-center justify-center p-6">
                <div className="w-14 h-14 border-4 border-[#E6DEC8] border-t-[#0B4232] rounded-full animate-spin mb-6" />
                <h2 className="font-display text-2xl font-bold text-[#0B4232] animate-pulse">Loading Shared Trip...</h2>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-[#FAF7F0] text-[#0F241D] pt-24 pb-20 px-4 md:px-8">
            <div className="max-w-4xl mx-auto">
                <Link to="/" className="inline-flex items-center gap-2 text-[#0B4232] hover:underline font-bold text-xs uppercase tracking-wider mb-8 transition-colors group">
                    <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
                    Back to Arabia Beyond
                </Link>

                <div className="bg-white border border-[#E6DEC8] shadow-sm rounded-3xl overflow-hidden mb-10">
                    <div className="p-8 md:p-10 border-b border-[#EFE9DB] bg-[#FAF7F0]">
                        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                            <div className="flex items-center gap-5">
                                <div className="text-5xl w-16 h-16 rounded-2xl bg-white border border-[#E6DEC8] flex items-center justify-center shrink-0 shadow-sm">{board.icon}</div>
                                <div>
                                    <h1 className="font-display text-3xl md:text-4xl font-bold text-[#0F241D] tracking-tight">{board.name}</h1>
                                    <div className="flex items-center gap-3 mt-3">
                                        <div className="flex -space-x-2">
                                            {[1, 2, 3].map(i => (
                                                <div key={i} className="w-8 h-8 rounded-full border-2 border-white bg-[#0B4232] flex items-center justify-center text-[10px] font-black text-[#E8C56E]">
                                                    {String.fromCharCode(64 + i)}
                                                </div>
                                            ))}
                                        </div>
                                        <span className="text-xs font-medium text-[#4F635B]">Shared by {board.author} · 3 Companions</span>
                                    </div>
                                </div>
                            </div>
                            <button
                                onClick={() => setJoined(!joined)}
                                className={`px-7 py-4 rounded-2xl font-bold text-xs uppercase tracking-wider transition-all flex items-center gap-2 shadow-sm ${joined ? 'bg-emerald-700 text-white' : 'bg-[#0B4232] text-white hover:bg-[#083326]'}`}
                            >
                                {joined ? <CheckIcon /> : <Heart className="w-4 h-4" />}
                                {joined ? 'Joined Trip' : 'Join Planning'}
                            </button>
                        </div>
                    </div>

                    <div className="p-8 md:p-10 space-y-8">
                        <div>
                            <h2 className="font-display text-2xl font-bold text-[#0F241D] mb-6 flex items-center gap-2.5">
                                <PlaneIcon className="w-5 h-5 text-[#0B4232]" />
                                Flight Options
                            </h2>
                            <div className="grid grid-cols-1 gap-6">
                                {board.flights.map((f: any, i: number) => (
                                    <div key={i} className="relative group">
                                        <FlightSegmentCard flight={f} label="Suggested Flight" />
                                        <div className="mt-3 flex items-center gap-4 px-2">
                                            <button className="flex items-center gap-1.5 text-xs font-bold text-[#4F635B] hover:text-[#0B4232] transition-colors">
                                                👍 12 Votes
                                            </button>
                                            <button className="flex items-center gap-1.5 text-xs font-bold text-[#4F635B] hover:text-[#0B4232] transition-colors">
                                                <MessageSquare className="w-4 h-4 text-[#C4942E]" /> 4 Notes
                                            </button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>

                        <div className="bg-[#FAF7F0] rounded-3xl p-8 border border-[#E6DEC8] text-center">
                            <h3 className="font-display text-xl font-bold text-[#0F241D] mb-2">Suggest another flight?</h3>
                            <p className="text-[#4F635B] text-sm mb-6">Compare Saudia, flynas, Emirates &amp; international airlines and add options to this trip list.</p>
                            <Link to="/" className="inline-flex items-center gap-2 text-[#0B4232] text-xs font-bold uppercase tracking-wider hover:underline">
                                Search Flights <ArrowLeft className="w-4 h-4 rotate-180" />
                            </Link>
                        </div>
                    </div>
                </div>

                <div className="fixed bottom-8 right-8 z-50">
                    <button className="w-14 h-14 bg-[#0B4232] text-white rounded-full shadow-2xl border-2 border-[#C4942E] flex items-center justify-center hover:scale-110 transition-transform relative group">
                        <MessageSquare className="w-6 h-6 text-[#E8C56E]" />
                        <span className="absolute -top-1 -right-1 w-6 h-6 bg-[#C4942E] text-white rounded-full flex items-center justify-center text-[10px] font-bold border-2 border-white">4</span>
                    </button>
                </div>
            </div>
        </div>
    );
}

function CheckIcon() {
    return <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" /></svg>;
}

function PlaneIcon({ className }: { className?: string }) {
    return <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" /></svg>;
}
