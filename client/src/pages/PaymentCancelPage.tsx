import { useNavigate } from 'react-router-dom';
import { useEffect } from 'react';
import { XCircle, ArrowLeft, Home, ShieldCheck } from 'lucide-react';

export default function PaymentCancelPage() {
    const navigate = useNavigate();

    useEffect(() => {
        window.scrollTo(0, 0);
    }, []);

    return (
        <div className="min-h-screen bg-[#FAF7F0] text-[#0F241D] flex items-center justify-center p-6 font-sans relative overflow-hidden">
            <div className="bg-white border border-[#E6DEC8] p-10 md:p-12 rounded-3xl shadow-xl text-center max-w-md w-full relative z-10 overflow-hidden">
                <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-[#0B4232] via-[#C4942E] to-[#0B4232]" />

                <div className="w-20 h-20 bg-[#FAF7F0] border border-[#E6DEC8] text-[#9C721B] rounded-3xl flex items-center justify-center mx-auto mb-8 shadow-sm">
                    <XCircle className="w-10 h-10" strokeWidth={1.75} />
                </div>

                <h2 className="font-display text-3xl font-bold text-[#0F241D] mb-4 tracking-tight">Payment Cancelled</h2>

                <p className="text-[#4F635B] mb-10 leading-relaxed text-sm">
                    The transaction was cancelled. <span className="text-[#0B4232] font-bold">No funds were charged</span> and your booking details remain saved.
                </p>

                <div className="space-y-3">
                    <button
                        onClick={() => navigate(-1)}
                        className="w-full bg-[#0B4232] text-white px-8 py-4 rounded-2xl font-bold text-xs uppercase tracking-wider shadow-md hover:bg-[#083326] transition-all flex items-center justify-center gap-3 active:scale-[0.98]"
                    >
                        <ArrowLeft className="w-4 h-4" />
                        Try Payment Again
                    </button>

                    <button
                        onClick={() => navigate('/')}
                        className="w-full bg-[#FAF7F0] text-[#0B4232] px-8 py-4 rounded-2xl font-bold text-xs uppercase tracking-wider border border-[#E6DEC8] hover:border-[#C4942E] transition-all flex items-center justify-center gap-2"
                    >
                        <Home className="w-4 h-4" />
                        Back to Home
                    </button>
                </div>

                <div className="mt-10 pt-7 border-t border-[#EFE9DB] flex items-center justify-center gap-2 text-[#5B6E66]">
                    <ShieldCheck className="w-4 h-4 text-[#0B4232]" />
                    <span className="text-[11px] uppercase font-bold tracking-wider">Encrypted Payment Checkout</span>
                </div>
            </div>
        </div>
    );
}
