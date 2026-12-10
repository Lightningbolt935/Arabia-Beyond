import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const QUESTIONS = [
    {
        id: 'budget',
        question: "What's your travel style?",
        options: [
            { label: 'Luxury & Comfort', value: 'luxury', icon: '✨' },
            { label: 'Balanced Default', value: 'standard', icon: '⚖️' },
            { label: 'Budget Explorer', value: 'budget', icon: '🎒' },
        ]
    },
    {
        id: 'climate',
        question: "What's your ideal setting?",
        options: [
            { label: 'Tropical Beach', value: 'beach', icon: '🏖️' },
            { label: 'Snowy Mountains', value: 'mountain', icon: '🏔️' },
            { label: 'Vibrant Cityscape', value: 'city', icon: '🏙️' },
        ]
    },
    {
        id: 'companion',
        question: "Who do you travel with most?",
        options: [
            { label: 'Solo', value: 'solo', icon: '🚶' },
            { label: 'Couple / Partner', value: 'couple', icon: '❤️' },
            { label: 'Family with Kids', value: 'family', icon: '👨‍👩‍👧‍👦' },
            { label: 'Friend Group', value: 'group', icon: '🥂' }
        ]
    },
    {
        id: 'focus',
        question: "What's the goal of your trips?",
        options: [
            { label: 'Relaxation & Spa', value: 'relaxation', icon: '🧘' },
            { label: 'Adrenaline & Adventure', value: 'adventure', icon: '🏄' },
            { label: 'History & Culture', value: 'culture', icon: '🏛️' },
            { label: 'Nightlife & Fun', value: 'party', icon: '🎉' }
        ]
    },
    {
        id: 'duration',
        question: "Typical trip duration?",
        options: [
            { label: 'Quick Weekend (2-3 days)', value: 'weekend', icon: '⏱️' },
            { label: 'Standard Week (7 days)', value: 'week', icon: '📅' },
            { label: 'Deep Dive (14+ days)', value: 'long', icon: '🌍' }
        ]
    }
];

export default function TravelQuizPage() {
    const navigate = useNavigate();
    const { user, updateProfile } = useAuth();
    
    const [currentStep, setCurrentStep] = useState(0);
    const [answers, setAnswers] = useState<Record<string, string>>({});
    const [isAnalyzing, setIsAnalyzing] = useState(false);

    const handleSelect = (value: string) => {
        const questionId = QUESTIONS[currentStep].id;
        setAnswers({ ...answers, [questionId]: value });

        if (currentStep < QUESTIONS.length - 1) {
            setTimeout(() => setCurrentStep(prev => prev + 1), 300);
        } else {
            finishQuiz({ ...answers, [questionId]: value });
        }
    };

    const finishQuiz = (finalAnswers: Record<string, string>) => {
        setIsAnalyzing(true);
        // Simulate AI "Building DNA" delay
        setTimeout(() => {
            updateProfile({ travel_DNA: finalAnswers });
            navigate('/', { state: { dnaUpdated: true } });
        }, 2000);
    };

    if (isAnalyzing) {
        return (
            <div className="min-h-screen bg-[#FAF7F0] flex flex-col items-center justify-center text-[#0F241D] p-6">
                <div className="relative w-28 h-28 mb-8">
                    <div className="absolute inset-0 border-4 border-[#E6DEC8] border-t-[#0B4232] rounded-full animate-spin"></div>
                    <div className="absolute inset-2 border-4 border-transparent border-t-[#C4942E] rounded-full animate-spin"></div>
                    <div className="absolute inset-0 flex items-center justify-center text-3xl">✈️</div>
                </div>
                <h2 className="font-display text-4xl font-bold mb-3 tracking-tight text-[#0F241D]">Saving Your Preferences...</h2>
                <p className="text-[#4F635B] max-w-md text-center text-sm">Tailoring flight and destination suggestions to match how you travel.</p>
            </div>
        );
    }

    const currentQ = QUESTIONS[currentStep];

    return (
        <div className="min-h-screen bg-[#FAF7F0] text-[#0F241D] flex flex-col pt-20 px-4 md:px-0 relative overflow-hidden">
            <div className="max-w-2xl mx-auto w-full flex-1 flex flex-col justify-center relative z-10 py-10">
                {/* Progress */}
                <div className="mb-12 flex items-center justify-center gap-3">
                    {QUESTIONS.map((_, idx) => (
                        <div
                            key={idx}
                            className={`h-1.5 rounded-full transition-all duration-500 ease-out ${idx === currentStep ? 'w-12 bg-[#0B4232]' : (idx < currentStep ? 'w-6 bg-[#C4942E]' : 'w-4 bg-[#E6DEC8]')}`}
                        />
                    ))}
                </div>

                {/* Question */}
                <div className="text-center mb-10 transition-all duration-500 animate-fade-in-up">
                    <span className="text-[11px] font-extrabold uppercase tracking-[0.2em] text-[#9C721B] block mb-3">
                        Question {currentStep + 1} of {QUESTIONS.length}
                    </span>
                    <h1 className="font-display text-4xl md:text-5xl font-bold text-[#0F241D] tracking-tight mb-4">{currentQ.question}</h1>
                    <p className="text-[#4F635B] text-base">Choose the option that best fits how you travel.</p>
                </div>

                {/* Options Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {currentQ.options.map((option, idx) => (
                        <button
                            key={idx}
                            onClick={() => handleSelect(option.value)}
                            className={`flex items-center p-6 bg-white border border-[#E6DEC8] hover:border-[#0B4232] shadow-sm rounded-2xl transition-all duration-300 transform hover:-translate-y-1 group ${answers[currentQ.id] === option.value ? 'ring-2 ring-[#0B4232] border-[#0B4232]' : ''}`}
                        >
                            <div className="w-14 h-14 rounded-2xl bg-[#FAF7F0] border border-[#E6DEC8] flex items-center justify-center text-3xl mr-5 group-hover:scale-110 transition-transform">
                                {option.icon}
                            </div>
                            <div className="text-left">
                                <h3 className="font-display text-xl font-bold text-[#0F241D] group-hover:text-[#0B4232] transition-colors">{option.label}</h3>
                            </div>
                        </button>
                    ))}
                </div>

                {currentStep > 0 && (
                    <button
                        onClick={() => setCurrentStep(prev => prev - 1)}
                        className="mt-12 text-[#0B4232] hover:underline font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 mx-auto transition-colors"
                    >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" /></svg>
                        Previous Question
                    </button>
                )}
            </div>
            
            <style>{`
                @keyframes fade-in-up {
                    0% { opacity: 0; transform: translateY(20px); }
                    100% { opacity: 1; transform: translateY(0); }
                }
                .animate-fade-in-up {
                    animation: fade-in-up 0.4s ease-out forwards;
                }
            `}</style>
        </div>
    );
}
