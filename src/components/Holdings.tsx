import React, { useState, useEffect, useMemo } from 'react';
import Section from './Section';
import { useAuth } from '../contexts/AuthContext';
import { useEditMode } from '../contexts/EditModeContext';
import { firestore } from '../services/firebase';
import type { Holding, HoldingWithMarketData } from '../types';
import { DEFAULT_HOLDINGS_DATA } from '../constants';
import { getHoldingsUpdate } from '../services/geminiService';
import HoldingFormModal from './HoldingFormModal';
import ConfirmationModal from './ConfirmationModal';

const AddIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" /></svg>;
const EditIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.5L16.732 3.732z" /></svg>;
const DeleteIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>;
const SpinnerIcon = () => <svg className="animate-spin h-4 w-4 text-sky-400" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>;

const Holdings: React.FC = () => {
    const { user } = useAuth();
    const { isEditMode } = useEditMode();
    const [holdings, setHoldings] = useState<HoldingWithMarketData[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isUpdating, setIsUpdating] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingHolding, setEditingHolding] = useState<Holding | null>(null);
    const [confirmModalState, setConfirmModalState] = useState({ isOpen: false, holdingId: '' });

    useEffect(() => {
        const fetchHoldings = async () => {
            setIsLoading(true);
            setError(null);
            if (!user) {
                setHoldings(DEFAULT_HOLDINGS_DATA);
                setIsLoading(false);
                return;
            }
            try {
                const holdingsCollectionRef = firestore.collection(`users/${user.uid}/holdings`);
                const q = holdingsCollectionRef.orderBy('purchaseDate', 'desc');
                const querySnapshot = await q.get();
                const userHoldings: HoldingWithMarketData[] = querySnapshot.docs.map((doc): HoldingWithMarketData => {
                    const data = doc.data();
                    return {
                        id: doc.id,
                        name: data.name,
                        symbol: data.symbol,
                        type: data.type,
                        quantity: data.quantity,
                        purchasePrice: data.purchasePrice,
                        purchaseDate: data.purchaseDate,
                    };
                });
                setHoldings(userHoldings);
            } catch (err) {
                console.error("Error fetching holdings from Firestore:", err);
                setError("Could not load your holdings.");
            } finally {
                setIsLoading(false);
            }
        };
        fetchHoldings();
    }, [user]);

    useEffect(() => {
        const updateMarketData = async () => {
            if (holdings.length === 0) return;
            const symbols: string[] = holdings.map((h: HoldingWithMarketData) => h.symbol)
                .filter((value, index, self) => self.indexOf(value) === index);
            if(symbols.length === 0) return;
            setIsUpdating(true);
            try {
                const marketData = await getHoldingsUpdate(symbols);
                setHoldings(prevHoldings => 
                    prevHoldings.map(holding => {
                        const data = marketData.find(d => d.symbol === holding.symbol);
                        return data ? { ...holding, ...data } : holding;
                    })
                );
            } catch (err) {
                 if (err instanceof Error) setError(err.message);
            } finally {
                setIsUpdating(false);
            }
        };
        if(!isLoading) {
            updateMarketData();
        }
    }, [holdings.length, isLoading]);

    const formatCurrency = (value: number | undefined | null) => {
      if (typeof value !== 'number') return 'N/A';
      return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(value);
    };

    const portfolioSummary = useMemo(() => {
        return holdings.reduce((acc, holding) => {
            const investment = holding.quantity * holding.purchasePrice;
            const currentValue = typeof holding.currentPrice === 'number' 
                ? holding.quantity * holding.currentPrice 
                : investment;
            
            acc.totalInvestment += investment;
            acc.currentValue += currentValue;
            return acc;
        }, { totalInvestment: 0, currentValue: 0 });
    }, [holdings]);

    const overallPL = portfolioSummary.currentValue - portfolioSummary.totalInvestment;
    const overallPLPercentage = portfolioSummary.totalInvestment > 0 ? (overallPL / portfolioSummary.totalInvestment) * 100 : 0;

    const handleOpenAddModal = () => {
        setEditingHolding(null);
        setIsModalOpen(true);
    };

    const handleOpenEditModal = (holding: Holding) => {
        setEditingHolding(holding);
        setIsModalOpen(true);
    };

    const promptDeleteHolding = (holdingId: string) => {
        setConfirmModalState({ isOpen: true, holdingId });
    };

    const handleSaveHolding = async (holdingData: Omit<Holding, 'id'>) => {
        if (!user) return;
        const dataToSave = { ...holdingData, quantity: Number(holdingData.quantity), purchasePrice: Number(holdingData.purchasePrice) };

        if (editingHolding) {
            try {
                const docRef = firestore.collection(`users/${user.uid}/holdings`).doc(editingHolding.id);
                await docRef.set(dataToSave);
                setHoldings(prev => prev.map(h => h.id === editingHolding.id ? { ...h, ...dataToSave } : h));
            } catch (err) { console.error("Error updating holding:", err); }
        } else {
            try {
                const collectionRef = firestore.collection(`users/${user.uid}/holdings`);
                const newDocRef = await collectionRef.add(dataToSave);
                setHoldings(prev => [{ ...dataToSave, id: newDocRef.id }, ...prev]);
            } catch (err) { console.error("Error adding holding:", err); }
        }
        setIsModalOpen(false);
    };
    
    const handleConfirmDelete = async () => {
        if (!user || !confirmModalState.holdingId) return;
        try {
            await firestore.collection(`users/${user.uid}/holdings`).doc(confirmModalState.holdingId).delete();
            setHoldings(prev => prev.filter(h => h.id !== confirmModalState.holdingId));
        } catch (err) { console.error("Error deleting holding:", err); }
        finally { setConfirmModalState({ isOpen: false, holdingId: '' }); }
    };
    

    const renderSummaryCard = (title: string, value: string, subValue: string, isPositive?: boolean) => {
        const colorClass = isPositive === true ? 'text-green-400 border-green-800/50' : isPositive === false ? 'text-red-400 border-red-800/50' : 'text-sky-400 border-sky-800/50';
        return (
            <div className={`bg-gray-900/50 p-4 rounded-xl glow-border border ${colorClass}`}>
                <p className="text-sm text-gray-400">{title}</p>
                <p className={`text-2xl font-bold ${colorClass.split(' ')[0]}`}>{value}</p>
                <p className={`text-sm font-medium ${colorClass.split(' ')[0]}`}>{subValue}</p>
            </div>
        );
    };

    return (
        <Section id="investments" tag="Financial Portfolio" title="My Investments" description="A live overview of my personal investment portfolio, tracking performance and growth.">
            {isLoading ? <p className="text-center text-gray-400">Loading portfolio...</p> : (
            <>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-12">
                   {renderSummaryCard('Total Investment', formatCurrency(portfolioSummary.totalInvestment), '')}
                   {renderSummaryCard('Current Value', formatCurrency(portfolioSummary.currentValue), isUpdating ? 'Updating...' : 'As of today', undefined)}
                   {renderSummaryCard('Overall P/L', formatCurrency(overallPL), `${overallPLPercentage.toFixed(2)}%`, overallPL >= 0)}
                </div>

                {user && isEditMode && (
                    <div className="text-center mb-8">
                        <button onClick={handleOpenAddModal} className="inline-flex items-center bg-sky-500 text-white font-semibold px-6 py-3 rounded-lg hover:bg-sky-600 transition-all duration-300 shadow-lg shadow-sky-500/30">
                            <AddIcon /> Add Holding
                        </button>
                    </div>
                )}
                {error && <p className="text-center text-red-400 mb-4">{error}</p>}
                
                <div className="overflow-x-auto bg-gray-900/50 rounded-xl glow-border p-1 shadow-2xl shadow-sky-900/20">
                    <table className="min-w-full divide-y divide-gray-800">
                        <thead className="bg-gray-800/50">
                             <tr>
                                {['Instrument', 'Qty', 'Avg. Price', 'Current Price', "Day's Change", 'Invested', 'Current Value', 'Overall P/L'].map(h => (
                                    <th key={h} scope="col" className="px-4 py-3 text-left text-xs font-medium text-sky-300 uppercase tracking-wider">{h}</th>
                                ))}
                                {user && isEditMode && <th scope="col" className="relative px-4 py-3"><span className="sr-only">Actions</span></th>}
                            </tr>
                        </thead>
                        <tbody className="bg-gray-900/30 divide-y divide-gray-800">
                            {holdings.map(h => {
                                const invested = h.quantity * h.purchasePrice;
                                const currentValue = typeof h.currentPrice === 'number' ? h.quantity * h.currentPrice : undefined;
                                const pl = typeof currentValue === 'number' ? currentValue - invested : undefined;
                                const plPercent = typeof pl === 'number' && invested !== 0 ? (pl / invested) * 100 : undefined;
                                const isProfit = typeof pl === 'number' ? pl >= 0 : undefined;
                                
                                return (
                                <tr key={h.id} className="hover:bg-sky-900/20 transition-colors duration-200">
                                    <td className="px-4 py-4 whitespace-nowrap">
                                        <div className="text-sm font-medium text-white">{h.name}</div>
                                        <div className="text-xs text-gray-400">{h.symbol} • {h.type}</div>
                                    </td>
                                    <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-300">{h.quantity}</td>
                                    <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-300">{formatCurrency(h.purchasePrice)}</td>
                                    <td className="px-4 py-4 whitespace-nowrap text-sm text-white font-semibold">
                                        {isUpdating && typeof h.currentPrice !== 'number' ? <SpinnerIcon /> : formatCurrency(h.currentPrice)}
                                    </td>
                                    <td className={`px-4 py-4 whitespace-nowrap text-sm font-semibold ${h.changeIsPositive ? 'text-green-400' : 'text-red-400'}`}>
                                        {typeof h.change === 'number' ? `${h.change > 0 ? '+' : ''}${h.change.toFixed(2)}` : isUpdating ? <SpinnerIcon /> : 'N/A'}
                                    </td>
                                    <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-300">{formatCurrency(invested)}</td>
                                    <td className="px-4 py-4 whitespace-nowrap text-sm text-white font-semibold">
                                      {isUpdating && typeof currentValue !== 'number' ? <SpinnerIcon /> : formatCurrency(currentValue)}
                                    </td>
                                    <td className={`px-4 py-4 whitespace-nowrap text-sm font-semibold ${isProfit ? 'text-green-400' : 'text-red-400'}`}>
                                        {typeof pl === 'number' && typeof plPercent === 'number' ? (
                                            <div>{formatCurrency(pl)} <span className="text-xs">({plPercent.toFixed(2)}%)</span></div>
                                        ) : isUpdating ? <SpinnerIcon /> : 'N/A'}
                                    </td>
                                     {user && isEditMode && (
                                        <td className="px-4 py-4 whitespace-nowrap text-right text-sm font-medium">
                                            <div className="flex items-center justify-end gap-2">
                                                <button onClick={() => handleOpenEditModal(h)} className="p-2 rounded-full text-gray-400 hover:bg-sky-500/20 hover:text-sky-300" aria-label="Edit"><EditIcon /></button>
                                                <button onClick={() => promptDeleteHolding(h.id)} className="p-2 rounded-full text-gray-400 hover:bg-red-500/20 hover:text-red-300" aria-label="Delete"><DeleteIcon /></button>
                                            </div>
                                        </td>
                                    )}
                                </tr>
                                )
                            })}
                        </tbody>
                    </table>
                </div>
            </>
            )}
            <HoldingFormModal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} onSave={handleSaveHolding} holding={editingHolding} />
            <ConfirmationModal isOpen={confirmModalState.isOpen} onClose={() => setConfirmModalState({ isOpen: false, holdingId: '' })} onConfirm={handleConfirmDelete} title="Confirm Deletion" message="Are you sure you want to delete this holding? This action cannot be undone." />
        </Section>
    );
};

export default Holdings;
