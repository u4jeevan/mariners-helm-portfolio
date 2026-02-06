import React, { useState, useRef, useEffect } from 'react';
import { autoMaskDate, formatDisplayDate, parseDisplayDate, getDaysInMonth, getFirstDayOfMonth } from '../utils';

interface DatePickerProps {
    value: string; // ISO format (YYYY-MM-DD) or masked format (DD/MM/YYYY)
    onChange: (value: string) => void;
    id?: string;
    name?: string;
    placeholder?: string;
    className?: string;
}

const CalendarIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
    </svg>
);

const DatePicker: React.FC<DatePickerProps> = ({ value, onChange, id, name, placeholder = 'dd/mm/yyyy', className }) => {
    const [isOpen, setIsOpen] = useState(false);
    const [view, setView] = useState<'days' | 'years'>('days');
    const [viewDate, setViewDate] = useState(new Date());
    const containerRef = useRef<HTMLDivElement>(null);

    // Normalize value for internal input (always DD/MM/YYYY)
    const displayValue = value.includes('-') ? formatDisplayDate(value) : value;

    useEffect(() => {
        // Update viewDate when a valid value is provided
        const iso = value.includes('-') ? value : parseDisplayDate(value);
        if (iso) {
            const date = new Date(iso + 'T00:00:00Z');
            if (!isNaN(date.getTime())) {
                setViewDate(new Date(date.getUTCFullYear(), date.getUTCMonth(), 1));
            }
        }
    }, [value]);

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
                setIsOpen(false);
                setView('days');
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const handleTextChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const masked = autoMaskDate(e.target.value);
        onChange(masked);
    };

    const selectDate = (day: number) => {
        const year = viewDate.getFullYear();
        const month = String(viewDate.getMonth() + 1).padStart(2, '0');
        const d = String(day).padStart(2, '0');
        onChange(`${d}/${month}/${year}`);
        setIsOpen(false);
    };

    const selectYear = (year: number) => {
        const newDate = new Date(viewDate);
        newDate.setFullYear(year);
        setViewDate(newDate);
        setView('days');
    };

    const changeMonth = (delta: number) => {
        const newDate = new Date(viewDate.getFullYear(), viewDate.getMonth() + delta, 1);
        setViewDate(newDate);
    };

    const changeYearBatch = (delta: number) => {
        const newDate = new Date(viewDate);
        newDate.setFullYear(viewDate.getFullYear() + delta);
        setViewDate(newDate);
    };

    const daysInMonth = getDaysInMonth(viewDate.getFullYear(), viewDate.getMonth());
    const firstDay = getFirstDayOfMonth(viewDate.getFullYear(), viewDate.getMonth());
    const monthName = viewDate.toLocaleString('default', { month: 'long' });
    const year = viewDate.getFullYear();

    const renderDays = () => {
        const days = [];
        for (let i = 0; i < firstDay; i++) {
            days.push(<div key={`empty-${i}`} className="h-8 w-8" />);
        }
        for (let i = 1; i <= daysInMonth; i++) {
            const isSelected = displayValue === `${String(i).padStart(2, '0')}/${String(viewDate.getMonth() + 1).padStart(2, '0')}/${year}`;
            days.push(
                <button
                    key={i}
                    type="button"
                    onClick={() => selectDate(i)}
                    className={`h-8 w-8 flex items-center justify-center rounded-full text-xs transition-colors ${isSelected ? 'bg-sky-500 text-white' : 'text-gray-300 hover:bg-sky-500/20 hover:text-sky-300'
                        }`}
                >
                    {i}
                </button>
            );
        }
        return (
            <>
                <div className="grid grid-cols-7 gap-1 mb-2">
                    {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map(d => (
                        <div key={d} className="h-8 w-8 flex items-center justify-center text-[10px] uppercase font-bold text-gray-500">{d}</div>
                    ))}
                </div>
                <div className="grid grid-cols-7 gap-1">
                    {days}
                </div>
            </>
        );
    };

    const renderYears = () => {
        const years = [];
        const startYear = year - 10;
        for (let i = 0; i < 21; i++) {
            const currentYear = startYear + i;
            const isSelected = year === currentYear;
            years.push(
                <button
                    key={currentYear}
                    type="button"
                    onClick={() => selectYear(currentYear)}
                    className={`p-2 text-sm rounded-lg transition-colors ${isSelected ? 'bg-sky-500 text-white' : 'text-gray-300 hover:bg-sky-500/20 hover:text-sky-300'
                        }`}
                >
                    {currentYear}
                </button>
            );
        }
        return (
            <div className="grid grid-cols-3 gap-2 overflow-y-auto max-h-48 scrollbar-thin scrollbar-thumb-sky-800 scrollbar-track-gray-900 pr-1">
                {years}
            </div>
        );
    };

    return (
        <div ref={containerRef} className="relative w-full">
            <div className="relative">
                <input
                    type="text"
                    id={id}
                    name={name}
                    value={displayValue}
                    onChange={handleTextChange}
                    placeholder={placeholder}
                    className={`${className} w-full pr-10`}
                    autoComplete="off"
                />
                <button
                    type="button"
                    onClick={() => {
                        setIsOpen(!isOpen);
                        if (!isOpen) setView('days');
                    }}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-sky-400 transition-colors"
                >
                    <CalendarIcon />
                </button>
            </div>

            {isOpen && (
                <div className="absolute left-0 mt-2 z-[100] bg-black/95 backdrop-blur-xl border border-sky-800/50 rounded-xl shadow-2xl p-4 w-64 glow-border scale-in">
                    <style>{`
                        @keyframes scaleIn { from { opacity: 0; transform: scale(0.95); } to { opacity: 1; transform: scale(1); } }
                        .scale-in { animation: scaleIn 0.2s ease-out forwards; }
                        .scrollbar-thin::-webkit-scrollbar { width: 4px; }
                        .scrollbar-thin::-webkit-scrollbar-track { background: transparent; }
                        .scrollbar-thin::-webkit-scrollbar-thumb { background: #0c4a6e; border-radius: 10px; }
                    `}</style>
                    <div className="flex justify-between items-center mb-4">
                        <button type="button" onClick={() => view === 'days' ? changeMonth(-1) : changeYearBatch(-20)} className="p-1 text-gray-400 hover:text-white transition-colors">
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" /></svg>
                        </button>
                        <div className="flex flex-col items-center">
                            {view === 'days' ? (
                                <div className="flex items-center gap-1">
                                    <span className="text-sm font-semibold text-white">{monthName}</span>
                                    <button
                                        type="button"
                                        onClick={() => setView('years')}
                                        className="text-sm font-bold text-sky-400 hover:text-sky-300 transition-colors px-1 rounded hover:bg-sky-500/10"
                                    >
                                        {year}
                                    </button>
                                </div>
                            ) : (
                                <span className="text-sm font-bold text-sky-400">Select Year</span>
                            )}
                        </div>
                        <button type="button" onClick={() => view === 'days' ? changeMonth(1) : changeYearBatch(20)} className="p-1 text-gray-400 hover:text-white transition-colors">
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" /></svg>
                        </button>
                    </div>

                    {view === 'days' ? renderDays() : renderYears()}

                    {view === 'years' && (
                        <button
                            type="button"
                            onClick={() => setView('days')}
                            className="w-full mt-4 text-[10px] uppercase tracking-wider font-bold text-gray-500 hover:text-sky-400 transition-colors"
                        >
                            Back to Calendar
                        </button>
                    )}
                </div>
            )}
        </div>
    );
};

export default DatePicker;
