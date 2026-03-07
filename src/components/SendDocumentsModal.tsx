
import React, { useState, useEffect, useMemo } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useProfile } from '../contexts/ProfileContext';
import { firestore } from '../services/firebase';
import { offlineService } from '../services/offlineService';
import { getWhatsAppShareLink } from '../utils';
import type { Certificate, VesselExperience, LinkedDocument, FamilyMember } from '../types';

const SearchIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>;
const SpinnerIcon = () => <svg className="animate-spin h-5 w-5 text-sky-400" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>;
const MailIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" /></svg>;
const WhatsAppIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" viewBox="0 0 24 24" fill="currentColor"><path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946.003-6.556 5.338-11.891 11.893-11.891 3.181.001 6.167 1.24 8.413 3.488 2.245 2.248 3.481 5.236 3.48 8.414-.003 6.557-5.338 11.892-11.894 11.892-1.99-.001-3.951-.5-5.688-1.448l-6.305 1.654zm6.597-3.807c1.676.995 3.276 1.591 5.392 1.592 5.448 0 9.886-4.434 9.889-9.885.002-5.462-4.415-9.89-9.881-9.892-5.452 0-9.887 4.434-9.889 9.886-.001 2.267.655 4.398 1.908 6.161l-1.317 4.814 4.893-1.282zM9.06 8.903c-.193 0-.38.019-.558.056-.178.037-.365.118-.463.187-.132.095-.27.232-.39.41-.12.179-.25.385-.348.616-.174.402-.338.836-.338 1.396s.215 1.25.338 1.481c.07.152.173.29.302.42.13.13.288.25.463.354.51.305 1.162.363 1.162.363.333 0 .619-.06.859-.109.24-.049.638-.282.887-.543.248-.26.438-.57.572-.911.133-.34.204-.707.204-1.134 0-.428-.07-.852-.205-1.183-.134-.33-.324-.64-.572-.9-.249-.261-.639-.493-.888-.542-.24-.05-.526-.11-.859-.11z" /></svg>;

interface ShareableDoc {
    id: string;
    owner: string;
    category: string;
    title: string;
    url: string;
}

const SendDocumentsModal: React.FC<{ isOpen: boolean; onClose: () => void; }> = ({ isOpen, onClose }) => {
    const [query, setQuery] = useState('');
    const [allDocs, setAllDocs] = useState<ShareableDoc[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [selectedDocs, setSelectedDocs] = useState<Set<string>>(new Set());
    const [recipientEmail, setRecipientEmail] = useState('');

    const { user } = useAuth();
    const { profile, loading: profileLoading } = useProfile();

    useEffect(() => {
        if (!isOpen) {
            setQuery('');
            setSelectedDocs(new Set());
            setRecipientEmail('');
            return;
        }

        const aggregateData = async () => {
            if (!user || profileLoading) return;
            setIsLoading(true);

            let docItems: ShareableDoc[] = [];

            try {
                const certsPromise = firestore.collection(`users/${user.uid}/certificates`).get();
                const vesselsPromise = firestore.collection(`users/${user.uid}/vessels`).get();
                const [certsSnapshot, vesselsSnapshot] = await Promise.all([certsPromise, vesselsPromise]);

                certsSnapshot.docs.forEach(doc => {
                    const cert = { id: doc.id, ...doc.data() } as Certificate;
                    if (cert.documentUrl) docItems.push({ id: `cert-${cert.id}`, owner: profile.name, category: 'Certificate', title: cert.name, url: cert.documentUrl });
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
                            docItems.push({ id: `vessel-${vessel.id}-${vDoc.key}`, owner: profile.name, category: 'Vessel Doc', title: `${vDoc.title} for ${vessel.name}`, url: vDoc.url });
                        }
                    });
                });

                profile.family.forEach((member: FamilyMember) => {
                    (member.officialDocuments || []).forEach(doc => {
                        if (doc.url) docItems.push({ id: `family-${member.id}-official-${doc.id}`, owner: member.name, category: 'Official Doc', title: doc.name, url: doc.url });
                    });
                    const processLinkedDocs = (items: any[] | undefined, category: string, parentKey: string) => {
                        (items || []).forEach(item => {
                            (item.documents || []).forEach((doc: LinkedDocument) => {
                                if (doc.url) docItems.push({ id: `family-${member.id}-${category.toLowerCase()}-${item.id}-doc-${doc.id}`, owner: member.name, category: `${category} Doc`, title: doc.name, url: doc.url });
                            });
                        });
                    }
                    processLinkedDocs(member.bankAccounts, 'Bank Account', 'bankName');
                    processLinkedDocs(member.properties, 'Property', 'name');
                    processLinkedDocs(member.vehicles, 'Vehicle', 'name');
                    processLinkedDocs(member.policies, 'Policy', 'policyName');
                    processLinkedDocs(member.educationRecords, 'Education Record', 'name');
                });
            } catch (e) {
                console.error("Failed to aggregate documents", e);
            } finally {
                setAllDocs(docItems);
                setIsLoading(false);
            }
        };

        aggregateData();
    }, [isOpen, user, profile, profileLoading]);

    const filteredDocs = useMemo(() => {
        if (!query.trim()) return allDocs;
        const lowerCaseQuery = query.toLowerCase();
        return allDocs.filter(doc =>
            doc.title.toLowerCase().includes(lowerCaseQuery) ||
            doc.owner.toLowerCase().includes(lowerCaseQuery) ||
            doc.category.toLowerCase().includes(lowerCaseQuery)
        );
    }, [query, allDocs]);

    const handleToggleDoc = (docId: string) => {
        setSelectedDocs(prev => {
            const newSet = new Set(prev);
            if (newSet.has(docId)) newSet.delete(docId);
            else newSet.add(docId);
            return newSet;
        });
    };

    const handleShare = async () => {
        if (selectedDocs.size === 0) return;
        const docsToShare = Array.from(selectedDocs).map(id => allDocs.find(d => d.id === id)).filter(Boolean) as ShareableDoc[];

        const result = await offlineService.shareFiles(docsToShare, recipientEmail);

        if (result && typeof result === 'object') {
            // It's a web fallback, we can ask user which one to choose or just provide links
            // For now, let's keep it simple and provide the links in the UI or just open mailto
            window.location.href = result.mailTo;
        }
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-[60] flex items-start justify-center p-4 pt-24" onClick={onClose}>
            <div className="bg-gray-900/80 backdrop-blur-md rounded-2xl border border-sky-800/50 glow-border w-full max-w-2xl shadow-2xl flex flex-col max-h-[70vh]" onClick={e => e.stopPropagation()}>
                <div className="flex items-center gap-4 p-4 border-b border-gray-700/50 shrink-0">
                    {isLoading ? <SpinnerIcon /> : <SearchIcon />}
                    <input
                        type="text"
                        placeholder="Search documents by name, owner, or category..."
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        className="w-full bg-transparent text-white text-lg placeholder-gray-500 focus:outline-none"
                    />
                </div>
                <div className="flex-grow overflow-y-auto">
                    {filteredDocs.length === 0 && !isLoading && (
                        <div className="text-center p-8 text-gray-400">
                            <p className="font-semibold">No documents found</p>
                            <p className="text-sm">{query ? `Your search for "${query}" did not return any results.` : 'Add document URLs to your profile to send them.'}</p>
                        </div>
                    )}
                    <ul className="divide-y divide-gray-800">
                        {filteredDocs.map(doc => (
                            <li key={doc.id}>
                                <label className="w-full text-left p-4 hover:bg-sky-500/10 transition-colors flex items-center gap-4 cursor-pointer">
                                    <input type="checkbox" checked={selectedDocs.has(doc.id)} onChange={() => handleToggleDoc(doc.id)} className="h-5 w-5 rounded border-gray-600 bg-gray-700 text-sky-500 focus:ring-sky-600 shrink-0" />
                                    <div className="flex-grow">
                                        <p className="font-medium text-white">{doc.title}</p>
                                        <p className="text-xs text-gray-400">{doc.category} • {doc.owner}</p>
                                    </div>
                                </label>
                            </li>
                        ))}
                    </ul>
                </div>
                <div className="p-4 border-t border-gray-700/50 shrink-0">
                    <div className="mb-4">
                        <label htmlFor="sendToEmail" className="block text-sm font-medium text-gray-300 mb-1">
                            Recipient's Email (Optional)
                        </label>
                        <input
                            type="email"
                            id="sendToEmail"
                            placeholder="Enter email to pre-fill"
                            value={recipientEmail}
                            onChange={(e) => setRecipientEmail(e.target.value)}
                            className="w-full bg-gray-800/50 border border-sky-800/50 text-white px-3 py-2.5 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500"
                        />
                    </div>
                    <div className="flex flex-col gap-4">
                        <button
                            onClick={handleShare}
                            disabled={selectedDocs.size === 0}
                            className={`w-full flex justify-center items-center gap-3 bg-sky-500 text-white font-semibold px-6 py-3 rounded-lg hover:bg-sky-600 transition-all duration-300 ${selectedDocs.size === 0 ? 'opacity-50 pointer-events-none' : ''}`}
                        >
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z" />
                            </svg>
                            Share Selected Documents ({selectedDocs.size})
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default SendDocumentsModal;
