
import React, { useState, useEffect, ReactNode, useMemo } from 'react';
import type { FamilyMember, OfficialDocument, BankAccount, Property, Vehicle, Policy, LinkedDocument, Item, EducationRecord } from '../types';
import { COMMON_LINKED_DOCUMENT_NAMES } from '../constants';
import { getSuggestions, updateSuggestions, Suggestions } from '../services/suggestionsService';
import { generateGoogleCalendarLink, formatDisplayDate, parseDisplayDate, autoMaskDate } from '../utils';
import DatePicker from './DatePicker';
import { extractDocumentData } from '../services/geminiService';


// --- ICONS ---
const IdCardIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M15 9h3.75M15 12h3.75M15 15h3.75M4.5 19.5h15a2.25 2.25 0 002.25-2.25V6.75A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25v10.5A2.25 2.25 0 004.5 19.5zm6-10.125a1.875 1.875 0 11-3.75 0 1.875 1.875 0 013.75 0zM12 15.75c0-1.875-.563-3.625-1.5-5.25" /></svg>;
const BankIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M12 21v-8.25M15.75 21v-8.25M8.25 21v-8.25M3 9l9-6 9 6m-1.5 12V10.332A48.36 48.36 0 0012 9.75c-2.551 0-5.056.2-7.5.582V21M3 21h18M12 6.75h.008v.008H12V6.75z" /></svg>;
const HomeIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M2.25 12l8.954-8.955c.44-.439 1.152-.439 1.591 0L21.75 12M4.5 9.75v10.125c0 .621.504 1.125 1.125 1.125H9.75v-4.875c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21h4.125c.621 0 1.125-.504 1.125-1.125V9.75M8.25 21h8.25" /></svg>;
const CarIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M8.25 18.75a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m3 0h6m-9 0H3.375a1.125 1.125 0 01-1.125-1.125V14.25m17.25 4.5a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m3 0h1.125c.621 0 1.129-.504 1.09-1.124a17.902 17.902 0 00-3.213-9.193 2.056 2.056 0 00-1.58-.86H14.25M16.5 18.75h-2.25m0-11.177v-.958c0-.568-.422-1.048-.987-1.106a48.554 48.554 0 00-10.026 0 1.106 1.106 0 00-.987 1.106v7.635m12-6.677v6.677m0 4.5v-4.5m0 0h-12" /></svg>;
const ShieldIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.286zm0 13.036h.008v.008H12v-.008z" /></svg>;
const GraduationCapIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M4.26 10.147a60.436 60.436 0 00-.491 6.347A48.627 48.627 0 0112 20.904a48.627 48.627 0 018.232-4.41 60.46 60.46 0 00-.491-6.347m-15.482 0a50.57 50.57 0 00-2.658-.813A59.905 59.905 0 0112 3.493a59.902 59.902 0 0110.399 5.84c-.896.248-1.783.52-2.658.814m-15.482 0l-.07.07m15.482 0l.07.07m0 0l-5.223 5.223m0 0l-5.223-5.223" /></svg>;
const CalendarIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-1.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>;
const SearchIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>;
const TrashIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>;
const CloseIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>;
const EditIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.5L16.732 3.732z" /></svg>;
const ChevronDownIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" /></svg>;


const TABS = [
    { name: 'Official Docs', icon: <IdCardIcon />, key: 'officialDocuments' },
    { name: 'Bank Details', icon: <BankIcon />, key: 'bankAccounts' },
    { name: 'Property', icon: <HomeIcon />, key: 'properties' },
    { name: 'Vehicle', icon: <CarIcon />, key: 'vehicles' },
    { name: 'Policy', icon: <ShieldIcon />, key: 'policies' },
    { name: 'Education', icon: <GraduationCapIcon />, key: 'educationRecords' },
] as const;

type TabKey = typeof TABS[number]['key'];
type DocCategory = 'documents';

interface DocumentManagerModalProps {
    isOpen: boolean;
    onClose: () => void;
    member: FamilyMember;
    onSave: (updatedMember: FamilyMember) => Promise<void>;
    isEditMode: boolean;
}

const formatDate = (dateString?: string): string => {
    if (!dateString) return 'N/A';
    return new Date(dateString + 'T00:00:00Z').toLocaleDateString('en-GB');
};

// --- Reusable Reminder Component ---
const ReminderSection = ({ item, onDataChange, idPrefix }: { item: { wantsReminder?: boolean, expiryDate?: string, reminderMonths?: number }, onDataChange: (field: string, value: any) => void, idPrefix: string }) => {
    const calculatedReminderDate = useMemo(() => {
        const months = Number(item.reminderMonths);
        if (!item.wantsReminder || !item.expiryDate || !months || months < 1) return null;
        try {
            const iso = item.expiryDate.includes('-') ? item.expiryDate : parseDisplayDate(item.expiryDate);
            if (!iso) return null;
            const expiry = new Date(iso + 'T00:00:00Z');
            if (isNaN(expiry.getTime())) return null;
            expiry.setMonth(expiry.getMonth() - months);
            return expiry;
        } catch (e) {
            return null;
        }
    }, [item.wantsReminder, item.expiryDate, item.reminderMonths]);

    return (
        <div className="border-t border-sky-800/50 pt-3 mt-3 space-y-3">
            <div className="flex items-center">
                <input
                    type="checkbox"
                    id={`wantsReminder_${idPrefix}`}
                    checked={item.wantsReminder || false}
                    onChange={(e) => onDataChange('wantsReminder', e.target.checked)}
                    className="h-4 w-4 rounded border-gray-600 bg-gray-700 text-sky-500 focus:ring-sky-600"
                />
                <label htmlFor={`wantsReminder_${idPrefix}`} className="ml-3 block text-sm font-medium text-gray-300">Set Expiry Reminder</label>
            </div>
            {item.wantsReminder && (
                <div>
                    <label htmlFor={`reminderMonths_${idPrefix}`} className="block text-xs text-gray-400 mb-1">Remind me months before expiry</label>
                    <input
                        type="number"
                        id={`reminderMonths_${idPrefix}`}
                        value={item.reminderMonths || ''}
                        onChange={(e) => {
                            const numVal = parseInt(e.target.value, 10);
                            onDataChange('reminderMonths', isNaN(numVal) ? undefined : numVal);
                        }}
                        min="1"
                        className="w-full bg-gray-900/70 border border-sky-800/50 text-white px-3 py-2 rounded-md focus:outline-none focus:ring-1 focus:ring-sky-500 text-sm"
                    />
                    {calculatedReminderDate && (
                        <p className="text-xs text-sky-400 mt-1">
                            Reminder on: {calculatedReminderDate.toLocaleDateString('en-GB', { timeZone: 'UTC' })}
                        </p>
                    )}
                </div>
            )}
        </div>
    );
};


// --- Helper Components ---
const FormInput = ({ label, ...props }: { label: string;[key: string]: any }) => (
    <div>
        <label className="block text-xs text-gray-400 capitalize mb-1">{label}</label>
        <input {...props} className="w-full bg-gray-900/70 border border-sky-800/50 text-white px-3 py-2 rounded-md focus:outline-none focus:ring-1 focus:ring-sky-500 text-sm" />
    </div>
);

const FormSelect = ({ label, children, ...props }: { label: string; children: ReactNode } & React.SelectHTMLAttributes<HTMLSelectElement>) => (
    <div>
        <label className="block text-xs text-gray-400 capitalize mb-1">{label}</label>
        <select {...props} className="w-full bg-gray-900/70 border border-sky-800/50 text-white px-3 py-2 rounded-md focus:outline-none focus:ring-1 focus:ring-sky-500 text-sm">
            {children}
        </select>
    </div>
);

const NestedDocsManager = ({ docs, onDocChange, onAddDoc, onRemoveDoc, isEditing, nameSuggestions, onToggleReminderSet }: { docs: LinkedDocument[], onDocChange: Function, onAddDoc: Function, onRemoveDoc: Function, isEditing: boolean, nameSuggestions: string[], onToggleReminderSet?: (docIndex: number) => void; }) => (
    <div className="mt-4 pt-4 border-t border-sky-900/50">
        <h5 className="text-sm font-semibold text-gray-300 mb-2">Linked Documents</h5>
        <div className="space-y-2">
            {(docs || []).map((doc, index) => (
                <div key={doc.id} className="p-2 rounded-md bg-gray-900/50 space-y-2">
                    {isEditing ? (
                        <>
                            <div className="flex items-center gap-2">
                                <input type="text" placeholder="Document Name" value={doc.name || ''} onChange={(e) => onDocChange(index, 'name', e.target.value)} className="flex-grow bg-gray-800/50 border border-sky-800/50 text-white px-2 py-1.5 rounded text-xs" list="linked-doc-name-suggestions" />
                                <datalist id="linked-doc-name-suggestions">
                                    {nameSuggestions.map(name => <option key={name} value={name} />)}
                                </datalist>
                                <button type="button" onClick={() => onRemoveDoc(index)} className="p-1.5 rounded text-red-400 hover:bg-red-500/20"><TrashIcon /></button>
                            </div>
                            <input type="url" placeholder="Google Drive Link" value={doc.url || ''} onChange={(e) => onDocChange(index, 'url', e.target.value)} className="w-full bg-gray-800/50 border border-sky-800/50 text-white px-2 py-1.5 rounded text-xs" />
                            <div className="grid grid-cols-2 gap-2">
                                <div>
                                    <label className="block text-xs text-gray-400 mb-1">Issue Date</label>
                                    <DatePicker
                                        value={doc.issueDate || ''}
                                        onChange={(val) => onDocChange(index, 'issueDate', val)}
                                        placeholder="dd/mm/yyyy"
                                        className="w-full bg-gray-800/50 border border-sky-800/50 text-white px-2 py-1.5 rounded text-xs"
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs text-gray-400 mb-1">Expiry Date</label>
                                    <DatePicker
                                        value={doc.expiryDate || ''}
                                        onChange={(val) => onDocChange(index, 'expiryDate', val)}
                                        placeholder="dd/mm/yyyy"
                                        className="w-full bg-gray-800/50 border border-sky-800/50 text-white px-2 py-1.5 rounded text-xs"
                                    />
                                </div>
                            </div>
                            <ReminderSection
                                item={doc}
                                onDataChange={(field, value) => onDocChange(index, field, value)}
                                idPrefix={`nested_${doc.id}`}
                            />
                        </>
                    ) : (
                        <div>
                            <div className="flex justify-between items-center">
                                <p className="text-sm text-white">{doc.name}</p>
                                {doc.url && <a href={doc.url} target="_blank" rel="noopener noreferrer" className="text-xs px-3 py-1 bg-sky-900/50 text-sky-300 rounded-full hover:bg-sky-900 hover:text-white transition-colors">View</a>}
                            </div>
                            <p className="text-xs text-gray-400">Issued: {formatDate(doc.issueDate)} | Expires: {formatDate(doc.expiryDate)}</p>
                        </div>
                    )}
                    {(() => {
                        if (isEditing || !doc.wantsReminder || !doc.expiryDate) return null;

                        const reminderText = doc.reminderMonths ? `(${doc.reminderMonths} mo. prior)` : '';
                        let reminderDate = doc.expiryDate || '';
                        if (doc.reminderMonths && doc.reminderMonths > 0 && doc.expiryDate) {
                            try {
                                const iso = doc.expiryDate.includes('-') ? doc.expiryDate : parseDisplayDate(doc.expiryDate);
                                if (iso) {
                                    const expiry = new Date(iso + 'T00:00:00Z');
                                    if (!isNaN(expiry.getTime())) {
                                        expiry.setMonth(expiry.getMonth() - doc.reminderMonths);
                                        reminderDate = expiry.toISOString().split('T')[0];
                                    }
                                }
                            } catch (e) { /* fallback to expiry date */ }
                        }

                        return (
                            <div className="flex items-center gap-2 mt-1">
                                <input
                                    type="checkbox"
                                    id={`reminder-set-nested-${doc.id}`}
                                    checked={doc.reminderSet || false}
                                    onChange={() => onToggleReminderSet?.(index)}
                                    className="h-4 w-4 rounded border-gray-600 bg-gray-700 text-sky-500 focus:ring-sky-600 cursor-pointer"
                                    disabled={!onToggleReminderSet}
                                    aria-label="Mark nested reminder as set"
                                />
                                {doc.reminderSet ? (
                                    <span className="inline-flex items-center text-xs px-2 py-1 bg-green-500/10 text-green-300 rounded-full cursor-default">
                                        <CalendarIcon /> Added Reminder {reminderText}
                                    </span>
                                ) : (
                                    <a href={generateGoogleCalendarLink(`Renewal for ${doc.name}`, reminderDate, `Renew document: ${doc.name}`)} target="_blank" rel="noopener noreferrer" className="inline-flex items-center text-xs px-2 py-1 bg-yellow-500/10 text-yellow-300 rounded-full hover:bg-yellow-500/20">
                                        <CalendarIcon /> Add to Calendar
                                    </a>
                                )}
                            </div>
                        );
                    })()}
                </div>
            ))}
        </div>
        {isEditing && (
            <button type="button" onClick={() => onAddDoc()} className="mt-2 w-full text-xs font-semibold py-1.5 px-2 rounded-lg bg-sky-500/10 text-sky-300 hover:bg-sky-500/20 transition-colors">
                + Add Document Link
            </button>
        )}
    </div>
);

const DetailRow: React.FC<{ label: string, value?: string | number, children?: React.ReactNode }> = ({ label, value, children }) => {
    if (!value && !children) return null;
    return (
        <div className="flex justify-between items-start text-sm py-1.5">
            <p className="text-gray-400">{label}:</p>
            <div className="text-white font-medium text-right">{value || children}</div>
        </div>
    );
};


// --- Individual Document Item Component ---
interface DocumentItemProps {
    item: Item;
    activeTab: TabKey;
    isExpanded: boolean;
    isEditing: boolean;
    isEditMode: boolean;
    editingData: Item | null;
    suggestions: Suggestions;
    onToggleExpand: () => void;
    onStartEdit: () => void;
    onCancelEdit: () => void;
    onSaveEdit: () => void;
    onRemove: () => void;
    onEditingDataChange: (field: string, value: any) => void;
    onNestedDocChange: (docCat: DocCategory, docIndex: number, field: string, value: any) => void;
    onAddNestedDoc: (docCat: DocCategory) => void;
    onRemoveNestedDoc: (docCat: DocCategory, docIndex: number) => void;
    onReminderSetToggle: (id: string) => void;
    onNestedReminderSetToggle: (docCat: DocCategory, docIndex: number) => void;
}

const DocumentItem: React.FC<DocumentItemProps> = React.memo(({ item, activeTab, isExpanded, isEditing, isEditMode, editingData, suggestions, onToggleExpand, onStartEdit, onCancelEdit, onSaveEdit, onRemove, onEditingDataChange, onNestedDocChange, onAddNestedDoc, onRemoveNestedDoc, onReminderSetToggle, onNestedReminderSetToggle }) => {
    const [isScanning, setIsScanning] = useState(false);
    const fileInputRef = React.useRef<HTMLInputElement>(null);

    const renderSummary = () => {
        switch (activeTab) {
            case 'officialDocuments':
                const doc = item as OfficialDocument;
                return <>
                    <div className="flex-grow">
                        <p className="font-semibold text-white">{doc.name}</p>
                        <p className="text-sm text-gray-400 font-mono">{doc.number}</p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                        {doc.expiryDate && <p className="text-xs px-2 py-1 bg-yellow-500/10 text-yellow-400 rounded-full">Expires: {formatDate(doc.expiryDate)}</p>}
                        {doc.url && (
                            <a href={doc.url} target="_blank" rel="noopener noreferrer" className="text-xs px-3 py-1.5 bg-sky-900/50 text-sky-300 rounded-full hover:bg-sky-900 hover:text-white transition-colors" onClick={e => e.stopPropagation()}>
                                View Doc
                            </a>
                        )}
                    </div>
                </>
            case 'bankAccounts':
                const acc = item as BankAccount;
                return <>
                    <div className="flex-grow">
                        <p className="font-semibold text-white">{acc.bankName}</p>
                        <p className="text-sm text-gray-400 font-mono">A/C: {acc.accountNumber}</p>
                    </div>
                    <div className="shrink-0">
                        <p className="text-xs px-2 py-1 bg-gray-700 text-gray-300 rounded-full">{acc.accountType}</p>
                    </div>
                </>
            case 'vehicles':
                const v = item as Vehicle;
                return <>
                    <div className="flex-grow">
                        <p className="font-semibold text-white">{v.name}</p>
                        <p className="text-sm text-gray-400 font-mono">{v.registrationNumber}</p>
                    </div>
                    <div className="shrink-0">
                        <p className="text-xs px-2 py-1 bg-gray-700 text-gray-300 rounded-full">{v.type}</p>
                    </div>
                </>
            case 'educationRecords':
                const edu = item as EducationRecord;
                return <>
                    <div className="flex-grow">
                        <p className="font-semibold text-white">{edu.name}</p>
                        <p className="text-sm text-gray-400">{edu.year}</p>
                    </div>
                    <div className="shrink-0">
                        <p className="text-xs px-2 py-1 bg-sky-700 text-sky-200 rounded-full">{edu.grade}</p>
                    </div>
                </>
            default:
                const genericItem = item as Property | Policy;
                const title = ('name' in genericItem) ? genericItem.name : genericItem.policyName;
                return <><div><p className="font-semibold text-white">{title}</p></div></>
        }
    };

    const renderDetails = () => {
        const docCount = 'documents' in item && item.documents ? item.documents.length : 0;
        return (
            <div>
                <div className="space-y-1 mb-4">
                    {activeTab === 'officialDocuments' && <>
                        <DetailRow label="Number" value={(item as OfficialDocument).number} />
                        <DetailRow label="Issuing Authority" value={(item as OfficialDocument).issuingAuthority} />
                        <DetailRow label="Issue Date" value={formatDate((item as OfficialDocument).issueDate)} />
                        <DetailRow label="Expiry Date" value={formatDate((item as OfficialDocument).expiryDate)} />
                        {(() => {
                            const doc = item as OfficialDocument;
                            if (!doc.wantsReminder || !doc.expiryDate) return null;

                            const reminderText = doc.reminderMonths ? `(${doc.reminderMonths} mo. prior)` : '';
                            let reminderDate = doc.expiryDate || '';
                            if (doc.reminderMonths && doc.reminderMonths > 0 && doc.expiryDate) {
                                try {
                                    const iso = doc.expiryDate.includes('-') ? doc.expiryDate : parseDisplayDate(doc.expiryDate);
                                    if (iso) {
                                        const expiry = new Date(iso + 'T00:00:00Z');
                                        if (!isNaN(expiry.getTime())) {
                                            expiry.setMonth(expiry.getMonth() - doc.reminderMonths);
                                            reminderDate = expiry.toISOString().split('T')[0];
                                        }
                                    }
                                } catch (e) { /* fallback to expiry date */ }
                            }

                            return (
                                <DetailRow label="Reminder">
                                    <div className="flex items-center gap-2">
                                        <input
                                            type="checkbox"
                                            id={`reminder-set-doc-${doc.id}`}
                                            checked={doc.reminderSet || false}
                                            onChange={() => onReminderSetToggle(doc.id)}
                                            className="h-4 w-4 rounded border-gray-600 bg-gray-700 text-sky-500 focus:ring-sky-600 cursor-pointer"
                                            aria-label="Mark reminder as set"
                                        />
                                        {doc.reminderSet ? (
                                            <span className="inline-flex items-center text-xs px-2 py-1 bg-green-500/10 text-green-300 rounded-full cursor-default">
                                                <CalendarIcon /> Added Reminder {reminderText}
                                            </span>
                                        ) : (
                                            <a href={generateGoogleCalendarLink(`Renewal for ${doc.name}`, reminderDate, `Renew document: ${doc.name}`)} target="_blank" rel="noopener noreferrer" className="inline-flex items-center text-xs px-2 py-1 bg-yellow-500/10 text-yellow-300 rounded-full hover:bg-yellow-500/20">
                                                <CalendarIcon /> Add to Calendar
                                            </a>
                                        )}
                                    </div>
                                </DetailRow>
                            );
                        })()}
                        {(item as OfficialDocument).url && <DetailRow label="Document"><a href={(item as OfficialDocument).url!} target="_blank" rel="noopener noreferrer" className="text-sky-400 hover:underline">View Link</a></DetailRow>}
                    </>}
                    {activeTab === 'bankAccounts' && <>
                        <DetailRow label="Bank" value={(item as BankAccount).bankName} />
                        <DetailRow label="Account Type" value={(item as BankAccount).accountType} />
                        <DetailRow label="Account #" value={(item as BankAccount).accountNumber} />
                        <DetailRow label="IFSC Code" value={(item as BankAccount).ifscCode} />
                        <DetailRow label="Customer ID" value={(item as BankAccount).customerId} />
                        <DetailRow label="Branch" value={(item as BankAccount).branchAddress} />
                    </>}
                    {activeTab === 'properties' && <>
                        <DetailRow label="Property" value={(item as Property).name} />
                        <DetailRow label="Type" value={(item as Property).type} />
                        <DetailRow label="Address" value={(item as Property).address} />
                    </>}
                    {activeTab === 'vehicles' && <>
                        <DetailRow label="Vehicle" value={(item as Vehicle).name} />
                        <DetailRow label="Reg. Number" value={(item as Vehicle).registrationNumber} />
                        <DetailRow label="Type" value={(item as Vehicle).type} />
                        <DetailRow label="Chassis #" value={(item as Vehicle).chassisNumber} />
                        <DetailRow label="Engine #" value={(item as Vehicle).engineNumber} />
                    </>}
                    {activeTab === 'policies' && <>
                        <DetailRow label="Policy" value={(item as Policy).policyName} />
                        <DetailRow label="Type" value={(item as Policy).type} />
                        <DetailRow label="Number" value={(item as Policy).policyNumber} />
                        <DetailRow label="Provider" value={(item as Policy).provider} />
                    </>}
                    {activeTab === 'educationRecords' && <>
                        <DetailRow label="Institution" value={(item as EducationRecord).name} />
                        <DetailRow label="Year" value={(item as EducationRecord).year} />
                        <DetailRow label="Rank / Grade" value={(item as EducationRecord).grade} />
                    </>}
                </div>
                {docCount > 0 && <NestedDocsManager docs={(item as any).documents} onDocChange={() => { }} onAddDoc={() => { }} onRemoveDoc={() => { }} isEditing={false} nameSuggestions={[]} onToggleReminderSet={(docIndex) => onNestedReminderSetToggle('documents', docIndex)} />}
                {isEditMode && (
                    <div className="flex justify-end gap-2 mt-4 pt-4 border-t border-sky-900/50">
                        <button onClick={onStartEdit} className="flex items-center gap-2 text-sm font-medium px-4 py-2 rounded-lg bg-sky-500/10 hover:bg-sky-500/20 text-sky-300 transition-colors"><EditIcon /> Edit</button>
                        <button onClick={onRemove} className="flex items-center gap-2 text-sm font-medium px-4 py-2 rounded-lg bg-red-500/10 hover:bg-red-500/20 text-red-400 transition-colors"><TrashIcon /> Delete</button>
                    </div>
                )}
            </div>
        )
    };

    const handleScan = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        setIsScanning(true);
        try {
            const reader = new FileReader();
            reader.onloadend = async () => {
                const base64 = reader.result as string;
                const extractedData = await extractDocumentData(base64, 'official');

                if (extractedData) {
                    if (extractedData.name) onEditingDataChange('name', extractedData.name);
                    if (extractedData.number) onEditingDataChange('number', extractedData.number);
                    if (extractedData.issueDate) onEditingDataChange('issueDate', formatDisplayDate(extractedData.issueDate));
                    if (extractedData.expiryDate) onEditingDataChange('expiryDate', formatDisplayDate(extractedData.expiryDate));
                    if (extractedData.issuePlace) onEditingDataChange('issuingAuthority', extractedData.issuePlace);
                }
                setIsScanning(false);
            };
            reader.readAsDataURL(file);
        } catch (error) {
            console.error("Scanning failed:", error);
            setIsScanning(false);
            alert("Failed to scan document. Please try again or fill manually.");
        }
    };

    const renderEditForm = () => {
        if (!editingData) return null;
        const data = editingData;

        return (
            <div className="space-y-4">
                {activeTab === 'officialDocuments' && (
                    <div className="mb-4">
                        <input
                            type="file"
                            accept="image/*"
                            onChange={handleScan}
                            className="hidden"
                            ref={fileInputRef}
                        />
                        <button
                            type="button"
                            onClick={() => fileInputRef.current?.click()}
                            disabled={isScanning}
                            className="w-full py-2 px-4 bg-sky-500/10 border border-sky-500/30 rounded-lg text-sky-400 hover:bg-sky-500/20 transition-all flex items-center justify-center gap-2 group text-xs font-semibold"
                        >
                            {isScanning ? (
                                <>
                                    <div className="h-3 w-3 border-2 border-sky-400 border-t-transparent rounded-full animate-spin"></div>
                                    <span>Scanning...</span>
                                </>
                            ) : (
                                <>
                                    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
                                    </svg>
                                    <span>Auto-Scan Doc</span>
                                </>
                            )}
                        </button>
                    </div>
                )}
                <form onSubmit={(e) => { e.preventDefault(); onSaveEdit(); }} key={editingData.id} className="space-y-3">
                    <datalist id="issuing-authority-suggestions">{suggestions.issuingAuthorities.map(s => <option key={s} value={s} />)}</datalist>
                    <datalist id="bank-name-suggestions">{suggestions.bankNames.map(s => <option key={s} value={s} />)}</datalist>
                    <datalist id="vehicle-name-suggestions">{suggestions.vehicleNames.map(s => <option key={s} value={s} />)}</datalist>
                    <datalist id="policy-name-suggestions">{suggestions.policyNames.map(s => <option key={s} value={s} />)}</datalist>
                    <datalist id="policy-provider-suggestions">{suggestions.policyProviders.map(s => <option key={s} value={s} />)}</datalist>
                    <datalist id="school-name-suggestions">{suggestions.schoolNames.map(s => <option key={s} value={s} />)}</datalist>

                    {activeTab === 'officialDocuments' && <div>
                        {/* Fix: Added type assertions to access properties on the correct type within the union. */}
                        <FormInput label="Document Name" placeholder="e.g., Indian Passport" value={(data as OfficialDocument).name} onChange={(e: any) => onEditingDataChange('name', e.target.value)} />
                        <FormInput label="Document Number" value={(data as OfficialDocument).number || ''} onChange={(e: any) => onEditingDataChange('number', e.target.value)} />
                        <FormInput label="Issuing Authority" placeholder="e.g., Govt. of India" value={(data as OfficialDocument).issuingAuthority || ''} onChange={(e: any) => onEditingDataChange('issuingAuthority', e.target.value)} list="issuing-authority-suggestions" />
                        <FormInput label="Google Drive Link" type="url" value={(data as OfficialDocument).url || ''} onChange={(e: any) => onEditingDataChange('url', e.target.value)} />
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                            <div>
                                <label className="block text-xs text-gray-400 capitalize mb-1">Issue Date</label>
                                <DatePicker
                                    value={(data as OfficialDocument).issueDate || ''}
                                    onChange={(val) => onEditingDataChange('issueDate', val)}
                                    placeholder="dd/mm/yyyy"
                                    className="w-full bg-gray-900/70 border border-sky-800/50 text-white px-3 py-2 rounded-md focus:outline-none focus:ring-1 focus:ring-sky-500 text-sm"
                                />
                            </div>
                            <div>
                                <label className="block text-xs text-gray-400 capitalize mb-1">Expiry Date</label>
                                <DatePicker
                                    value={(data as OfficialDocument).expiryDate || ''}
                                    onChange={(val) => onEditingDataChange('expiryDate', val)}
                                    placeholder="dd/mm/yyyy"
                                    className="w-full bg-gray-900/70 border border-sky-800/50 text-white px-3 py-2 rounded-md focus:outline-none focus:ring-1 focus:ring-sky-500 text-sm"
                                />
                            </div>
                        </div>
                        <ReminderSection
                            item={data as OfficialDocument}
                            onDataChange={onEditingDataChange}
                            idPrefix={`official_${data.id}`}
                        />
                    </div>}

                    {activeTab === 'bankAccounts' && <div className="space-y-3">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                            <FormInput label="Bank Name" value={(data as BankAccount).bankName} onChange={(e: any) => onEditingDataChange('bankName', e.target.value)} list="bank-name-suggestions" />
                            <FormSelect label="Account Type" value={(data as BankAccount).accountType || 'Savings'} onChange={(e: any) => onEditingDataChange('accountType', e.target.value)}>
                                <option>Savings</option><option>NRE</option><option>NRO</option><option>Other</option>
                            </FormSelect>
                            <FormInput label="Account Number" value={(data as BankAccount).accountNumber || ''} onChange={(e: any) => onEditingDataChange('accountNumber', e.target.value)} />
                            <FormInput label="IFSC Code" value={(data as BankAccount).ifscCode || ''} onChange={(e: any) => onEditingDataChange('ifscCode', e.target.value)} />
                            <FormInput label="Customer ID" value={(data as BankAccount).customerId || ''} onChange={(e: any) => onEditingDataChange('customerId', e.target.value)} />
                        </div>
                        <FormInput label="Branch Address" value={(data as BankAccount).branchAddress || ''} onChange={(e: any) => onEditingDataChange('branchAddress', e.target.value)} />
                        <NestedDocsManager docs={(data as BankAccount).documents || []} onDocChange={(index, field, value) => onNestedDocChange('documents', index, field, value)} onAddDoc={() => onAddNestedDoc('documents')} onRemoveDoc={(index) => onRemoveNestedDoc('documents', index)} isEditing={true} nameSuggestions={COMMON_LINKED_DOCUMENT_NAMES} />
                    </div>}

                    {activeTab === 'properties' && <div className="space-y-3">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                            <FormInput label="Property Name" value={(data as Property).name} onChange={(e: any) => onEditingDataChange('name', e.target.value)} />
                            <FormSelect label="Type" value={(data as Property).type} onChange={(e: any) => onEditingDataChange('type', e.target.value)}>
                                <option>House</option><option>Apartment</option><option>Land</option>
                            </FormSelect>
                        </div>
                        <FormInput label="Address" value={(data as Property).address} onChange={(e: any) => onEditingDataChange('address', e.target.value)} />
                        <NestedDocsManager docs={(data as Property).documents || []} onDocChange={(index, field, value) => onNestedDocChange('documents', index, field, value)} onAddDoc={() => onAddNestedDoc('documents')} onRemoveDoc={(index) => onRemoveNestedDoc('documents', index)} isEditing={true} nameSuggestions={COMMON_LINKED_DOCUMENT_NAMES} />
                    </div>}

                    {activeTab === 'vehicles' && <div className="space-y-3">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                            <FormInput label="Vehicle Name" value={(data as Vehicle).name || ''} onChange={(e: any) => onEditingDataChange('name', e.target.value)} list="vehicle-name-suggestions" />
                            <FormSelect label="Type" value={(data as Vehicle).type || 'Car'} onChange={(e: any) => onEditingDataChange('type', e.target.value)}>
                                <option>Car</option><option>Bike</option>
                            </FormSelect>
                        </div>
                        <FormInput label="Registration Number" value={(data as Vehicle).registrationNumber || ''} onChange={(e: any) => onEditingDataChange('registrationNumber', e.target.value)} />
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                            <FormInput label="Chassis Number" value={(data as Vehicle).chassisNumber || ''} onChange={(e: any) => onEditingDataChange('chassisNumber', e.target.value)} />
                            <FormInput label="Engine Number" value={(data as Vehicle).engineNumber || ''} onChange={(e: any) => onEditingDataChange('engineNumber', e.target.value)} />
                        </div>
                        <NestedDocsManager docs={(data as Vehicle).documents || []} onDocChange={(index, field, value) => onNestedDocChange('documents', index, field, value)} onAddDoc={() => onAddNestedDoc('documents')} onRemoveDoc={(index) => onRemoveNestedDoc('documents', index)} isEditing={true} nameSuggestions={COMMON_LINKED_DOCUMENT_NAMES} />
                    </div>}

                    {activeTab === 'policies' && <div className="space-y-3">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                            <FormInput label="Policy Name" value={(data as Policy).policyName} onChange={(e: any) => onEditingDataChange('policyName', e.target.value)} list="policy-name-suggestions" />
                            <FormSelect label="Type" value={(data as Policy).type} onChange={(e: any) => onEditingDataChange('type', e.target.value)}>
                                <option>Life</option><option>Health</option><option>Investment</option><option>Vehicle</option><option>Other</option>
                            </FormSelect>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                            <FormInput label="Policy Number" value={(data as Policy).policyNumber || ''} onChange={(e: any) => onEditingDataChange('policyNumber', e.target.value)} />
                            <FormInput label="Provider" value={(data as Policy).provider || ''} onChange={(e: any) => onEditingDataChange('provider', e.target.value)} list="policy-provider-suggestions" />
                        </div>
                        <NestedDocsManager docs={(data as Policy).documents || []} onDocChange={(index, field, value) => onNestedDocChange('documents', index, field, value)} onAddDoc={() => onAddNestedDoc('documents')} onRemoveDoc={(index) => onRemoveNestedDoc('documents', index)} isEditing={true} nameSuggestions={COMMON_LINKED_DOCUMENT_NAMES} />
                    </div>}

                    {activeTab === 'educationRecords' && <div className="space-y-3">
                        <FormInput label="Institution Name" placeholder="e.g., Sathyabama University" value={(data as EducationRecord).name} onChange={(e: any) => onEditingDataChange('name', e.target.value)} list="school-name-suggestions" />
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                            <FormInput label="Year" placeholder="e.g., 2005-2009" value={(data as EducationRecord).year} onChange={(e: any) => onEditingDataChange('year', e.target.value)} />
                            <FormInput label="Rank / Grade" placeholder="e.g., Distinction" value={(data as EducationRecord).grade} onChange={(e: any) => onEditingDataChange('grade', e.target.value)} />
                        </div>
                        <NestedDocsManager docs={(data as EducationRecord).documents || []} onDocChange={(index, field, value) => onNestedDocChange('documents', index, field, value)} onAddDoc={() => onAddNestedDoc('documents')} onRemoveDoc={(index) => onRemoveNestedDoc('documents', index)} isEditing={true} nameSuggestions={COMMON_LINKED_DOCUMENT_NAMES} />
                    </div>}

                    <div className="flex justify-end gap-2 mt-4 pt-4 border-t border-sky-900/50">
                        <button type="button" onClick={onCancelEdit} className="text-sm font-medium px-4 py-2 rounded-lg bg-gray-700 hover:bg-gray-600 text-gray-300 transition-colors">Cancel</button>
                        <button type="submit" className="text-sm font-medium px-4 py-2 rounded-lg bg-sky-500 hover:bg-sky-600 text-white transition-colors">Save Changes</button>
                    </div>
                </form>
            </div>
        )
    };

    return (
        <div className="bg-gray-800/50 rounded-lg border border-sky-900/50 transition-all duration-300">
            <button onClick={onToggleExpand} className="w-full p-3 text-left flex justify-between items-center group">
                <div className="flex items-center gap-4 flex-grow mr-4">{renderSummary()}</div>
                <ChevronDownIcon className={`transition-transform duration-300 shrink-0 text-gray-400 group-hover:text-white ${isExpanded ? 'rotate-180' : ''}`} />
            </button>
            <div className={`transition-all duration-500 ease-in-out grid ${isExpanded ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'}`}>
                <div className="overflow-hidden">
                    <div className="p-4 border-t border-sky-900/50">
                        {isEditing ? renderEditForm() : renderDetails()}
                    </div>
                </div>
            </div>
        </div>
    );
});


// --- Main Modal ---
const DocumentManagerModal: React.FC<DocumentManagerModalProps> = ({ isOpen, onClose, member, onSave, isEditMode }) => {
    const [activeTab, setActiveTab] = useState<TabKey>('officialDocuments');
    const [localMember, setLocalMember] = useState<FamilyMember>(member);
    const [isSaving, setIsSaving] = useState(false);
    const [expandedItemId, setExpandedItemId] = useState<string | null>(null);
    const [editingItem, setEditingItem] = useState<Item | null>(null);
    const [searchQuery, setSearchQuery] = useState('');
    const [suggestions, setSuggestions] = useState<Suggestions>({
        bankNames: [], vehicleNames: [], issuingAuthorities: [], policyProviders: [], policyNames: [], schoolNames: [],
    });

    useEffect(() => {
        const fetchSuggestions = async () => {
            if (isOpen) {
                const fetchedSuggestions = await getSuggestions();
                setSuggestions(fetchedSuggestions);
            }
        };
        fetchSuggestions();
    }, [isOpen]);


    useEffect(() => {
        if (isOpen) {
            setLocalMember(JSON.parse(JSON.stringify(member)));
        }
    }, [isOpen, member]);

    useEffect(() => {
        if (activeTab) {
            setExpandedItemId(null);
            setEditingItem(null);
        }
    }, [activeTab]);

    const handleFinalSave = async () => {
        setIsSaving(true);
        try {
            const finalMemberData = { ...localMember };

            const newSuggestions: Partial<Suggestions> = {
                bankNames: [], vehicleNames: [], issuingAuthorities: [], policyProviders: [], policyNames: [], schoolNames: [],
            };

            const collectNewSuggestion = (newValue: string | undefined, existing: string[], target: string[]) => {
                if (newValue && !existing.includes(newValue) && !target.includes(newValue)) {
                    target.push(newValue);
                }
            };

            // Finalize IDs and collect new suggestions
            // AND Parse dates back to ISO
            TABS.forEach(tab => {
                const category = tab.key;
                if (Array.isArray(finalMemberData[category])) {
                    // Fix: Added 'as any' to resolve complex type assignment error between Item[] and specific document array types.
                    finalMemberData[category] = (finalMemberData[category] as Item[]).map((item: Item) => {
                        const finalItem = { ...item } as any;

                        // Parse root level dates
                        const toISO = (val: any) => (typeof val === 'string' && val.includes('-')) ? val : parseDisplayDate(val);

                        if (finalItem.issueDate) finalItem.issueDate = toISO(finalItem.issueDate);
                        if (finalItem.expiryDate) finalItem.expiryDate = toISO(finalItem.expiryDate);

                        if (item.id.startsWith('new_')) {
                            finalItem.id = `${category}_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
                        }
                        if ('documents' in finalItem && Array.isArray(finalItem.documents)) {
                            finalItem.documents = (finalItem.documents as LinkedDocument[]).map(doc => {
                                const finalDoc = { ...doc };
                                if (finalDoc.issueDate) finalDoc.issueDate = toISO(finalDoc.issueDate);
                                if (finalDoc.expiryDate) finalDoc.expiryDate = toISO(finalDoc.expiryDate);

                                if (doc.id.startsWith('new_')) {
                                    finalDoc.id = `doc_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
                                }
                                return finalDoc;
                            });
                        }
                        // Collect suggestions
                        if (category === 'bankAccounts') collectNewSuggestion((item as BankAccount).bankName, suggestions.bankNames, newSuggestions.bankNames!);
                        if (category === 'vehicles') collectNewSuggestion((item as Vehicle).name, suggestions.vehicleNames, newSuggestions.vehicleNames!);
                        if (category === 'officialDocuments') collectNewSuggestion((item as OfficialDocument).issuingAuthority, suggestions.issuingAuthorities, newSuggestions.issuingAuthorities!);
                        if (category === 'policies') {
                            collectNewSuggestion((item as Policy).provider, suggestions.policyProviders, newSuggestions.policyProviders!);
                            collectNewSuggestion((item as Policy).policyName, suggestions.policyNames, newSuggestions.policyNames!);
                        }
                        if (category === 'educationRecords') collectNewSuggestion((item as EducationRecord).name, suggestions.schoolNames, newSuggestions.schoolNames!);
                        return finalItem;
                    }) as any;
                }
            });

            // Fire and forget suggestion update
            if (Object.values(newSuggestions).some(arr => arr!.length > 0)) {
                updateSuggestions(newSuggestions);
            }

            await onSave(finalMemberData);
        } finally {
            setIsSaving(false);
        }
    };

    const handleToggleExpand = (itemId: string) => {
        setExpandedItemId(prevId => (prevId === itemId ? null : itemId));
        setEditingItem(null);
    };

    const handleStartEdit = (item: Item) => {
        setEditingItem(JSON.parse(JSON.stringify(item)));
        setExpandedItemId(item.id);
    };

    const handleCancelEdit = () => {
        if (editingItem?.id.startsWith('new_')) {
            handleRemoveItem(editingItem.id, true);
        }
        setEditingItem(null);
    };

    const handleSaveEdit = () => {
        if (!editingItem) return;
        setLocalMember(prev => ({
            ...prev,
            [activeTab]: (prev[activeTab] || []).map((item: Item) => item.id === editingItem.id ? editingItem : item)
        }));
        setEditingItem(null);
    };

    const handleRemoveItem = (id: string, skipConfirm = false) => {
        const confirm = skipConfirm || window.confirm('Are you sure you want to remove this item? This action cannot be undone until you save.');
        if (confirm) {
            setLocalMember(prev => ({ ...prev, [activeTab]: (prev[activeTab] || []).filter((item: Item) => item.id !== id) }));
            if (expandedItemId === id) setExpandedItemId(null);
            if (editingItem?.id === id) setEditingItem(null);
        }
    };

    const handleAddNew = () => {
        let newItem: Item;
        const baseItem = { id: `new_item_${Date.now()}` };
        switch (activeTab) {
            case 'officialDocuments': newItem = { ...baseItem, name: '', wantsReminder: false, reminderMonths: 1, reminderSet: false }; break;
            case 'bankAccounts': newItem = { ...baseItem, bankName: '', accountType: 'Savings', documents: [] }; break;
            case 'properties': newItem = { ...baseItem, name: '', address: '', type: 'House', documents: [] }; break;
            case 'vehicles': newItem = { ...baseItem, name: '', registrationNumber: '', type: 'Car', chassisNumber: '', engineNumber: '', documents: [] }; break;
            case 'policies': newItem = { ...baseItem, policyName: '', type: 'Life', documents: [] }; break;
            case 'educationRecords': newItem = { ...baseItem, name: '', year: '', grade: '', documents: [] }; break;
            default: return;
        }
        setLocalMember(prev => ({ ...prev, [activeTab]: [...(prev[activeTab] || []), newItem] }));
        handleStartEdit(newItem);
    };

    const handleNestedDocChange = (docCat: DocCategory, docIndex: number, field: string, value: any) => {
        if (!editingItem) return;
        const currentDocs = (editingItem as any)[docCat] || [];
        const updatedDocs = [...currentDocs];
        updatedDocs[docIndex] = { ...updatedDocs[docIndex], [field]: value };
        setEditingItem(prev => prev ? { ...prev, [docCat]: updatedDocs } : null);
    };

    const handleAddNestedDoc = (docCat: DocCategory) => {
        if (!editingItem) return;
        const newDoc: LinkedDocument = { id: `new_doc_${Date.now()}`, name: '', wantsReminder: false, reminderMonths: 1, reminderSet: false };
        const currentDocs = (editingItem as any)[docCat] || [];
        setEditingItem(prev => prev ? { ...prev, [docCat]: [...currentDocs, newDoc] } : null);
    };

    const handleRemoveNestedDoc = (docCat: DocCategory, docIndex: number) => {
        if (!editingItem) return;
        const currentDocs = (editingItem as any)[docCat] || [];
        setEditingItem(prev => prev ? { ...prev, [docCat]: currentDocs.filter((_: any, i: number) => i !== docIndex) } : null);
    };

    const handleReminderSetToggle = (itemId: string) => {
        setLocalMember(prev => ({
            ...prev,
            [activeTab]: (prev[activeTab] || []).map((item: Item) =>
                item.id === itemId ? { ...item, reminderSet: !(item as OfficialDocument).reminderSet } : item
            )
        }));
    };

    const handleNestedReminderSetToggle = (itemId: string, docCat: DocCategory, docIndex: number) => {
        setLocalMember(prev => {
            const newMemberState = JSON.parse(JSON.stringify(prev));
            const items = (newMemberState[activeTab] || []) as Item[];
            const itemIndex = items.findIndex(i => i.id === itemId);

            if (itemIndex > -1) {
                const item = items[itemIndex] as any;
                const docs = (item[docCat] || []) as LinkedDocument[];
                if (docIndex < docs.length) {
                    const doc = docs[docIndex];
                    docs[docIndex] = { ...doc, reminderSet: !doc.reminderSet };
                    item[docCat] = docs;
                    items[itemIndex] = item;
                    newMemberState[activeTab] = items;
                }
            }
            return newMemberState;
        });
    };

    const renderListView = () => {
        const items = localMember[activeTab] || [];
        const filteredItems = items.filter((item: any) => {
            if (!searchQuery.trim()) return true;
            const query = searchQuery.toLowerCase();
            const searchStr = [
                item.name,
                item.number,
                item.bankName,
                item.policyName,
                item.registrationNumber,
                item.policyNumber,
                item.accountNumber,
                // Also search inside linked documents
                ...(item.documents || []).map((d: any) => d.name),
                ...(item.documents || []).map((d: any) => d.number),
            ].filter(Boolean).join(' ').toLowerCase();
            return searchStr.includes(query);
        });

        return (
            <div className="space-y-3">
                {isEditMode && (
                    <button type="button" onClick={handleAddNew} className="w-full text-sm font-semibold py-2 px-4 rounded-lg bg-sky-500/10 text-sky-300 hover:bg-sky-500/20 transition-colors">
                        + Add New Entry
                    </button>
                )}
                {filteredItems.length === 0 && (
                    <div className="text-center py-12">
                        <p className="text-gray-500">{searchQuery ? 'No documents match your search.' : 'No documents added in this category yet.'}</p>
                    </div>
                )}
                {filteredItems.map((item: Item) => (
                    <DocumentItem
                        key={item.id}
                        item={item}
                        activeTab={activeTab}
                        isExpanded={expandedItemId === item.id}
                        isEditing={isEditMode && editingItem?.id === item.id}
                        isEditMode={isEditMode}
                        editingData={editingItem}
                        suggestions={suggestions}
                        onToggleExpand={() => handleToggleExpand(item.id)}
                        onStartEdit={() => handleStartEdit(item)}
                        onCancelEdit={handleCancelEdit}
                        onSaveEdit={handleSaveEdit}
                        onRemove={() => handleRemoveItem(item.id)}
                        onEditingDataChange={(field, value) => {
                            setEditingItem(prev => prev ? { ...prev, [field]: value } : null);
                        }}
                        onNestedDocChange={handleNestedDocChange}
                        onAddNestedDoc={handleAddNestedDoc}
                        onRemoveNestedDoc={handleRemoveNestedDoc}
                        onReminderSetToggle={handleReminderSetToggle}
                        onNestedReminderSetToggle={(docCat, docIndex) => handleNestedReminderSetToggle(item.id, docCat, docIndex)}
                    />
                ))}
            </div>
        );
    }

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-[60] p-4" onClick={onClose}>
            <style>{`
                .hide-scrollbar::-webkit-scrollbar { display: none; }
                .hide-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
            `}</style>
            <div className="bg-black/80 backdrop-blur-md rounded-2xl border border-sky-800/50 glow-border w-full max-w-3xl h-[90vh] flex flex-col" onClick={e => e.stopPropagation()}>
                <header className="p-4 border-b border-sky-900/50 flex justify-between items-center shrink-0">
                    <div>
                        <h2 className="text-xl font-bold text-white">Document Vault</h2>
                        <p className="text-sm text-gray-400">Managing documents for: {member.name}</p>
                    </div>
                    <button onClick={onClose} className="p-2 rounded-full text-gray-400 hover:bg-gray-700 hover:text-white transition-colors"><CloseIcon /></button>
                </header>

                <div className="flex flex-col md:flex-row flex-grow overflow-hidden">
                    {/* Responsive Navigation */}
                    <nav className="w-full md:w-48 border-b md:border-b-0 md:border-r border-sky-900/50 p-2 shrink-0 md:shrink-0 overflow-hidden">
                        <div className="mb-4 px-1 hidden md:block">
                            <div className="relative">
                                <input
                                    type="text"
                                    placeholder="Search..."
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                    className="w-full bg-gray-900/50 border border-sky-800/30 rounded-md py-1.5 pl-8 pr-2 text-xs text-white focus:outline-none focus:ring-1 focus:ring-sky-500 transition-all"
                                />
                                <div className="absolute left-2.5 top-2 text-gray-500 pointer-events-none">
                                    <SearchIcon />
                                </div>
                            </div>
                        </div>
                        <ul className="flex flex-row md:flex-col md:space-y-1 space-x-1 md:space-x-0 overflow-x-auto whitespace-nowrap hide-scrollbar">
                            {TABS.map(tab => (
                                <li key={tab.key} className="shrink-0">
                                    <button
                                        onClick={() => setActiveTab(tab.key)}
                                        className={`w-full flex items-center gap-3 px-3 py-2 text-sm font-medium rounded-md text-left transition-colors ${activeTab === tab.key ? 'bg-sky-500/20 text-sky-300' : 'text-gray-300 hover:bg-gray-700/50'}`}
                                    >
                                        {tab.icon}
                                        <span>{tab.name}</span>
                                    </button>
                                </li>
                            ))}
                        </ul>
                    </nav>

                    <main className="flex-grow p-4 overflow-y-auto">
                        {renderListView()}
                    </main>
                </div>

                <footer className="p-4 border-t border-sky-900/50 flex justify-end gap-4 shrink-0 bg-black/50">
                    <button type="button" onClick={onClose} className="px-4 py-2 rounded-lg text-gray-300 bg-gray-700 hover:bg-gray-600 transition-colors">Close</button>
                    {isEditMode && (
                        <button type="button" onClick={handleFinalSave} disabled={isSaving} className="px-4 py-2 rounded-lg text-white bg-sky-500 hover:bg-sky-600 transition-colors font-semibold disabled:opacity-50">
                            {isSaving ? 'Saving...' : 'Save All Changes'}
                        </button>
                    )}
                </footer>
            </div>
        </div>
    );
};

export default DocumentManagerModal;
