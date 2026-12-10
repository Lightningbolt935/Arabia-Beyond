interface DateCarouselProps {
    currentDateStr: string;
    onDateSelect: (dateStr: string) => void;
}

export default function DateCarousel({ currentDateStr, onDateSelect }: DateCarouselProps) {
    if (!currentDateStr) return null;

    const baseDate = new Date(currentDateStr);
    if (isNaN(baseDate.getTime())) return null;

    const dates = [];
    for (let i = -3; i <= 3; i++) {
        const d = new Date(baseDate);
        d.setDate(d.getDate() + i);
        const yyyy = d.getFullYear();
        const mm = String(d.getMonth() + 1).padStart(2, '0');
        const dd = String(d.getDate()).padStart(2, '0');
        const formatted = `${yyyy}-${mm}-${dd}`;

        const displayDay = d.toLocaleDateString('en-US', { weekday: 'short' });
        const displayDate = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

        dates.push({
            date: d,
            formatted,
            displayDay,
            displayDate,
            isCurrent: i === 0,
            isPast: d < new Date(new Date().setHours(0, 0, 0, 0))
        });
    }

    return (
        <div className="w-full bg-white border border-[#E6DEC8] rounded-2xl overflow-hidden mb-6 hidden md:block shadow-sm">
            <div className="flex items-center overflow-x-auto snap-x snap-mandatory no-scrollbar py-2.5 px-2.5 gap-2">
                {dates.map((d) => (
                    <button
                        key={d.formatted}
                        disabled={d.isPast}
                        onClick={() => onDateSelect(d.formatted)}
                        className={`
                            shrink-0 snap-start flex flex-col items-center justify-center p-3 w-32 rounded-xl transition-all border
                            ${d.isCurrent
                                ? 'bg-[#0B4232] border-[#0B4232] text-white shadow-md'
                                : 'bg-[#FAF7F0] border-[#E6DEC8] hover:border-[#C4942E] hover:bg-white text-[#0F241D]'
                            }
                            ${d.isPast ? 'opacity-30 cursor-not-allowed hidden' : 'cursor-pointer'}
                        `}
                    >
                        <div className={`text-xs font-bold mb-1 ${d.isCurrent ? 'text-white' : 'text-[#4F635B]'}`}>
                            {d.displayDay}, {d.displayDate}
                        </div>
                        <div className={`text-[10px] font-extrabold uppercase tracking-wider ${d.isCurrent ? 'text-[#E8C56E]' : 'text-[#0B4232]'}`}>
                            {d.isCurrent ? 'Selected' : 'View Fares'}
                        </div>
                    </button>
                ))}
            </div>
        </div>
    );
}
