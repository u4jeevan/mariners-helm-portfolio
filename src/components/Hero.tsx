import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { useProfile } from '../contexts/ProfileContext';
import { useAuth } from '../contexts/AuthContext';
import { useEditMode } from '../contexts/EditModeContext';
import type { ContactInfo, VesselExperience } from '../types';
import ProfileEditModal from './ProfileEditModal';
import { convertGoogleDriveLink, formatDisplayDate, parseDisplayDate, autoMaskDate } from '../utils';
import DatePicker from './DatePicker';
import { firestore } from '../services/firebase';
import { BROKEN_IMAGE_PLACEHOLDER } from '../constants';


// --- LOCAL DATE HELPER FUNCTIONS (REVISED) ---

/**
 * Returns a new Date object representing the start of the current day in the user's local timezone.
 */
const getTodayLocal = (): Date => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return today;
};

/**
 * Parses a date string (e.g., "YYYY-MM-DD") into a Date object at local midnight.
 * This is more reliable than new Date('YYYY-MM-DD') which has inconsistent timezone handling.
 * @param dateString The date string to parse.
 * @returns A Date object in the local timezone.
 */
const parseDateStringLocal = (dateString?: string): Date => {
    if (!dateString) return new Date(NaN);
    // Split the date string to avoid timezone parsing issues with new Date('YYYY-MM-DD')
    const parts = dateString.split('-').map(p => parseInt(p, 10));
    // new Date(year, monthIndex, day)
    if (parts.length === 3 && !isNaN(parts[0]) && !isNaN(parts[1]) && !isNaN(parts[2])) {
        return new Date(parts[0], parts[1] - 1, parts[2]);
    }
    return new Date(NaN);
};

/**
 * Calculates the inclusive number of days between two dates.
 * It uses UTC conversion internally to avoid timezone and DST issues during calculation.
 * @param start The start date (local).
 * @param end The end date (local).
 * @returns The number of full days between the dates, inclusive.
 */
const calculateDaysBetween = (start: Date, end: Date): number => {
    if (isNaN(start.getTime()) || isNaN(end.getTime()) || start > end) return 0;

    // Create UTC timestamps for midnight on each day to get a clean day count.
    const startUTC = Date.UTC(start.getFullYear(), start.getMonth(), start.getDate());
    const endUTC = Date.UTC(end.getFullYear(), end.getMonth(), end.getDate());

    const diffInMillis = endUTC - startUTC;

    // Convert milliseconds to days and add 1 for inclusivity.
    return Math.round(diffInMillis / (1000 * 60 * 60 * 24)) + 1;
};


/**
 * Formats a Date object into a "YYYY-MM-DD" string using local time components.
 * @param date The date to format.
 * @returns The date string in "YYYY-MM-DD" format.
 */
const formatDateLocal = (date: Date): string => {
    const year = date.getFullYear();
    const month = (date.getMonth() + 1).toString().padStart(2, '0');
    const day = date.getDate().toString().padStart(2, '0');
    return `${year}-${month}-${day}`;
};


// --- NRI MODAL COMPONENT ---
const NriCalculatorModal: React.FC<{ isOpen: boolean; onClose: () => void; onPublish: (result: any) => void; }> = ({ isOpen, onClose, onPublish }) => {
    const { user } = useAuth();
    const { targetUid } = useProfile();
    const [step, setStep] = useState<string>('loading');
    const [initialContracts, setInitialContracts] = useState<{ completed: VesselExperience[], ongoing: VesselExperience | null }>({ completed: [], ongoing: null });
    const [fyCompletedContracts, setFyCompletedContracts] = useState<VesselExperience[]>([]);
    const [ongoingContract, setOngoingContract] = useState<VesselExperience | null>(null);
    const [contractDates, setContractDates] = useState<Record<string, { flyOutDate?: string, flyInDate?: string }>>({});
    const [daysFromCompleted, setDaysFromCompleted] = useState(0);
    const [currentFlyOutDate, setCurrentFlyOutDate] = useState('');
    const [result, setResult] = useState<any>(null);
    const [financialYear, setFinancialYear] = useState<{ start: Date, end: Date, display: string } | null>(null);
    const [userChoice, setUserChoice] = useState<'onboard' | 'vacation' | null>(null);

    const SpinnerIcon = () => <svg className="animate-spin h-8 w-8 text-sky-400 mx-auto" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>;
    const CheckCircleIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-12 w-12 text-green-400 mx-auto mb-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>;
    const InfoIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-12 w-12 text-sky-400 mx-auto mb-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>;
    const CloseIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>;

    const resetState = useCallback(() => {
        setStep('loading');
        setInitialContracts({ completed: [], ongoing: null });
        setFyCompletedContracts([]);
        setOngoingContract(null);
        setContractDates({});
        setCurrentFlyOutDate('');
        setDaysFromCompleted(0);
        setResult(null);
        setFinancialYear(null);
        setUserChoice(null);
        onClose();
    }, [onClose]);

    const calculateDaysOutsideIndia = (dates: Record<string, any>, contracts: VesselExperience[], fy: { start: Date, end: Date }): number => {
        let totalDaysOutside = 0;
        contracts.forEach(v => {
            const contractInfo = dates[v.id];
            if (contractInfo && contractInfo.flyOutDate && contractInfo.flyInDate) {
                let periodStart = parseDateStringLocal(parseDisplayDate(contractInfo.flyOutDate));
                let periodEnd = parseDateStringLocal(parseDisplayDate(contractInfo.flyInDate));
                if (periodStart < fy.start) periodStart = fy.start;
                if (periodEnd > fy.end) periodEnd = fy.end;
                if (periodEnd >= periodStart) {
                    totalDaysOutside += calculateDaysBetween(periodStart, periodEnd);
                }
            }
        });
        return totalDaysOutside;
    };

    const calculateAndDecideNextStep = useCallback((dates: Record<string, any>, completedContracts: VesselExperience[], ongoing: VesselExperience | null, fy: { start: Date, end: Date, display: string }) => {
        const completedDays = calculateDaysOutsideIndia(dates, completedContracts, fy);
        setDaysFromCompleted(completedDays);

        const baseResult = {
            fyStart: formatDateLocal(fy.start),
            fyEnd: formatDateLocal(fy.end),
            fyDisplay: fy.display,
            daysFromPastContracts: completedDays,
        };

        if (completedDays >= 183) {
            setResult({
                ...baseResult,
                calculationType: 'success_past',
                title: "NRI Status Achieved!",
                message: `Congratulations! You have completed ${completedDays} days abroad in FY ${fy.display} from your ${completedContracts.length} past contract(s).`,
                daysCompleted: completedDays,
                daysFromPast: completedDays,
                daysFromCurrent: 0,
                type: 'success'
            });
            setStep('result');
            return;
        }

        if (ongoing) {
            if (ongoing.flyOutDate) {
                const todayLocal = getTodayLocal();
                let currentContractStart = parseDateStringLocal(ongoing.flyOutDate);
                if (currentContractStart < fy.start) currentContractStart = fy.start;

                const daysInCurrentContract = calculateDaysBetween(currentContractStart, todayLocal > fy.end ? fy.end : todayLocal);
                const totalDaysSoFar = completedDays + daysInCurrentContract;

                const onboardResult = {
                    ...baseResult,
                    calculationType: 'onboard',
                    currentContractFlyOutDate: ongoing.flyOutDate,
                };

                if (totalDaysSoFar >= 183) {
                    setResult({ ...onboardResult, title: "NRI Status Achieved!", message: `You have already completed ${totalDaysSoFar} days outside India this year.`, daysCompleted: totalDaysSoFar, daysFromPast: completedDays, daysFromCurrent: daysInCurrentContract, type: 'success' });
                } else {
                    const daysNeeded = 183 - totalDaysSoFar;
                    const completionDate = new Date(todayLocal.getTime());
                    completionDate.setDate(completionDate.getDate() + daysNeeded - 1);

                    setResult({ ...onboardResult, title: "Path to NRI Status", message: `You need ${Math.ceil(daysNeeded)} more days. You will achieve NRI status for FY ${fy.display} on ${completionDate.toLocaleDateString('en-GB')}.`, daysCompleted: totalDaysSoFar, daysFromPast: completedDays, daysFromCurrent: daysInCurrentContract, type: 'info' });
                }
                setStep('result');
            } else {
                setStep('onboardDatePrompt');
            }
        } else {
            setStep('choicePrompt');
        }
    }, []);

    useEffect(() => {
        if (!isOpen) return;

        const getCurrentFinancialYear = () => {
            const today = new Date();
            const currentMonth = today.getMonth(); // 0-11
            const currentYear = today.getFullYear();

            const startYear = currentMonth >= 3 ? currentYear : currentYear - 1;

            return {
                start: new Date(startYear, 3, 1),
                end: new Date(startYear + 1, 2, 31),
                display: `${startYear}-${(startYear + 1).toString().slice(2)}`
            };
        };
        const fy = getCurrentFinancialYear();
        setFinancialYear(fy);

        const fetchData = async () => {
            if (!targetUid) {
                setStep('choicePrompt');
                return;
            }

            try {
                const vesselsCollection = await firestore.collection(`users/${targetUid}/vessels`).get();
                const allVessels = vesselsCollection.docs.map(doc => ({ id: doc.id, ...doc.data() } as VesselExperience));

                const todayLocal = getTodayLocal();

                const relevantContracts = allVessels.filter(v => {
                    const start = v.serviceStart ? parseDateStringLocal(v.serviceStart) : new Date('1970-01-01');
                    const end = v.serviceEnd ? parseDateStringLocal(v.serviceEnd) : new Date('2999-12-31');
                    return start <= fy.end && end >= fy.start;
                });

                const completedInFy = relevantContracts.filter(v => v.serviceEnd && parseDateStringLocal(v.serviceEnd) < todayLocal);
                const ongoingInFy = relevantContracts.find(v => !v.serviceEnd || parseDateStringLocal(v.serviceEnd) >= todayLocal);

                setInitialContracts({ completed: completedInFy, ongoing: ongoingInFy || null });
                setFyCompletedContracts(completedInFy);
                setOngoingContract(ongoingInFy || null);

                const initialDates: Record<string, any> = {};
                completedInFy.forEach(v => {
                    initialDates[v.id] = { flyOutDate: v.flyOutDate, flyInDate: v.flyInDate };
                });
                setContractDates(initialDates);

                setStep('summary');

            } catch (error) {
                console.error("Error fetching vessel data:", error);
                setStep('choicePrompt');
            }
        };

        fetchData();
    }, [isOpen, user]);

    const handleSummaryContinue = () => {
        const needsDateCollection = fyCompletedContracts.some(v => !contractDates[v.id]?.flyOutDate || !contractDates[v.id]?.flyInDate);
        if (needsDateCollection) {
            setStep('collectDates');
        } else {
            if (financialYear) {
                calculateAndDecideNextStep(contractDates, fyCompletedContracts, ongoingContract, financialYear);
            }
        }
    };

    const handleDatesCollected = () => {
        for (const contract of fyCompletedContracts) {
            if (!contractDates[contract.id]?.flyOutDate || !contractDates[contract.id]?.flyInDate) {
                alert(`Please fill in all dates for ${contract.name}.`);
                return;
            }
        }
        if (financialYear) {
            calculateAndDecideNextStep(contractDates, fyCompletedContracts, ongoingContract, financialYear);
        }
    };

    const handleChoiceSelected = (choice: 'onboard' | 'vacation') => {
        setUserChoice(choice);
        if (choice === 'onboard') {
            setStep('onboardDatePrompt');
        } else if (financialYear) {
            const baseResult = {
                fyStart: formatDateLocal(financialYear.start),
                fyEnd: formatDateLocal(financialYear.end),
                fyDisplay: financialYear.display,
                daysFromPastContracts: daysFromCompleted,
            };

            const daysNeeded = 183 - daysFromCompleted;
            if (daysNeeded <= 0) {
                setResult({ ...baseResult, calculationType: 'error', title: "Error", message: `Calculation error, days already completed.`, daysCompleted: daysFromCompleted, daysFromPast: daysFromCompleted, daysFromCurrent: 0, type: 'info' });
            } else {
                const latestFlyOutDate = new Date(financialYear.end.getTime());
                latestFlyOutDate.setDate(financialYear.end.getDate() - (daysNeeded - 1));

                setResult({
                    ...baseResult,
                    calculationType: 'vacation',
                    title: "Action Required for NRI Status",
                    message: `You need ${daysNeeded} more days abroad. To achieve NRI status for FY ${financialYear.display}, you must fly out on or before ${latestFlyOutDate.toLocaleDateString('en-GB')}.`,
                    daysCompleted: daysFromCompleted,
                    daysFromPast: daysFromCompleted,
                    daysFromCurrent: 0,
                    type: 'info'
                });
            }
            setStep('result');
        }
    };

    const handleOnboardDateSubmit = () => {
        if (!currentFlyOutDate || !financialYear) return;

        const todayLocal = getTodayLocal();
        let currentContractStart = parseDateStringLocal(parseDisplayDate(currentFlyOutDate));
        if (currentContractStart < financialYear.start) currentContractStart = financialYear.start;

        const daysInCurrentContract = calculateDaysBetween(currentContractStart, todayLocal > financialYear.end ? financialYear.end : todayLocal);
        const totalDaysSoFar = daysFromCompleted + daysInCurrentContract;

        const onboardResult = {
            calculationType: 'onboard',
            fyStart: formatDateLocal(financialYear.start),
            fyEnd: formatDateLocal(financialYear.end),
            fyDisplay: financialYear.display,
            daysFromPastContracts: daysFromCompleted,
            currentContractFlyOutDate: currentFlyOutDate,
        };

        if (totalDaysSoFar >= 183) {
            setResult({ ...onboardResult, title: "NRI Status Achieved!", message: `You have already completed ${totalDaysSoFar} days outside India this year.`, daysCompleted: totalDaysSoFar, daysFromPast: daysFromCompleted, daysFromCurrent: daysInCurrentContract, type: 'success' });
        } else {
            const daysNeeded = 183 - totalDaysSoFar;
            const completionDate = new Date(todayLocal.getTime());
            completionDate.setDate(completionDate.getDate() + daysNeeded - 1);

            setResult({
                ...onboardResult,
                title: "Path to NRI Status",
                message: `You need ${Math.ceil(daysNeeded)} more days. You will achieve NRI status for FY ${financialYear.display} on ${completionDate.toLocaleDateString('en-GB')}.`,
                daysCompleted: totalDaysSoFar,
                daysFromPast: daysFromCompleted,
                daysFromCurrent: daysInCurrentContract,
                type: 'info'
            });
        }
        setStep('result');
    };

    const renderContent = () => {
        switch (step) {
            case 'loading': return <div className="text-center p-8"><SpinnerIcon /> <p className="mt-2 text-gray-400">Analyzing your contracts...</p></div>;
            case 'summary': return (
                <div className="p-6">
                    <h3 className="text-lg font-bold text-white mb-2">Contracts Found</h3>
                    <p className="text-sm text-gray-400 mb-4">We found the following contracts in FY {financialYear?.display} to calculate your status.</p>
                    <div className="space-y-3 max-h-64 overflow-y-auto pr-2 bg-gray-800/30 p-3 rounded-lg">
                        {initialContracts.completed.length > 0 && (
                            <div>
                                <h4 className="font-semibold text-sky-400 text-sm">Completed Contracts</h4>
                                <ul className="list-disc list-inside text-gray-300 text-sm pl-2">
                                    {initialContracts.completed.map(c => <li key={c.id}>{c.name}</li>)}
                                </ul>
                            </div>
                        )}
                        {initialContracts.ongoing && (
                            <div>
                                <h4 className="font-semibold text-sky-400 text-sm mt-2">Ongoing Contract</h4>
                                <ul className="list-disc list-inside text-gray-300 text-sm pl-2">
                                    <li>{initialContracts.ongoing.name}</li>
                                </ul>
                            </div>
                        )}
                        {initialContracts.completed.length === 0 && !initialContracts.ongoing && (
                            <p className="text-gray-500 text-sm text-center py-4">No contracts found in this financial year.</p>
                        )}
                    </div>
                    <button onClick={handleSummaryContinue} className="w-full mt-6 bg-sky-500 text-white font-semibold px-6 py-2.5 rounded-lg hover:bg-sky-600 transition-colors">Continue</button>
                </div>
            );
            case 'collectDates': return (
                <div className="p-6">
                    <h3 className="text-lg font-bold text-white mb-2">Confirm Dates for Past Contracts</h3>
                    <p className="text-sm text-gray-400 mb-4">Provide fly-out & fly-in dates for your {fyCompletedContracts.length} completed contract(s) in FY {financialYear?.display}.</p>
                    <div className="space-y-4 max-h-64 overflow-y-auto pr-2">
                        {fyCompletedContracts.map(v => (
                            <div key={v.id} className="bg-gray-800/50 p-3 rounded-lg">
                                <p className="font-semibold text-white">{v.name} ({parseDateStringLocal(v.serviceStart).getFullYear()})</p>
                                <div className="grid grid-cols-2 gap-2 mt-2">
                                    <div>
                                        <label className="text-xs text-gray-400">Fly out date</label>
                                        <DatePicker
                                            value={contractDates[v.id]?.flyOutDate || ''}
                                            onChange={val => setContractDates(p => ({ ...p, [v.id]: { ...p[v.id], flyOutDate: val } }))}
                                            placeholder="dd/mm/yyyy"
                                            className="w-full bg-gray-900/70 border border-sky-800/50 text-white px-2 py-1.5 rounded-md text-sm"
                                        />
                                    </div>
                                    <div>
                                        <label className="text-xs text-gray-400">Fly in date</label>
                                        <DatePicker
                                            value={contractDates[v.id]?.flyInDate || ''}
                                            onChange={val => setContractDates(p => ({ ...p, [v.id]: { ...p[v.id], flyInDate: val } }))}
                                            placeholder="dd/mm/yyyy"
                                            className="w-full bg-gray-900/70 border border-sky-800/50 text-white px-2 py-1.5 rounded-md text-sm"
                                        />
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                    <button onClick={handleDatesCollected} className="w-full mt-6 bg-sky-500 text-white font-semibold px-6 py-2.5 rounded-lg hover:bg-sky-600 transition-colors">Continue</button>
                </div>
            );
            case 'choicePrompt': return (
                <div className="p-6 text-center">
                    <h3 className="text-lg font-bold text-white mb-2">What would you like to calculate?</h3>
                    <p className="text-sm text-gray-400 mb-6">
                        {daysFromCompleted > 0
                            ? `You have ${daysFromCompleted} days from ${fyCompletedContracts.length} completed contract(s). Select an option to continue.`
                            : 'To calculate your NRI status, please select your current situation.'}
                    </p>
                    <div className="flex flex-col sm:flex-row gap-4">
                        <button onClick={() => handleChoiceSelected('vacation')} className="w-full bg-gray-700 hover:bg-gray-600 text-white font-semibold py-3 rounded-lg transition-colors">Find Last Day to Leave (Vacation)</button>
                        <button onClick={() => handleChoiceSelected('onboard')} className="w-full bg-gray-700 hover:bg-gray-600 text-white font-semibold py-3 rounded-lg transition-colors">Calculate Days Remaining (Onboard)</button>
                    </div>
                </div>
            );
            case 'onboardDatePrompt': return (
                <div className="p-6">
                    <h3 className="text-lg font-bold text-white mb-2">Current Contract</h3>
                    <p className="text-sm text-gray-400 mb-4">
                        {ongoingContract ? `When did you fly out for your contract on ${ongoingContract.name}?` : 'When did you fly out for your current ongoing contract?'}
                    </p>
                    <DatePicker
                        value={currentFlyOutDate || ''}
                        onChange={val => setCurrentFlyOutDate(val)}
                        placeholder="dd/mm/yyyy"
                        className="w-full bg-gray-900/70 border border-sky-800/50 text-white px-3 py-2 rounded-md text-sm mb-4"
                    />
                    <button onClick={handleOnboardDateSubmit} disabled={!currentFlyOutDate} className="w-full bg-sky-500 text-white font-semibold px-6 py-2.5 rounded-lg hover:bg-sky-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed">Confirm & Calculate</button>
                </div>
            );
            case 'result':
                const progress = Math.min(100, (Math.floor(result.daysCompleted) / 183) * 100);
                return (
                    <div className="p-6 text-center">
                        {result.type === 'success' ? <CheckCircleIcon /> : <InfoIcon />}
                        <h3 className="text-xl font-bold text-white mb-2">{result.title}</h3>
                        <p className="text-gray-300 mb-6">{result.message}</p>
                        <div className="bg-gray-800/50 rounded-lg p-3 text-left space-y-2 mb-6">
                            <div className="flex justify-between text-sm">
                                <span className="text-gray-400">From Completed Contracts:</span>
                                <span className="font-semibold text-white">{Math.floor(result.daysFromPast)} days</span>
                            </div>
                            <div className="flex justify-between text-sm">
                                <span className="text-gray-400">From Current Period:</span>
                                <span className="font-semibold text-white">{Math.floor(result.daysFromCurrent)} days</span>
                            </div>
                            <div className="pt-2 border-t border-sky-800/50 flex justify-between text-base">
                                <span className="text-sky-300 font-bold">Total Accumulated:</span>
                                <span className="font-bold text-sky-300">{Math.floor(result.daysCompleted)} days</span>
                            </div>
                        </div>
                        <div className="bg-gray-700 rounded-full h-4 w-full mb-2">
                            <div style={{ width: `${progress}%` }} className="bg-sky-500 h-4 rounded-full transition-all duration-500"></div>
                        </div>
                        <p className="text-sm font-semibold text-white">{Math.floor(result.daysCompleted)} / 183 days completed</p>
                        <div className="flex flex-col sm:flex-row gap-4 mt-6">
                            <button onClick={resetState} className="w-full bg-gray-700 hover:bg-gray-600 text-white font-semibold px-6 py-2.5 rounded-lg transition-colors">
                                Close
                            </button>
                            <button
                                onClick={() => {
                                    onPublish(result);
                                    resetState(); // This calls onClose()
                                }}
                                className="w-full bg-sky-500 hover:bg-sky-600 text-white font-semibold px-6 py-2.5 rounded-lg transition-colors"
                            >
                                Publish to Homepage
                            </button>
                        </div>
                    </div>
                );
            default: return null;
        }
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4" onClick={resetState}>
            <div className="bg-black/80 backdrop-blur-md rounded-2xl p-2 border border-sky-800/50 glow-border w-full max-w-lg" onClick={e => e.stopPropagation()}>
                <div className="flex justify-end">
                    <button onClick={resetState} className="p-2 rounded-full text-gray-400 hover:bg-gray-700"><CloseIcon /></button>
                </div>
                {renderContent()}
            </div>
        </div>
    );
};


// --- SVG Icons for Dialog ---
const PhoneIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-sky-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" /></svg>;
const MailIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-sky-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" /></svg>;
const MapPinIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-sky-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" /><path strokeLinecap="round" strokeLinejoin="round" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" /></svg>;
const EditIconSmall = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.5L16.732 3.732z" /></svg>;
const EditIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>;
const CalculatorIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M4 5a1 1 0 011-1h14a1 1 0 011 1v2a1 1 0 01-1 1H5a1 1 0 01-1-1V5zM4 13a1 1 0 011-1h6a1 1 0 011 1v6a1 1 0 01-1 1H5a1 1 0 01-1-1v-6zM16 13a1 1 0 011-1h2a1 1 0 011 1v6a1 1 0 01-1 1h-2a1 1 0 01-1-1v-6z" /></svg>;
const StatsIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-sky-300" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M16 8v8m-4-5v5m-4-2v2m-2 4h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>;
const ChevronLeftIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" /></svg>;
const ChevronRightIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" /></svg>;


// --- NRI Status Display Component ---
const NriStatusDisplay = ({ result, onCollapse, onEdit }: { result: any; onCollapse: () => void; onEdit: () => void; }) => {
    const [now, setNow] = useState(() => new Date());

    useEffect(() => {
        // Update the current time every 5 minutes to force re-calculation.
        const timerId = setInterval(() => setNow(new Date()), 5 * 60 * 1000);
        return () => clearInterval(timerId);
    }, []);

    const liveStatus = useMemo(() => {
        if (!result || !result.calculationType) {
            return { message: result?.message || 'Click to calculate.', daysCompleted: result?.daysCompleted || 0 };
        }

        const todayLocal = getTodayLocal();
        const fyEnd = parseDateStringLocal(result.fyEnd);
        const effectiveToday = todayLocal > fyEnd ? fyEnd : todayLocal;

        let totalDaysSoFar = result.daysFromPastContracts || 0;
        let message = result.message || '';

        if (result.calculationType === 'onboard') {
            if (!result.currentContractFlyOutDate) {
                console.log("NRI Status: Onboard calculation, but currentContractFlyOutDate is missing. Prompting recalculation.");
                return { message: "Status data incomplete. Please recalculate.", daysCompleted: result.daysFromPastContracts || 0 };
            }

            let currentContractStart = parseDateStringLocal(result.currentContractFlyOutDate);
            const fyStart = parseDateStringLocal(result.fyStart);
            if (currentContractStart < fyStart) {
                currentContractStart = fyStart;
            }

            if (effectiveToday >= currentContractStart) {
                const daysInCurrentContract = calculateDaysBetween(currentContractStart, effectiveToday);
                totalDaysSoFar += daysInCurrentContract;
            }

            totalDaysSoFar = Math.floor(totalDaysSoFar);

            if (totalDaysSoFar >= 183) {
                message = `NRI Status Achieved! You have completed ${totalDaysSoFar} days outside India this year.`;
            } else {
                const daysNeeded = 183 - totalDaysSoFar;
                const completionDate = new Date(todayLocal.getTime());
                completionDate.setDate(completionDate.getDate() + daysNeeded - 1);

                message = `You need ${Math.ceil(daysNeeded)} more days. You will achieve NRI status for FY ${result.fyDisplay} on ${completionDate.toLocaleDateString('en-GB')}.`;
            }
        } else if (result.calculationType === 'vacation') {
            const daysNeeded = 183 - (result.daysFromPastContracts || 0);
            if (daysNeeded > 0) {
                const latestFlyOutDate = new Date(fyEnd.getTime());
                latestFlyOutDate.setDate(fyEnd.getDate() - (daysNeeded - 1));
                message = `You need ${daysNeeded} more days abroad. To achieve NRI status for FY ${result.fyDisplay}, you must fly out on or before ${latestFlyOutDate.toLocaleDateString('en-GB')}.`;
            } else {
                message = `You have already completed ${result.daysFromPastContracts || 0} days. NRI status achieved.`;
            }
            totalDaysSoFar = result.daysFromPastContracts || 0;
        } else {
            totalDaysSoFar = result.daysCompleted || 0;
        }

        console.log("NRI Status: Live status calculated:", { message, daysCompleted: totalDaysSoFar });
        return { message, daysCompleted: totalDaysSoFar };

    }, [result, now]);

    const PlaneIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-sky-300" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" /></svg>;
    const CalendarCheckIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-sky-300" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" /><path strokeLinecap="round" strokeLinejoin="round" d="M9 16l2 2 4-4" /></svg>;
    const CloseIconSmall = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>;

    const isVacationScenario = result.calculationType === 'vacation';
    const Icon = isVacationScenario ? PlaneIcon : CalendarCheckIcon;
    const progress = Math.min(100, (Math.floor(liveStatus.daysCompleted) / 183) * 100);

    return (
        <div className="relative bg-gray-900/50 p-4 rounded-xl glow-border border border-sky-800/50 mb-8 animate-in fade-in slide-in-from-top-4 duration-500">
            <div className="absolute top-2 right-2 flex items-center gap-1">
                <button onClick={onEdit} className="p-1.5 rounded-full text-gray-400 hover:bg-gray-700 hover:text-sky-300 transition-colors" aria-label="Edit NRI Calculation">
                    <EditIconSmall />
                </button>
                <button onClick={onCollapse} className="p-1.5 rounded-full text-gray-400 hover:bg-gray-700 hover:text-white transition-colors" aria-label="Collapse NRI Status Tracker">
                    <CloseIconSmall />
                </button>
            </div>
            <div className="flex items-start gap-4">
                <div className="bg-sky-900/50 p-2 rounded-md mt-1">
                    <Icon />
                </div>
                <div>
                    <h4 className="font-bold text-white">NRI Status Tracker</h4>
                    <p className="text-sm text-gray-300 mt-1 pr-8">{liveStatus.message}</p>
                    <div className="mt-3">
                        <div className="bg-gray-700 rounded-full h-2.5 w-full">
                            <div style={{ width: `${progress}%` }} className="bg-sky-500 h-2.5 rounded-full transition-all duration-500"></div>
                        </div>
                        <p className="text-xs font-semibold text-white text-right mt-1">{Math.floor(liveStatus.daysCompleted)} / 183 days</p>
                    </div>
                </div>
            </div>
        </div>
    );
};


const ContactDialog = ({ open, onClose, contact }: { open: boolean, onClose: () => void, contact: ContactInfo }) => {
    if (!open) return null;

    return (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4" onClick={onClose}>
            <div className="bg-black/80 backdrop-blur-md rounded-2xl p-8 border border-sky-800/50 glow-border w-full max-w-md" onClick={e => e.stopPropagation()}>
                <h2 className="text-2xl font-bold text-white mb-2">Contact Information</h2>
                <p className="text-gray-400 mb-6">Feel free to reach out through any of these channels.</p>
                <div className="space-y-4">
                    <div className="flex items-center gap-4">
                        <PhoneIcon />
                        <div>
                            <p className="font-medium text-white">Phone</p>
                            <p className="text-gray-400">{contact.phone}</p>
                        </div>
                    </div>
                    <div className="flex items-center gap-4">
                        <MailIcon />
                        <div>
                            <p className="font-medium text-white">Email</p>
                            <p className="text-gray-400">{contact.email}</p>
                        </div>
                    </div>
                    <div className="flex items-start gap-4">
                        <MapPinIcon />
                        <div>
                            <p className="font-medium text-white">Address</p>
                            <p className="text-gray-400 leading-relaxed whitespace-pre-wrap">
                                {contact.address}
                            </p>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

const Hero: React.FC<{ isPublicView?: boolean }> = ({ isPublicView }) => {
    const { profile, loading, setIsEditModalOpen, saveProfile, targetUid } = useProfile();
    const { user } = useAuth();
    const { isEditMode } = useEditMode();
    const [currentRoleIndex, setCurrentRoleIndex] = useState(0);
    const [contactDialogOpen, setContactDialogOpen] = useState(false);
    const [isNriModalOpen, setIsNriModalOpen] = useState(false);
    const [nriStatusResult, setNriStatusResult] = useState<any | null>(null);
    const [isNriTrackerExpanded, setIsNriTrackerExpanded] = useState(false);
    const [textKey, setTextKey] = useState(0);
    const intervalRef = useRef<number | null>(null);


    const roles = profile.roles || [];

    const stopAutoRotation = useCallback(() => {
        if (intervalRef.current) {
            clearInterval(intervalRef.current);
            intervalRef.current = null;
        }
    }, []);

    useEffect(() => {
        if (roles.length <= 1) return;

        stopAutoRotation(); // Clear previous interval

        let cycles = 0;
        intervalRef.current = window.setInterval(() => {
            cycles++;
            if (cycles >= roles.length) {
                setCurrentRoleIndex(0);
                setTextKey(prev => prev + 1);
                stopAutoRotation();
            } else {
                setCurrentRoleIndex(prev => (prev + 1) % roles.length);
                setTextKey(prev => prev + 1);
            }
        }, 4000);

        return () => stopAutoRotation();
    }, [roles.length, stopAutoRotation]);

    const handleNextRole = useCallback(() => {
        stopAutoRotation();
        setCurrentRoleIndex((prev) => (prev + 1) % roles.length);
        setTextKey(prev => prev + 1);
    }, [roles.length, stopAutoRotation]);

    const handlePrevRole = useCallback(() => {
        stopAutoRotation();
        setCurrentRoleIndex((prev) => (prev - 1 + roles.length) % roles.length);
        setTextKey(prev => prev + 1);
    }, [roles.length, stopAutoRotation]);

    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            const target = e.target as HTMLElement;
            if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable) {
                return;
            }

            if (e.key === 'ArrowRight') {
                handleNextRole();
            } else if (e.key === 'ArrowLeft') {
                handlePrevRole();
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [handleNextRole, handlePrevRole]);

    useEffect(() => {
        if (profile.nriStatus) {
            setNriStatusResult(profile.nriStatus);
            setIsNriTrackerExpanded(true); // Automatically expand if data exists
        } else {
            setNriStatusResult(null);
            setIsNriTrackerExpanded(false);
        }
    }, [profile]);

    const handlePublishNri = async (result: any) => {
        setNriStatusResult(result);
        setIsNriTrackerExpanded(true);
        try {
            await saveProfile({ ...profile, nriStatus: result });
        } catch (error) {
            console.error("Failed to save NRI status:", error);
            alert("Could not save your NRI status. Please try again.");
        }
    };

    const currentRole = roles[currentRoleIndex] || { title: '', description: '', image: '' };

    if (loading) {
        return (
            <section id="home" className="container mx-auto px-4 pt-32 pb-10 flex items-center justify-center">
                <div className="text-center text-gray-400">Loading profile...</div>
            </section>
        );
    }

    return (
        <section id="home" className="h-full w-full flex-shrink-0 container mx-auto px-4 pt-20 pb-10 flex flex-col justify-center overflow-y-auto md:overflow-visible">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-12 items-center">
                {/* Left column */}
                <div className="text-left">
                    <style>{`
            .fade-in { animation: fadeIn 0.8s ease-in-out forwards; }
            @keyframes fadeIn { from { opacity: 0; transform: translateY(-10px); } to { opacity: 1; transform: translateY(0); } }
          `}</style>

                    {!isPublicView && nriStatusResult ? (
                        isNriTrackerExpanded ? (
                            <NriStatusDisplay
                                result={nriStatusResult}
                                onCollapse={() => setIsNriTrackerExpanded(false)}
                                onEdit={() => setIsNriModalOpen(true)}
                            />
                        ) : (
                            <div className="mb-8">
                                <button
                                    onClick={() => setIsNriTrackerExpanded(true)}
                                    className="flex items-center justify-center gap-2 bg-gray-900/50 px-4 py-2 rounded-xl glow-border border border-sky-800/50 text-white text-sm font-semibold hover:bg-sky-900/50 transition-colors duration-300"
                                >
                                    <StatsIcon />
                                    NRI Stats
                                </button>
                            </div>
                        )
                    ) : null}

                    <div key={textKey} className="fade-in">
                        <span className="inline-block px-4 py-1.5 bg-sky-500/10 text-sky-400 rounded-full text-sm font-semibold mb-4">
                            {currentRole.title}
                        </span>
                        <h1 className="text-4xl md:text-6xl font-bold text-white mb-6">
                            {profile.name}
                        </h1>
                        <p className="text-lg text-gray-400 max-w-xl mb-8">
                            {currentRole.description}
                        </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-4">
                        <button
                            className="bg-sky-500 text-white font-semibold px-6 py-3 rounded-lg hover:bg-sky-600 transition-all duration-300 shadow-lg shadow-sky-500/30"
                            onClick={() => setContactDialogOpen(true)}
                        >
                            Contact Me
                        </button>
                        {!isPublicView && !nriStatusResult && (
                            <button
                                onClick={() => setIsNriModalOpen(true)}
                                className="flex items-center bg-gray-800/80 text-gray-300 font-semibold px-6 py-3 rounded-lg hover:bg-sky-500/20 hover:text-sky-300 transition-colors duration-300"
                            >
                                <CalculatorIcon />
                                Calculate NRI Days
                            </button>
                        )}
                        {user && isEditMode && (
                            <button
                                onClick={() => setIsEditModalOpen(true)}
                                className="flex items-center bg-gray-800/80 text-gray-300 font-semibold px-6 py-3 rounded-lg hover:bg-sky-500/20 hover:text-sky-300 transition-colors duration-300"
                            >
                                <EditIcon />
                                Edit Profile
                            </button>
                        )}
                    </div>
                </div>

                {/* Right column */}
                <div className="relative h-80 md:h-96 lg:h-[450px]">
                    {roles.length > 1 && (
                        <>
                            <button
                                onClick={handlePrevRole}
                                className="absolute top-1/2 -left-4 md:-left-6 transform -translate-y-1/2 bg-black/50 backdrop-blur-sm p-3 rounded-full text-white hover:bg-sky-500/50 transition-all z-20 focus:outline-none focus:ring-2 focus:ring-sky-500"
                                aria-label="Previous role"
                            >
                                <ChevronLeftIcon />
                            </button>
                            <button
                                onClick={handleNextRole}
                                className="absolute top-1/2 -right-4 md:-right-6 transform -translate-y-1/2 bg-black/50 backdrop-blur-sm p-3 rounded-full text-white hover:bg-sky-500/50 transition-all z-20 focus:outline-none focus:ring-2 focus:ring-sky-500"
                                aria-label="Next role"
                            >
                                <ChevronRightIcon />
                            </button>
                        </>
                    )}
                    <div className="rounded-2xl overflow-hidden shadow-2xl shadow-sky-900/20 relative w-full h-full bg-gray-900/40">
                        {roles.map((role, index) => (
                            <div
                                key={role.title + index}
                                className="absolute inset-0 transition-opacity duration-1000"
                                style={{ opacity: currentRoleIndex === index ? 1 : 0 }}
                            >
                                <img
                                    src={convertGoogleDriveLink(role.image)}
                                    alt={`${role.title} - ${profile.name}`}
                                    className="w-full h-full object-contain"
                                    onError={(e) => {
                                        if (e.currentTarget.src !== BROKEN_IMAGE_PLACEHOLDER) {
                                            e.currentTarget.src = BROKEN_IMAGE_PLACEHOLDER;
                                        }
                                    }}
                                />
                                <div className="absolute inset-0 bg-black/20"></div>
                            </div>
                        ))}
                    </div>
                    <div className="absolute -bottom-4 left-1/2 -translate-x-1/2 flex justify-center gap-2">
                        {roles.map((_, index) => (
                            <button
                                key={index}
                                onClick={() => {
                                    stopAutoRotation();
                                    setCurrentRoleIndex(index);
                                    setTextKey(prev => prev + 1);
                                }}
                                className={`w-2.5 h-2.5 rounded-full transition-all duration-300 ${currentRoleIndex === index ? 'bg-sky-400 w-6' : 'bg-gray-600'
                                    }`}
                                aria-label={`Switch to slide ${index + 1}`}
                            />
                        ))}
                    </div>
                </div>
            </div>

            <ContactDialog open={contactDialogOpen} onClose={() => setContactDialogOpen(false)} contact={profile.contact} />
            <ProfileEditModal />
            <NriCalculatorModal isOpen={isNriModalOpen} onClose={() => setIsNriModalOpen(false)} onPublish={handlePublishNri} />
        </section>
    );
};

export default Hero;