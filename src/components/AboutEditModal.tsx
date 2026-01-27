import React, { useState, useEffect } from 'react';
import { useProfile } from '../contexts/ProfileContext';
import type { FamilyMember } from '../types';
import { convertGoogleDriveLink } from '../utils';

const BROKEN_IMAGE_PLACEHOLDER = "data:image/svg+xml,%3csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='%234b5563'%3e%3cpath d='M21 19V5c0-1.1-.9-2-2-2H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2zM8.5 13.5l2.5 3.01L14.5 12l4.5 6H5l3.5-4.5z'/%3e%3c/svg%3e";

interface AboutEditModalProps {
    isOpen: boolean;
    onClose: () => void;
}

interface FormData {
    aboutTitle: string;
    aboutDescription: string;
    avatar: string;
}

const AboutEditModal: React.FC<AboutEditModalProps> = ({ isOpen, onClose }) => {
    const { profile, saveProfile } = useProfile();
    const [formData, setFormData] = useState<FormData>({
        aboutTitle: '',
        aboutDescription: '',
        avatar: '',
    });
    const [isSaving, setIsSaving] = useState(false);

    useEffect(() => {
        if (isOpen) {
            const me = profile.family?.find(m => m.relation.toLowerCase() === 'me');
            setFormData({
                aboutTitle: profile.aboutTitle,
                aboutDescription: profile.aboutDescription,
                avatar: me?.avatar || '',
            });
        }
    }, [profile, isOpen]);

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsSaving(true);
        try {
            // Create a deep copy of the profile to avoid direct mutation
            const updatedProfile = JSON.parse(JSON.stringify(profile));

            // Update the top-level fields
            updatedProfile.aboutTitle = formData.aboutTitle;
            updatedProfile.aboutDescription = formData.aboutDescription;

            // Find the 'me' object in the family array and update the avatar
            const meIndex = updatedProfile.family.findIndex((m: FamilyMember) => m.relation.toLowerCase() === 'me');
            if (meIndex !== -1) {
                updatedProfile.family[meIndex].avatar = formData.avatar;
            } else {
                console.warn("Could not find 'Me' in family data to update avatar.");
            }

            await saveProfile(updatedProfile);
            onClose();
        } catch (error) {
            console.error("Failed to save 'About' section:", error);
            alert('Failed to save changes. Please try again.');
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
                <h2 className="text-2xl font-bold text-white mb-6">Edit About Section</h2>
                <form onSubmit={handleSubmit} className="space-y-6">
                    <div>
                        <label htmlFor="aboutTitle" className="block text-sm font-medium text-gray-300 mb-1">About Title</label>
                        <input
                            type="text"
                            id="aboutTitle"
                            name="aboutTitle"
                            value={formData.aboutTitle}
                            onChange={handleInputChange}
                            className="w-full bg-gray-800/50 border border-sky-800/50 text-white px-3 py-2 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500"
                        />
                    </div>
                    <div>
                        <label htmlFor="aboutDescription" className="block text-sm font-medium text-gray-300 mb-1">About Description</label>
                        <textarea
                            id="aboutDescription"
                            name="aboutDescription"
                            value={formData.aboutDescription}
                            onChange={handleInputChange}
                            rows={4}
                            className="w-full bg-gray-800/50 border border-sky-800/50 text-white px-3 py-2 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500"
                        ></textarea>
                    </div>
                    <div>
                        <label htmlFor="avatar" className="text-sm font-medium text-gray-300 mb-1 block">Your Avatar (Profile Photo)</label>
                        <div className="flex items-start gap-3">
                            <div className="flex-grow">
                                <input
                                    type="url"
                                    id="avatar"
                                    name="avatar"
                                    value={formData.avatar}
                                    onChange={handleInputChange}
                                    className="w-full bg-gray-800/50 border border-sky-800/50 text-white px-3 py-2 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500"
                                />
                                <p className="text-xs text-gray-500 mt-1">
                                    Paste a Google Drive share link. This will update your photo in the header and About section.
                                </p>
                            </div>
                            <img
                                key={formData.avatar}
                                src={convertGoogleDriveLink(formData.avatar) || BROKEN_IMAGE_PLACEHOLDER}
                                alt="Avatar preview"
                                className="w-24 h-24 rounded-md object-cover bg-gray-800 border border-gray-600 shrink-0"
                                onError={(e) => {
                                    if (e.currentTarget.src !== BROKEN_IMAGE_PLACEHOLDER) {
                                        e.currentTarget.src = BROKEN_IMAGE_PLACEHOLDER;
                                    }
                                }}
                            />
                        </div>
                    </div>
                    <div className="flex justify-end gap-4 pt-4 border-t border-sky-900/50">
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

export default AboutEditModal;