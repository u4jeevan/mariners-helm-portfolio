import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useProfile } from '../contexts/ProfileContext';
import { firestore } from '../services/firebase';
import type { Certificate, VesselExperience, LinkedDocument } from '../types';

// --- ICONS ---
const SearchIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>;
const SpinnerIcon = () => <svg className="animate-spin h-5 w-5 text-sky-400" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>;
const CloseIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>;
const ExternalLinkIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" /></svg>;


interface SearchableItem {
    id: string;
    owner: string;
    category: string;
    title: string;
    data: Record<string, any>;
    url?: string;
    expiryDate?: string;
}

const formatDate = (dateString?: string) => {
    if (!dateString) return null;
    try {
        return new Date(dateString + 'T00:00:00Z').toLocaleDateString('en-GB', { timeZone: 'UTC' });
    } catch {
        return null;
    }
};

// --- Detail Modal Component (nested) ---
const SearchResultDetailModal: React.FC<{ item: SearchableItem | null; onClose: () => void; }> = ({ item, onClose }) => {
    if (!item) return null;

    const renderDetail = (label: string, value: any) => {
        const formattedValue = typeof value === 'string' && (label.toLowerCase().includes('date')) ? formatDate(value) : value;
        if (!formattedValue) return null;
        return (
            <div className="flex justify-between items-start text-sm py-1.5 border-b border-gray-700/50">
                <p className="text-gray-400 shrink-0 mr-4">{label}:</p>
                <p className="text-white font-medium text-right">{String(formattedValue)}</p>
            </div>
        );
    };

    return (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-[70] p-4" onClick={onClose}>
            <div className="bg-black/80 backdrop-blur-md rounded-2xl p-6 border border-sky-800/50 glow-border w-full max-w-lg" onClick={e => e.stopPropagation()}>
                <header className="flex justify-between items-start mb-4">
                    <div>
                        <h3 className="text-xl font-bold text-white">{item.title}</h3>
                        <p className="text-sm text-sky-400">{item.category} for {item.owner}</p>
                    </div>
                    <button onClick={onClose} className="p-1 rounded-full text-gray-400 hover:bg-gray-700 hover:text-white transition-colors"><CloseIcon /></button>
                </header>
                <div className="space-y-1 max-h-[60vh] overflow-y-auto pr-2">
                    {Object.entries(item.data).map(([key, value]) => {
                        if (key === 'id' || key === 'documents' || typeof value === 'boolean' || !value || key.toLowerCase().includes('url')) return null;
                        const label = key.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase());
                        return renderDetail(label, value);
                    })}
                </div>
                {item.url && (
                    <div className="mt-6 pt-4 border-t border-gray-700/50">
                        <a
                            href={item.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="w-full inline-flex justify-center items-center gap-2 bg-sky-500 text-white font-semibold px-6 py-2.5 rounded-lg hover:bg-sky-600 transition-all duration-300 shadow-lg shadow-sky-500/30"
                        >
                            <ExternalLinkIcon />
                            View Document
                        </a>
                    </div>
                )}
            </div>
        </div>
    );
};


const SearchModal: React.FC<{ isOpen: boolean; onClose: () => void; }> = ({ isOpen, onClose }) => {
    const [query, setQuery] = useState('');
    const [allData, setAllData] = useState<SearchableItem[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [selectedItem, setSelectedItem] = useState<SearchableItem | null>(null);

    const { user } = useAuth();
    const { profile, loading: profileLoading } = useProfile();

    const handleClose = useCallback(() => {
        setQuery('');
        setSelectedItem(null);
        onClose();
    }, [onClose]);

    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                handleClose();
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [handleClose]);

    useEffect(() => {
        if (!isOpen) return;

        const aggregateData = async () => {
            if (!user || profileLoading) return;
            setIsLoading(true);

            let searchableItems: SearchableItem[] = [];

            try {
                const certsPromise = firestore.collection(`users/${user.uid}/certificates`).orderBy('issueDate', 'desc').get();
                const vesselsPromise = firestore.collection(`users/${user.uid}/vessels`).orderBy('serviceStart', 'desc').get();
                const [certsSnapshot, vesselsSnapshot] = await Promise.all([certsPromise, vesselsPromise]);

                certsSnapshot.docs.forEach(doc => {
                    const cert = { id: doc.id, ...doc.data() } as Certificate;
                    searchableItems.push({ id: `cert-${cert.id}`, owner: profile.name, category: 'Certificate', title: cert.name, data: cert, url: cert.documentUrl, expiryDate: cert.expiryDate });
                });

                vesselsSnapshot.docs.forEach(doc => {
                    const vessel = { id: doc.id, ...doc.data() } as VesselExperience;
                    const vesselDocs = [
                        { key: 'passport', title: 'Passport', url: vessel.passportUrl },
                        { key: 'cdc', title: 'CDC', url: vessel.cdcUrl },
                        { key: 'contract', title: 'Contract', url: vessel.contractUrl },
                        { key: 'salarySlip', title: 'Salary Slip', url: vessel.salarySlipUrl },
                    ];
                    vesselDocs.forEach(vDoc => {
                        if (vDoc.url) {
                            searchableItems.push({ id: `vessel-${vessel.id}-${vDoc.key}`, owner: profile.name, category: 'Vessel Document', title: `${vDoc.title} for ${vessel.name}`, data: { ...vessel, DocumentType: vDoc.title }, url: vDoc.url });
                        }
                    });
                });

                profile.family.forEach(member => {
                    (member.officialDocuments || []).forEach(doc => {
                        searchableItems.push({ id: `family-${member.id}-official-${doc.id}`, owner: member.name, category: 'Official Document', title: doc.name, data: doc, url: doc.url, expiryDate: doc.expiryDate });
                    });

                    const processLinkedDocs = (items: any[], category: string, parentKey: string) => {
                        (items || []).forEach(item => {
                            const parentName = item[parentKey] || 'Unknown';
                            (item.documents || []).forEach((doc: LinkedDocument) => {
                                searchableItems.push({
                                    id: `family-${member.id}-${category.toLowerCase()}-${item.id}-doc-${doc.id}`,
                                    owner: member.name,
                                    category: `${category} (${parentName})`,
                                    title: doc.name,
                                    data: { ...doc, Parent: parentName },
                                    url: doc.url,
                                    expiryDate: doc.expiryDate
                                });
                            });
                        });
                    }
                    processLinkedDocs(member.bankAccounts, 'Bank Account', 'bankName');
                    processLinkedDocs(member.properties, 'Property', 'name');
                    processLinkedDocs(member.vehicles, 'Vehicle', 'name');
                    processLinkedDocs(member.policies, 'Policy', 'policyName');
                });
            } catch (e) {
                console.error("Failed to aggregate data for search", e);
            } finally {
                setAllData(searchableItems);
                setIsLoading(false);
            }
        };

        aggregateData();
    }, [isOpen, user, profile, profileLoading]);

    const searchResults = useMemo(() => {
        if (!query.trim()) return [];
        const lowerCaseQuery = query.toLowerCase();
        return allData.filter(item => {
            const searchStr = [
                item.title,
                item.owner,
                item.category,
                item.data.Parent,
                item.data.number,
                item.data.policyNumber,
                item.data.accountNumber,
                item.data.company,
                item.data.bankName,
                item.data.name // For properties/vehicles
            ].filter(Boolean).join(' ').toLowerCase();

            return searchStr.includes(lowerCaseQuery);
        });
    }, [query, allData]);

    if (!isOpen) return null;

    return (
        <>
            <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-[60]" onClick={handleClose}></div>
            <div className="fixed top-0 sm:top-[15%] left-1/2 -translate-x-1/2 z-[60] w-full max-w-2xl p-4">
                <div className="bg-gray-900/80 backdrop-blur-md rounded-2xl border border-sky-800/50 glow-border w-full shadow-2xl shadow-sky-900/30">
                    <div className="flex items-center gap-4 p-4 border-b border-gray-700/50">
                        {isLoading ? <SpinnerIcon /> : <SearchIcon />}
                        <input
                            type="text"
                            placeholder="Search for any document by name, owner, or category..."
                            value={query}
                            onChange={(e) => setQuery(e.target.value)}
                            className="w-full bg-transparent text-white text-lg placeholder-gray-500 focus:outline-none"
                            autoFocus
                        />
                    </div>
                    <div className="max-h-[60vh] overflow-y-auto">
                        {query.trim() && searchResults.length === 0 && !isLoading && (
                            <div className="text-center p-8 text-gray-400">
                                <p className="font-semibold">No results found for "{query}"</p>
                                <p className="text-sm">Try searching for something else.</p>
                            </div>
                        )}
                        {!query.trim() && !isLoading && (
                            <div className="text-center p-8 text-gray-400">
                                <p className="text-sm">Start typing to find any document across your entire portfolio.</p>
                            </div>
                        )}
                        <ul className="divide-y divide-gray-800">
                            {searchResults.map(item => (
                                <li key={item.id}>
                                    <button onClick={() => setSelectedItem(item)} className="w-full text-left p-4 hover:bg-sky-500/10 transition-colors">
                                        <div className="flex justify-between items-center">
                                            <div>
                                                <p className="font-medium text-white">{item.title}</p>
                                                <p className="text-xs text-gray-400">{item.category} • {item.owner}</p>
                                            </div>
                                            {item.expiryDate && <p className="text-xs text-yellow-400">Expires: {formatDate(item.expiryDate)}</p>}
                                        </div>
                                    </button>
                                </li>
                            ))}
                        </ul>
                    </div>
                </div>
            </div>
            <SearchResultDetailModal item={selectedItem} onClose={() => setSelectedItem(null)} />
        </>
    );
};

export default SearchModal;