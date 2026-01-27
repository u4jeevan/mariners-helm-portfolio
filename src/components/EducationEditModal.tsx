import React, { useState, useEffect } from 'react';
import { useProfile } from '../contexts/ProfileContext';
import type { EducationItem } from '../types';

const TrashIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
    </svg>
);

interface EducationEditModalProps {
    isOpen: boolean;
    onClose: () => void;
}

const EducationEditModal: React.FC<EducationEditModalProps> = ({ isOpen, onClose }) => {
    const { profile, saveProfile } = useProfile();
    const [formData, setFormData] = useState<EducationItem[]>([]);
    const [isSaving, setIsSaving] = useState(false);

    useEffect(() => {
        if (isOpen) {
            // Deep copy to prevent direct mutation of context state
            setFormData(JSON.parse(JSON.stringify(profile.education || [])));
        }
    }, [profile.education, isOpen]);

    const handleItemChange = (id: string, field: keyof Omit<EducationItem, 'id'>, value: string) => {
        setFormData(prev => prev.map(item =>
            item.id === id ? { ...item, [field]: value } : item
        ));
    };

    const handleAddItem = () => {
        const newItem: EducationItem = {
            id: `new_${Date.now()}`,
            year: '',
            degree: '',
            institution: '',
            details: '',
            certificateUrl: '',
        };
        setFormData(prev => [...prev, newItem]);
    };

    const handleRemoveItem = (id: string) => {
        if (window.confirm('Are you sure you want to remove this education entry?')) {
            setFormData(prev => prev.filter(item => item.id !== id));
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsSaving(true);
        try {
            const finalData = formData.map(item => ({
                ...item,
                id: item.id.startsWith('new_') ? `edu_${Date.now()}_${Math.random().toString(36).substring(2, 9)}` : item.id
            }));
            await saveProfile({ ...profile, education: finalData });
            onClose();
        } catch (error) {
            alert('Failed to save education data. Please try again.');
        } finally {
            setIsSaving(false);
        }
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4" onClick={onClose}>
            <div
                className="bg-black/80 backdrop-blur-md rounded-2xl p-6 md:p-8 border border-sky-800/50 glow-border w-full max-w-2xl max-h-[90vh] overflow-y-auto"
                onClick={e => e.stopPropagation()}
            >
                <h2 className="text-2xl font-bold text-white mb-6">Edit Educational Journey</h2>
                <form onSubmit={handleSubmit} className="space-y-4">
                    {formData.map((item, index) => (
                        <div key={item.id} className="bg-gray-800/50 p-4 rounded-lg border border-sky-900/50 space-y-3 relative">
                            <button
                                type="button"
                                onClick={() => handleRemoveItem(item.id)}
                                className="absolute top-3 right-3 text-red-500 hover:text-red-400 p-1 rounded-full hover:bg-red-500/10"
                                aria-label="Remove Entry"
                            >
                                <TrashIcon />
                            </button>
                            <h4 className="font-semibold text-sky-400">Entry #{index + 1}</h4>
                            
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div>
                                    <label className="text-xs text-gray-400">Year (e.g., 2010-2011)</label>
                                    <input type="text" value={item.year} onChange={(e) => handleItemChange(item.id, 'year', e.target.value)} className="w-full bg-gray-900/70 border border-sky-800/50 text-white px-3 py-2 rounded-md focus:outline-none focus:ring-1 focus:ring-sky-500 text-sm" />
                                </div>
                                <div>
                                    <label className="text-xs text-gray-400">Degree / Qualification</label>
                                    <input type="text" value={item.degree} onChange={(e) => handleItemChange(item.id, 'degree', e.target.value)} className="w-full bg-gray-900/70 border border-sky-800/50 text-white px-3 py-2 rounded-md focus:outline-none focus:ring-1 focus:ring-sky-500 text-sm" />
                                </div>
                            </div>
                            
                            <div>
                                <label className="text-xs text-gray-400">Institution</label>
                                <input type="text" value={item.institution} onChange={(e) => handleItemChange(item.id, 'institution', e.target.value)} className="w-full bg-gray-900/70 border border-sky-800/50 text-white px-3 py-2 rounded-md focus:outline-none focus:ring-1 focus:ring-sky-500 text-sm" />
                            </div>
                            <div>
                                <label className="text-xs text-gray-400">Details</label>
                                <textarea value={item.details} onChange={(e) => handleItemChange(item.id, 'details', e.target.value)} rows={2} className="w-full bg-gray-900/70 border border-sky-800/50 text-white px-3 py-2 rounded-md focus:outline-none focus:ring-1 focus:ring-sky-500 text-sm"></textarea>
                            </div>
                             <div>
                                <label className="text-xs text-gray-400">Certificate URL (Google Drive)</label>
                                <input type="url" value={item.certificateUrl} onChange={(e) => handleItemChange(item.id, 'certificateUrl', e.target.value)} className="w-full bg-gray-900/70 border border-sky-800/50 text-white px-3 py-2 rounded-md focus:outline-none focus:ring-1 focus:ring-sky-500 text-sm" placeholder="https://drive.google.com/..." />
                            </div>
                        </div>
                    ))}

                    <button type="button" onClick={handleAddItem} className="w-full text-sm font-semibold py-2 px-4 rounded-lg bg-sky-500/10 text-sky-300 hover:bg-sky-500/20 transition-colors">
                        + Add Another Entry
                    </button>

                    <div className="flex justify-end gap-4 pt-4">
                        <button type="button" onClick={onClose} className="px-4 py-2 rounded-lg text-gray-300 bg-gray-700 hover:bg-gray-600 transition-colors">
                            Cancel
                        </button>
                        <button type="submit" disabled={isSaving} className="px-4 py-2 rounded-lg text-white bg-sky-500 hover:bg-sky-600 transition-colors font-semibold disabled:opacity-50 disabled:cursor-wait">
                            {isSaving ? 'Saving...' : 'Save Changes'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default EducationEditModal;
