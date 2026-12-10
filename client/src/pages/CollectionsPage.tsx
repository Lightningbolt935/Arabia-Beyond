import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import FlightSegmentCard from '../components/FlightSegmentCard';
import GroupInviteModal from '../components/GroupInviteModal';
import { Share2, Users, Globe, Lock } from 'lucide-react';

export default function CollectionsPage() {
    const { user, updateProfile } = useAuth();
    const navigate = useNavigate();

    const [boards, setBoards] = useState<any[]>(user?.collections || []);
    const [selectedBoard, setSelectedBoard] = useState<any>(null);
    const [isInviteModalOpen, setIsInviteModalOpen] = useState(false);

    useEffect(() => {
        setBoards(user?.collections || []);
    }, [user?.collections]);

    const handleUpdateBoard = async (updatedBoard: any) => {
        const newBoards = boards.map(b => b.name === updatedBoard.name ? updatedBoard : b);
        setBoards(newBoards);
        if (updateProfile) {
            await updateProfile({ collections: newBoards } as any);
        }
    };

    return (
        <div className="min-h-screen bg-[#FAF7F0] text-[#0F241D] pt-24 pb-20 px-4 md:px-8">
            <div className="max-w-7xl mx-auto">
                <div className="flex flex-wrap items-center justify-between gap-4 mb-10 pb-6 border-b border-[#E6DEC8]">
                    <div>
                        <span className="text-[11px] font-extrabold uppercase tracking-[0.2em] text-[#9C721B] block mb-2">Saved Trips</span>
                        <h1 className="font-display text-4xl font-bold text-[#0F241D] tracking-tight">
                            Your Trip Lists
                        </h1>
                        <p className="text-[#4F635B] mt-2 text-sm">Saved flights and shared trip plans with your family or travel companions.</p>
                    </div>
                    {user?.travel_DNA && (
                        <div className="bg-white border border-[#E6DEC8] shadow-sm text-[#0B4232] px-5 py-3 rounded-2xl text-xs font-bold flex items-center gap-2 uppercase tracking-wider">
                            <span>Travel Style:</span>
                            <span className="text-[#9C721B]">{user.travel_DNA.budget} · {user.travel_DNA.climate}</span>
                        </div>
                    )}
                </div>

                {boards.length === 0 ? (
                    <div className="text-center bg-white border border-[#E6DEC8] shadow-sm p-14 md:p-20 rounded-3xl max-w-2xl mx-auto">
                        <div className="text-6xl mb-6">🧳</div>
                        <h2 className="font-display text-3xl font-bold text-[#0F241D] mb-3">No Saved Trips Yet</h2>
                        <p className="text-[#4F635B] mb-8 max-w-md mx-auto text-sm leading-relaxed">
                            Save flights while searching to organize options and share trip lists with others.
                        </p>
                        <button
                            onClick={() => navigate('/flights')}
                            className="bg-[#0B4232] hover:bg-[#083326] text-white font-bold text-xs uppercase tracking-wider px-10 py-4 rounded-2xl shadow-md transition-all hover:-translate-y-0.5"
                        >
                            Browse Flights
                        </button>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                        {boards.map((board, idx) => (
                            <div key={idx} className="bg-white border border-[#E6DEC8] shadow-sm rounded-3xl overflow-hidden hover:border-[#C4942E] transition-all duration-300 group flex flex-col h-full">
                                <div className="p-6 border-b border-[#EFE9DB] flex items-center justify-between bg-[#FAF7F0]">
                                    <div className="flex items-center gap-3">
                                        <span className="text-3xl">{board.icon || '📌'}</span>
                                        <div>
                                            <h3 className="font-display text-xl font-bold text-[#0F241D]">{board.name}</h3>
                                            <div className="flex items-center gap-1.5 mt-1">
                                                {board.shared ? (
                                                    <span className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
                                                        <Globe className="w-2.5 h-2.5" /> Public
                                                    </span>
                                                ) : (
                                                    <span className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-[#5B6E66]">
                                                        <Lock className="w-2.5 h-2.5 text-[#9C721B]" /> Private
                                                    </span>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                    <button
                                        onClick={() => { setSelectedBoard(board); setIsInviteModalOpen(true); }}
                                        className="w-10 h-10 flex items-center justify-center rounded-2xl bg-white border border-[#E6DEC8] text-[#0B4232] hover:bg-[#0B4232] hover:text-white transition-all"
                                        title="Share Trip List"
                                    >
                                        <Share2 className="w-4 h-4" />
                                    </button>
                                </div>
                                <div className="p-6 flex-1 flex flex-col gap-5">
                                    {board.flights?.map((flight: any, fIdx: number) => (
                                        <div key={fIdx}>
                                            <FlightSegmentCard flight={flight} label="Saved Flight" />
                                        </div>
                                    ))}
                                    {(!board.flights || board.flights.length === 0) && (
                                        <div className="text-center py-10">
                                            <div className="text-4xl mb-3 text-[#C4942E] opacity-60">✦</div>
                                            <p className="text-[#5B6E66] text-sm italic">Empty list — save flights to start planning</p>
                                        </div>
                                    )}
                                </div>
                                <div className="p-6 pt-0">
                                    <button
                                        onClick={() => { setSelectedBoard(board); setIsInviteModalOpen(true); }}
                                        className="w-full py-3.5 bg-[#0B4232] hover:bg-[#083326] text-white font-bold text-xs uppercase tracking-wider rounded-2xl shadow-sm transition-all flex items-center justify-center gap-2"
                                    >
                                        <Users className="w-4 h-4" />
                                        Share With Companions
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                )}

                <GroupInviteModal
                    isOpen={isInviteModalOpen}
                    onClose={() => setIsInviteModalOpen(false)}
                    board={selectedBoard}
                    onUpdateBoard={handleUpdateBoard}
                />
            </div>
        </div>
    );
}
