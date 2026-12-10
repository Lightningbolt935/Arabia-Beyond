import React, { useState } from 'react';
import { X, Copy, Check, Globe, Lock, Share2, Users } from 'lucide-react';

interface GroupInviteModalProps {
    isOpen: boolean;
    onClose: () => void;
    board: any;
    onUpdateBoard: (updatedBoard: any) => void;
}

export default function GroupInviteModal({ isOpen, onClose, board, onUpdateBoard }: GroupInviteModalProps) {
    const [copied, setCopied] = useState(false);
    const [isPublic, setIsPublic] = useState(board?.shared || false);

    if (!isOpen) return null;

    const shareUrl = `${window.location.origin}/collections/shared/${board?.shareId || 'b-' + Math.random().toString(36).substr(2, 9)}`;

    const handleCopy = () => {
        navigator.clipboard.writeText(shareUrl);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    const handleTogglePublic = () => {
        const newState = !isPublic;
        setIsPublic(newState);
        onUpdateBoard({
            ...board,
            shared: newState,
            shareId: board?.shareId || 'b-' + Math.random().toString(36).substr(2, 9)
        });
    };

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} />
            <div className="relative bg-white w-full max-w-md rounded-3xl shadow-2xl overflow-hidden border border-[#E6DEC8] text-[#0F241D]" style={{ animation: 'modalIn 0.3s ease-out' }}>
                <style>{`@keyframes modalIn { from { opacity: 0; transform: scale(0.95) translateY(10px); } to { opacity: 1; transform: scale(1) translateY(0); } }`}</style>

                <div className="p-6 border-b border-[#EFE9DB] flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-[#FAF2DE] border border-[#E6D19C] rounded-2xl flex items-center justify-center">
                            <Share2 className="w-5 h-5 text-[#9C721B]" />
                        </div>
                        <div>
                            <h2 className="font-display text-xl font-bold text-[#0F241D]">Share Trip With Companions</h2>
                            <p className="text-xs text-[#5B6E66]">Collaborating on &ldquo;{board?.name}&rdquo;</p>
                        </div>
                    </div>
                    <button onClick={onClose} className="w-8 h-8 rounded-full bg-[#FAF7F0] border border-[#E6DEC8] flex items-center justify-center hover:bg-[#0B4232] hover:text-white text-[#5B6E66] transition-colors">
                        <X className="w-4 h-4" />
                    </button>
                </div>

                <div className="p-6 space-y-6">
                    <div className={`p-4 rounded-2xl border transition-all ${isPublic ? 'border-emerald-300 bg-emerald-50' : 'border-[#E6DEC8] bg-[#FAF7F0]'}`}>
                        <div className="flex items-center justify-between mb-3">
                            <div className="flex items-center gap-3">
                                {isPublic ? <Globe className="w-5 h-5 text-emerald-700" /> : <Lock className="w-5 h-5 text-[#9C721B]" />}
                                <span className={`text-sm font-bold ${isPublic ? 'text-emerald-800' : 'text-[#0F241D]'}`}>
                                    {isPublic ? 'Public Link Enabled' : 'Private Trip List'}
                                </span>
                            </div>
                            <button
                                onClick={handleTogglePublic}
                                className={`w-12 h-6 rounded-full transition-all relative ${isPublic ? 'bg-[#0B4232]' : 'bg-[#D8CEB7]'}`}
                            >
                                <div className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow-sm transition-transform ${isPublic ? 'translate-x-6' : ''}`} />
                            </button>
                        </div>
                        <p className="text-xs text-[#4F635B] leading-relaxed">
                            {isPublic
                                ? 'Anyone with this invite link can view, vote, and add notes to your trip list.'
                                : 'Only you can view this saved trip list. Turn on public link to share it.'}
                        </p>
                    </div>

                    {isPublic && (
                        <div className="space-y-2">
                            <label className="text-[10px] font-bold text-[#0B4232] uppercase tracking-widest ml-1">Share Link</label>
                            <div className="flex gap-2">
                                <div className="flex-1 bg-[#FAF7F0] border border-[#E6DEC8] rounded-xl px-4 py-3 text-xs text-[#0F241D] truncate font-mono">
                                    {shareUrl}
                                </div>
                                <button
                                    onClick={handleCopy}
                                    className="bg-[#0B4232] hover:bg-[#083326] text-white font-bold text-xs uppercase tracking-wider px-4 py-3 rounded-xl shadow-sm transition-all flex items-center gap-2 shrink-0"
                                >
                                    {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                                    {copied ? 'Copied' : 'Copy'}
                                </button>
                            </div>
                        </div>
                    )}

                    <div className="pt-2 grid grid-cols-2 gap-3">
                        <div className="p-3 bg-[#FAF7F0] rounded-2xl border border-[#E6DEC8] flex flex-col items-center text-center">
                            <Users className="w-5 h-5 text-[#0B4232] mb-2" />
                            <span className="text-[10px] font-bold text-[#0F241D] uppercase tracking-wider">Voting</span>
                            <span className="text-[10px] text-[#5B6E66] mt-1 leading-tight">Companions vote on options</span>
                        </div>
                        <div className="p-3 bg-[#FAF7F0] rounded-2xl border border-[#E6DEC8] flex flex-col items-center text-center">
                            <Users className="w-5 h-5 text-[#C4942E] mb-2" />
                            <span className="text-[10px] font-bold text-[#0F241D] uppercase tracking-wider">Notes</span>
                            <span className="text-[10px] text-[#5B6E66] mt-1 leading-tight">Shared itinerary comments</span>
                        </div>
                    </div>
                </div>

                <div className="p-5 bg-[#FAF7F0] border-t border-[#EFE9DB] flex items-center justify-center">
                    <button onClick={onClose} className="text-xs font-bold text-[#0B4232] hover:underline uppercase tracking-widest">
                        Done
                    </button>
                </div>
            </div>
        </div>
    );
}
