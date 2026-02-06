
import React, { useState, useEffect, useMemo } from 'react';
import Section from './Section';
import { useAuth } from '../contexts/AuthContext';
import { useEditMode } from '../contexts/EditModeContext';
import { firestore } from '../services/firebase';
import type { Certificate } from '../types';
import { COMMON_CERTIFICATE_NAMES } from '../constants';
import ConfirmationModal from './ConfirmationModal';
import { generateGoogleCalendarLink, formatDisplayDate, parseDisplayDate, autoMaskDate } from '../utils';
import DatePicker from './DatePicker';
import { extractDocumentData } from '../services/geminiService';

const EditIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.5L16.732 3.732z" /></svg>;
const DeleteIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>;
const ViewDocIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" /></svg>;
const CalendarIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-1.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>;


interface CertificateFormModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSave: (certificateData: Omit<Certificate, 'id'>) => void;
    certificate: Certificate | null;
    nameSuggestions: string[];
    instituteSuggestions: string[];
}

const initialFormData: Omit<Certificate, 'id'> = {
    name: '',
    institute: '',
    number: '',
    issueDate: '',
    expiryDate: '',
    documentUrl: '',
    wantsReminder: false,
    reminderMonths: 1,
    reminderSet: false,
};

const CertificateFormModal: React.FC<CertificateFormModalProps> = ({ isOpen, onClose, onSave, certificate, nameSuggestions, instituteSuggestions }) => {
    const [formData, setFormData] = useState<Partial<Omit<Certificate, 'id'>>>(initialFormData);
    const [errors, setErrors] = useState<Partial<Record<keyof Omit<Certificate, 'id'>, string>>>({});
    const [isScanning, setIsScanning] = useState(false);
    const fileInputRef = React.useRef<HTMLInputElement>(null);

    const calculatedReminderDate = useMemo(() => {
        const months = Number(formData.reminderMonths);
        if (!formData.wantsReminder || !formData.expiryDate || !months || months < 1) {
            return null;
        }
        try {
            const expiry = new Date(formData.expiryDate + 'T00:00:00Z');
            expiry.setMonth(expiry.getMonth() - months);
            return expiry;
        } catch (e) {
            return null;
        }
    }, [formData.wantsReminder, formData.expiryDate, formData.reminderMonths]);

    useEffect(() => {
        if (isOpen) {
            if (certificate) {
                const { id, ...certData } = certificate;
                setFormData({ ...initialFormData, ...certData });
            } else {
                setFormData(initialFormData);
            }
            setErrors({});
        }
    }, [isOpen, certificate]);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        let { name, value, type, checked } = e.target;

        if (name === 'reminderMonths') {
            const numVal = parseInt(value, 10);
            setFormData(prev => ({ ...prev, reminderMonths: isNaN(numVal) ? undefined : numVal }));
        } else {
            if (['issueDate', 'expiryDate'].includes(name)) {
                value = autoMaskDate(value);
            }
            setFormData(prev => ({
                ...prev,
                [name]: type === 'checkbox' ? checked : value
            }));
        }
    };

    const validateForm = (): boolean => {
        const newErrors: Partial<Record<keyof Omit<Certificate, 'id'>, string>> = {};
        let isValid = true;

        if (!formData.name) {
            newErrors.name = 'Certificate name is required';
            isValid = false;
        }
        if (!formData.institute) {
            newErrors.institute = 'Institute is required';
            isValid = false;
        }
        if (!formData.number) {
            newErrors.number = 'Certificate number is required';
            isValid = false;
        }
        if (!formData.issueDate) {
            newErrors.issueDate = 'Issue date is required';
            isValid = false;
        }
        if (formData.wantsReminder) {
            if (!formData.expiryDate) {
                newErrors.expiryDate = 'Expiry date is required to set a reminder.';
                isValid = false;
            }
            const months = Number(formData.reminderMonths);
            if (!months || months < 1) {
                newErrors.reminderMonths = 'Please enter a valid number of months (1 or more).';
                isValid = false;
            }
            if (calculatedReminderDate && calculatedReminderDate < new Date()) {
                newErrors.reminderMonths = 'The calculated reminder date is in the past.';
                isValid = false;
            }
        }

        setErrors(newErrors);
        return isValid;
    };

    const handleScan = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        setIsScanning(true);
        try {
            const reader = new FileReader();
            reader.onloadend = async () => {
                const base64 = reader.result as string;
                const extractedData = await extractDocumentData(base64, 'certificate');

                if (extractedData) {
                    setFormData(prev => ({
                        ...prev,
                        name: extractedData.name || prev.name,
                        number: extractedData.number || prev.number,
                        issueDate: extractedData.issueDate ? formatDisplayDate(extractedData.issueDate) : prev.issueDate,
                        expiryDate: extractedData.expiryDate ? formatDisplayDate(extractedData.expiryDate) : prev.expiryDate,
                        institute: extractedData.institute || prev.institute,
                    }));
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

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (validateForm()) {
            const dataToSave = { ...formData };
            if (dataToSave.issueDate) dataToSave.issueDate = parseDisplayDate(dataToSave.issueDate);
            if (dataToSave.expiryDate) dataToSave.expiryDate = parseDisplayDate(dataToSave.expiryDate);
            onSave(dataToSave as Omit<Certificate, 'id'>);
        }
    };

    if (!isOpen) return null;

    const formFields: { key: keyof typeof initialFormData; label: string; type: string }[] = [
        { key: 'number', label: 'Number', type: 'text' },
        { key: 'issueDate', label: 'Date of Issue', type: 'date' },
        { key: 'expiryDate', label: 'Expiry Date (Optional)', type: 'date' },
    ];


    return (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4" onClick={onClose}>
            <div
                className="bg-black/80 backdrop-blur-md rounded-2xl p-6 md:p-8 border border-sky-800/50 glow-border w-full max-w-lg max-h-[90vh] overflow-y-auto"
                onClick={e => e.stopPropagation()}
            >
                <h2 className="text-2xl font-bold text-white mb-6">{certificate ? 'Edit Certificate' : 'Add New Certificate'}</h2>
                <div className="mb-6">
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
                        className="w-full py-3 px-4 bg-sky-500/20 border border-sky-500/50 rounded-xl text-sky-300 hover:bg-sky-500/30 transition-all flex items-center justify-center gap-2 group relative overflow-hidden"
                    >
                        {isScanning ? (
                            <>
                                <div className="h-4 w-4 border-2 border-sky-300 border-t-transparent rounded-full animate-spin"></div>
                                <span>Scanning Document...</span>
                            </>
                        ) : (
                            <>
                                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 group-hover:scale-110 transition-transform" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
                                </svg>
                                <span>Auto-Scan Document</span>
                            </>
                        )}
                        <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent -translate-x-full group-hover:animate-shimmer"></div>
                    </button>
                    <p className="text-[10px] text-gray-500 mt-2 text-center">AI will automatically fill the fields below from your certificate photo.</p>
                </div>
                <form onSubmit={handleSubmit} className="space-y-4">
                    <div>
                        <label htmlFor="name" className="block text-sm font-medium text-gray-300 mb-1">
                            Certificate Name
                        </label>
                        <input
                            type="text"
                            id="name"
                            name="name"
                            value={formData.name || ''}
                            onChange={handleChange}
                            className={`w-full bg-gray-800/50 border ${errors.name ? 'border-red-500' : 'border-sky-800/50'} text-white px-3 py-2 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500`}
                            list="certificate-name-suggestions"
                            autoComplete="off"
                        />
                        <datalist id="certificate-name-suggestions">
                            {nameSuggestions.map((name) => <option key={name} value={name} />)}
                        </datalist>
                        {errors.name && <p className="text-red-500 text-xs mt-1">{errors.name}</p>}
                    </div>

                    <div>
                        <label htmlFor="institute" className="block text-sm font-medium text-gray-300 mb-1">
                            Institute
                        </label>
                        <input
                            type="text"
                            id="institute"
                            name="institute"
                            value={formData.institute || ''}
                            onChange={handleChange}
                            className={`w-full bg-gray-800/50 border ${errors.institute ? 'border-red-500' : 'border-sky-800/50'} text-white px-3 py-2 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500`}
                            list="institute-suggestions"
                            autoComplete="off"
                        />
                        <datalist id="institute-suggestions">
                            {instituteSuggestions.map((name) => <option key={name} value={name} />)}
                        </datalist>
                        {errors.institute && <p className="text-red-500 text-xs mt-1">{errors.institute}</p>}
                    </div>

                    {formFields.map(({ key, label, type }) => (
                        <div key={key}>
                            <label htmlFor={key} className="block text-sm font-medium text-gray-300 mb-1">{label}</label>
                            {type === 'date' ? (
                                <DatePicker
                                    id={key}
                                    name={key}
                                    value={formData[key as keyof typeof formData] ? String(formData[key as keyof typeof formData]) : ''}
                                    onChange={(val) => setFormData(prev => ({ ...prev, [key]: val }))}
                                    placeholder="dd/mm/yyyy"
                                    className={`w-full bg-gray-800/50 border ${errors[key as keyof typeof errors] ? 'border-red-500' : 'border-sky-800/50'} text-white px-3 py-2 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500`}
                                />
                            ) : (
                                <input
                                    type={type}
                                    id={key}
                                    name={key}
                                    value={formData[key as keyof typeof formData] ? String(formData[key as keyof typeof formData]) : ''}
                                    onChange={handleChange}
                                    className={`w-full bg-gray-800/50 border ${errors[key as keyof typeof errors] ? 'border-red-500' : 'border-sky-800/50'} text-white px-3 py-2 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500`}
                                />
                            )}
                            {errors[key as keyof typeof errors] && <p className="text-red-500 text-xs mt-1">{errors[key as keyof typeof errors]}</p>}
                        </div>
                    ))}

                    <div>
                        <label htmlFor="documentUrl" className="block text-sm font-medium text-gray-300 mb-1">
                            Document URL (Optional)
                        </label>
                        <input
                            type="url"
                            id="documentUrl"
                            name="documentUrl"
                            value={formData.documentUrl || ''}
                            onChange={handleChange}
                            className="w-full bg-gray-800/50 border border-sky-800/50 text-white px-3 py-2 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500"
                        />
                        <p className="text-xs text-gray-500 mt-1">Paste a link to the document (e.g., Google Drive).</p>
                    </div>

                    <div className="border-t border-sky-800/50 pt-4 mt-2 space-y-4">
                        <div className="flex items-center">
                            <input
                                type="checkbox"
                                id="wantsReminder"
                                name="wantsReminder"
                                checked={formData.wantsReminder || false}
                                onChange={handleChange}
                                className="h-4 w-4 rounded border-gray-600 bg-gray-700 text-sky-500 focus:ring-sky-600"
                            />
                            <label htmlFor="wantsReminder" className="ml-3 block text-sm font-medium text-gray-300">
                                Set Expiry Reminder
                            </label>
                        </div>
                        {formData.wantsReminder && (
                            <div>
                                <label htmlFor="reminderMonths" className="block text-sm font-medium text-gray-300 mb-1">
                                    Remind me months before expiry
                                </label>
                                <input
                                    type="number"
                                    id="reminderMonths"
                                    name="reminderMonths"
                                    // Fix: Use nullish coalescing operator '??' to handle undefined values correctly for the input's value prop. This ensures the value is either a number or an empty string, satisfying the type requirements.
                                    value={formData.reminderMonths ?? ''}
                                    onChange={handleChange}
                                    min="1"
                                    className={`w-full bg-gray-800/50 border ${errors.reminderMonths ? 'border-red-500' : 'border-sky-800/50'} text-white px-3 py-2 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500`}
                                />
                                {errors.reminderMonths && <p className="text-red-500 text-xs mt-1">{errors.reminderMonths}</p>}
                                {calculatedReminderDate && !errors.reminderMonths && (
                                    <p className="text-xs text-sky-400 mt-1">
                                        Reminder on: {calculatedReminderDate.toLocaleDateString('en-GB')}
                                    </p>
                                )}
                            </div>
                        )}
                    </div>


                    <div className="flex justify-end gap-4 pt-4">
                        <button type="button" onClick={onClose} className="px-4 py-2 rounded-lg text-gray-300 bg-gray-700 hover:bg-gray-600 transition-colors">
                            Cancel
                        </button>
                        <button type="submit" className="px-4 py-2 rounded-lg text-white bg-sky-500 hover:bg-sky-600 transition-colors font-semibold">
                            Save Certificate
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

const calculateRemainingTime = (expiryDateString?: string): { text: string; isPast: boolean } | null => {
    if (!expiryDateString) return null;

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const parts = expiryDateString.split('-').map(p => parseInt(p, 10));
    const expiryDate = new Date(parts[0], parts[1] - 1, parts[2]);

    if (expiryDate < today) {
        return { text: "Expired", isPast: true };
    }

    let monthDiff = (expiryDate.getFullYear() - today.getFullYear()) * 12;
    monthDiff -= today.getMonth();
    monthDiff += expiryDate.getMonth();

    if (expiryDate.getDate() < today.getDate()) {
        monthDiff--;
    }

    if (monthDiff < 0) {
        return { text: "Expired", isPast: true };
    }

    if (monthDiff === 0) {
        const diffDays = Math.round((expiryDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
        if (diffDays === 0) return { text: "Expires today", isPast: false };
        return { text: `${diffDays} ${diffDays > 1 ? 'days' : 'day'} left`, isPast: false };
    }

    const years = Math.floor(monthDiff / 12);
    const months = monthDiff % 12;

    const textParts: string[] = [];
    if (years > 0) {
        textParts.push(`${years} ${years > 1 ? 'yr' : 'yr'}`);
    }
    if (months > 0) {
        textParts.push(`${months} ${months > 1 ? 'mo' : 'mo'}`);
    }

    if (textParts.length === 0 && years > 0) {
        textParts.push(`${years} ${years > 1 ? 'yr' : 'yr'}`);
    } else if (textParts.length === 0) {
        return { text: "Less than a month left", isPast: false };
    }

    return { text: `${textParts.join(', ')} left`, isPast: false };
};

const Certificates: React.FC<{ isPublicView: boolean }> = ({ isPublicView }) => {
    const { user } = useAuth();
    const { isEditMode } = useEditMode();
    const [certificates, setCertificates] = useState<Certificate[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingCertificate, setEditingCertificate] = useState<Certificate | null>(null);
    const [confirmModalState, setConfirmModalState] = useState({ isOpen: false, certificateId: '' });


    useEffect(() => {
        const fetchCertificates = async () => {
            if (!user) {
                const defaultCerts = COMMON_CERTIFICATE_NAMES.slice(0, 6).map((name, index) => ({
                    id: `default-${index}`,
                    name,
                    institute: 'Maritime Training Center',
                    number: `STCW-${Math.floor(100000 + Math.random() * 900000)}`,
                    issueDate: '2022-05-10',
                    expiryDate: '2027-05-09',
                    wantsReminder: true,
                    reminderMonths: 6,
                    reminderSet: index % 2 === 0,
                }));
                setCertificates(defaultCerts);
                setIsLoading(false);
                return;
            }

            try {
                setIsLoading(true);
                const certsCollectionRef = firestore.collection(`users/${user.uid}/certificates`);
                const q = certsCollectionRef.orderBy('issueDate', 'desc');
                const querySnapshot = await q.get();

                const userCertificates = querySnapshot.docs.map(doc => ({
                    id: doc.id,
                    ...doc.data(),
                } as Certificate));

                setCertificates(userCertificates);
            } catch (error) {
                console.error("Error fetching certificates from Firestore:", error);
            } finally {
                setIsLoading(false);
            }
        };

        fetchCertificates();
    }, [user]);

    const nameSuggestions = useMemo(() => {
        const userNames = certificates.map(c => c.name);
        return [...new Set([...COMMON_CERTIFICATE_NAMES, ...userNames])].sort();
    }, [certificates]);

    const instituteSuggestions = useMemo(() => {
        return [...new Set(certificates.map(c => c.institute))].sort();
    }, [certificates]);

    const handleOpenAddModal = () => {
        setEditingCertificate(null);
        setIsModalOpen(true);
    };

    const handleOpenEditModal = (cert: Certificate) => {
        setEditingCertificate(cert);
        setIsModalOpen(true);
    };

    const promptDeleteCertificate = (certificateId: string) => {
        setConfirmModalState({ isOpen: true, certificateId });
    };

    const handleConfirmDelete = async () => {
        if (!user || !confirmModalState.certificateId) return;
        try {
            const certDocRef = firestore.collection(`users/${user.uid}/certificates`).doc(confirmModalState.certificateId);
            await certDocRef.delete();
            setCertificates(prev => prev.filter(c => c.id !== confirmModalState.certificateId));
        } catch (error) {
            console.error("Error deleting document from Firestore: ", error);
            alert("Failed to delete certificate. Please try again.");
        } finally {
            setConfirmModalState({ isOpen: false, certificateId: '' });
        }
    };

    const handleSaveCertificate = async (certificateData: Omit<Certificate, 'id'>) => {
        if (!user) return;

        if (editingCertificate) {
            try {
                const certDocRef = firestore.collection(`users/${user.uid}/certificates`).doc(editingCertificate.id);
                await certDocRef.set(certificateData);
                setCertificates(prev => prev.map(c => c.id === editingCertificate.id ? { ...certificateData, id: c.id } : c));
            } catch (error) {
                console.error("Error updating certificate: ", error);
                alert("Failed to update certificate.");
            }
        } else {
            try {
                const certsCollectionRef = firestore.collection(`users/${user.uid}/certificates`);
                const newDocRef = await certsCollectionRef.add(certificateData);
                const newCertificate = { ...certificateData, id: newDocRef.id };
                setCertificates(prev => [newCertificate, ...prev].sort((a, b) => new Date(b.issueDate).getTime() - new Date(a.issueDate).getTime()));
            } catch (error) {
                console.error("Error adding certificate: ", error);
                alert("Failed to add new certificate.");
            }
        }
        setIsModalOpen(false);
    };

    const handleToggleReminderSet = async (certificateId: string) => {
        if (!user) return;

        const certToUpdate = certificates.find(c => c.id === certificateId);
        if (!certToUpdate) return;

        const newReminderSetState = !certToUpdate.reminderSet;

        setCertificates(prev => prev.map(c =>
            c.id === certificateId ? { ...c, reminderSet: newReminderSetState } : c
        ));

        try {
            const certDocRef = firestore.collection(`users/${user.uid}/certificates`).doc(certificateId);
            await certDocRef.update({ reminderSet: newReminderSetState });
        } catch (error) {
            console.error("Error updating reminder status:", error);
            setCertificates(prev => prev.map(c =>
                c.id === certificateId ? { ...c, reminderSet: !newReminderSetState } : c
            ));
            alert('Failed to save reminder status. Please try again.');
        }
    };

    const formatDate = (dateString?: string) => {
        if (!dateString) return 'N/A';
        return new Date(dateString + 'T00:00:00Z').toLocaleDateString('en-GB', { timeZone: 'UTC' });
    };

    return (
        <Section
            id="certificates"
            tag="Certifications"
            title="Professional Qualifications"
            description="A collection of my key maritime certifications, ensuring compliance and expertise in all operations."
        >
            {user && isEditMode && !isPublicView && (
                <div className="text-center mb-12">
                    <button
                        onClick={handleOpenAddModal}
                        className="inline-flex items-center bg-sky-500 text-white font-semibold px-6 py-3 rounded-lg hover:bg-sky-600 transition-all duration-300 shadow-lg shadow-sky-500/30"
                    >
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" /></svg>
                        Add Certificate
                    </button>
                </div>
            )}

            {isLoading ? (
                <div className="text-center text-gray-400">Loading certificates...</div>
            ) : certificates.length > 0 ? (
                <div className="overflow-x-auto bg-gray-900/50 rounded-xl glow-border p-1 shadow-2xl shadow-sky-900/20">
                    <table className="min-w-full divide-y divide-gray-800">
                        <thead className="bg-gray-800/50">
                            <tr>
                                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-sky-300 uppercase tracking-wider">Certificate</th>
                                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-sky-300 uppercase tracking-wider">Number</th>
                                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-sky-300 uppercase tracking-wider">Dates</th>
                                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-sky-300 uppercase tracking-wider">Status</th>
                                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-sky-300 uppercase tracking-wider">Time Left</th>
                                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-sky-300 uppercase tracking-wider">Reminder</th>
                                {user && isEditMode && !isPublicView && <th scope="col" className="px-6 py-3 text-right text-xs font-medium text-sky-300 uppercase tracking-wider">Actions</th>}
                            </tr>
                        </thead>
                        <tbody className="bg-gray-900/30 divide-y divide-gray-800">
                            {certificates.map(cert => {
                                const today = new Date();
                                today.setHours(0, 0, 0, 0);
                                const expiryDate = cert.expiryDate ? new Date(cert.expiryDate + 'T00:00:00Z') : null;
                                let status = { text: 'Valid', color: 'bg-green-500/20 text-green-300' };

                                if (expiryDate) {
                                    const diffTime = expiryDate.getTime() - today.getTime();
                                    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
                                    if (diffDays < 0) {
                                        status = { text: 'Expired', color: 'bg-red-500/20 text-red-300' };
                                    } else if (diffDays <= 90) {
                                        status = { text: `Expires soon`, color: 'bg-yellow-500/20 text-yellow-300' };
                                    }
                                } else {
                                    status = { text: 'No Expiry', color: 'bg-gray-500/20 text-gray-300' };
                                }

                                const remainingTime = calculateRemainingTime(cert.expiryDate);

                                return (
                                    <tr key={cert.id} className="hover:bg-sky-900/20 transition-colors duration-200">
                                        <td className="px-6 py-4 min-w-[250px]">
                                            <div className="text-sm font-medium text-white line-clamp-3" title={cert.name}>{cert.name}</div>
                                            <div className="text-xs text-gray-400">{cert.institute}</div>
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-sky-400 font-mono">
                                            {cert.number}
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-300">
                                            <div>Issued: {formatDate(cert.issueDate)}</div>
                                            <div>Expires: {formatDate(cert.expiryDate)}</div>
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap">
                                            <span className={`px-2.5 py-0.5 inline-flex text-xs leading-5 font-semibold rounded-full ${status.color}`}>
                                                {status.text}
                                            </span>
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm font-semibold">
                                            {remainingTime ? (
                                                <span className={remainingTime.isPast ? 'text-red-400' : 'text-yellow-400'}>
                                                    {remainingTime.text}
                                                </span>
                                            ) : (
                                                <span className="text-gray-500">-</span>
                                            )}
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm">
                                            {(() => {
                                                if (isPublicView || !cert.wantsReminder || !cert.expiryDate) return <span className="text-gray-500">-</span>;

                                                const reminderText = cert.reminderMonths ? `(${cert.reminderMonths} mo. prior)` : '';
                                                let reminderDate = cert.expiryDate;
                                                if (cert.reminderMonths && cert.reminderMonths > 0) {
                                                    try {
                                                        const expiry = new Date(cert.expiryDate + 'T00:00:00Z');
                                                        expiry.setMonth(expiry.getMonth() - cert.reminderMonths);
                                                        reminderDate = expiry.toISOString().split('T')[0];
                                                    } catch (e) { /* fallback to expiry date */ }
                                                }

                                                return (
                                                    <div className="flex items-center gap-2">
                                                        <input
                                                            type="checkbox"
                                                            id={`reminder-set-${cert.id}`}
                                                            checked={cert.reminderSet || false}
                                                            onChange={() => handleToggleReminderSet(cert.id)}
                                                            className="h-4 w-4 rounded border-gray-600 bg-gray-700 text-sky-500 focus:ring-sky-600 cursor-pointer"
                                                            disabled={!user}
                                                            aria-label="Mark reminder as set"
                                                        />
                                                        {cert.reminderSet ? (
                                                            <span className="inline-flex items-center text-xs px-2.5 py-1.5 bg-green-500/10 text-green-300 rounded-full cursor-default">
                                                                <CalendarIcon /> Added Reminder {reminderText}
                                                            </span>
                                                        ) : (
                                                            <a
                                                                href={generateGoogleCalendarLink(`Certificate Renewal: ${cert.name}`, reminderDate, `Renew certificate: ${cert.name} (No: ${cert.number})`)}
                                                                target="_blank"
                                                                rel="noopener noreferrer"
                                                                className="inline-flex items-center text-xs px-2.5 py-1.5 bg-yellow-500/10 text-yellow-300 rounded-full hover:bg-yellow-500/20 transition-colors"
                                                            >
                                                                <CalendarIcon /> Add to Calendar
                                                            </a>
                                                        )}
                                                    </div>
                                                );
                                            })()}
                                        </td>
                                        {user && isEditMode && !isPublicView && (
                                            <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                                                <div className="flex items-center justify-end gap-2">
                                                    {cert.documentUrl && (
                                                        <a href={cert.documentUrl} target="_blank" rel="noopener noreferrer" className="p-2 rounded-full text-gray-400 hover:bg-sky-500/20 hover:text-sky-300 transition-colors" aria-label="View Document">
                                                            <ViewDocIcon />
                                                        </a>
                                                    )}
                                                    <button onClick={() => handleOpenEditModal(cert)} className="p-2 rounded-full text-gray-400 hover:bg-sky-500/20 hover:text-sky-300 transition-colors" aria-label="Edit Certificate">
                                                        <EditIcon />
                                                    </button>
                                                    <button onClick={() => promptDeleteCertificate(cert.id)} className="p-2 rounded-full text-gray-400 hover:bg-red-500/20 hover:text-red-300 transition-colors" aria-label="Delete Certificate">
                                                        <DeleteIcon />
                                                    </button>
                                                </div>
                                            </td>
                                        )}
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            ) : (
                <div className="text-center text-gray-500 py-10">
                    <p>No certificates found.</p>
                    {user && isEditMode && <p className="mt-2">Click "Add Certificate" to start building your qualifications list.</p>}
                </div>
            )}

            <CertificateFormModal
                isOpen={isModalOpen}
                onClose={() => setIsModalOpen(false)}
                onSave={handleSaveCertificate}
                certificate={editingCertificate}
                nameSuggestions={nameSuggestions}
                instituteSuggestions={instituteSuggestions}
            />
            <ConfirmationModal
                isOpen={confirmModalState.isOpen}
                onClose={() => setConfirmModalState({ isOpen: false, certificateId: '' })}
                onConfirm={handleConfirmDelete}
                title="Confirm Deletion"
                message="Are you sure you want to delete this certificate? This action cannot be undone."
            />
        </Section>
    );
};

export default Certificates;
