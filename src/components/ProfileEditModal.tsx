
import React, { useState, useEffect } from 'react';
import type { UserProfile, Role, ContactInfo } from '../types';
import { useProfile } from '../contexts/ProfileContext';
import { convertGoogleDriveLink } from '../utils';

const TrashIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
    </svg>
);

const BROKEN_IMAGE_PLACEHOLDER = "data:image/svg+xml,%3csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='%234b5563'%3e%3cpath d='M21 19V5c0-1.1-.9-2-2-2H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2zM8.5 13.5l2.5 3.01L14.5 12l4.5 6H5l3.5-4.5z'/%3e%3c/svg%3e";

const ProfileEditModal: React.FC = () => {
    const { profile, saveProfile, isEditModalOpen, setIsEditModalOpen } = useProfile();
    const [formData, setFormData] = useState<UserProfile>(profile);
    const [isSaving, setIsSaving] = useState(false);

    useEffect(() => {
        if (isEditModalOpen) {
            setFormData(profile);
        }
    }, [profile, isEditModalOpen]);

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const handleContactChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        const { name, value } = e.target;
        setFormData(prev => ({
            ...prev,
            contact: { ...prev.contact, [name]: value }
        }));
    };
    
    const handleRoleChange = (index: number, field: keyof Role, value: string) => {
        const newRoles = [...formData.roles];
        newRoles[index] = { ...newRoles[index], [field]: value };
        setFormData(prev => ({ ...prev, roles: newRoles }));
    };

    const handleAddRole = () => {
        const newRole = { title: '', description: '', image: '' };
        setFormData(prev => ({ ...prev, roles: [...prev.roles, newRole] }));
    };

    const handleRemoveRole = (index: number) => {
        if (window.confirm('Are you sure you want to remove this role?')) {
            const newRoles = formData.roles.filter((_, i) => i !== index);
            setFormData(prev => ({ ...prev, roles: newRoles }));
        }
    };
    
    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsSaving(true);
        try {
            await saveProfile(formData);
            setIsEditModalOpen(false);
        } catch (error) {
            alert('Failed to save profile. Please try again.');
        } finally {
            setIsSaving(false);
        }
    };

    if (!isEditModalOpen) return null;

    return (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4" onClick={() => setIsEditModalOpen(false)}>
            <div
                className="bg-black/80 backdrop-blur-md rounded-2xl p-6 md:p-8 border border-sky-800/50 glow-border w-full max-w-2xl max-h-[90vh] overflow-y-auto"
                onClick={e => e.stopPropagation()}
            >
                <h2 className="text-2xl font-bold text-white mb-6">Edit Profile</h2>
                <form onSubmit={handleSubmit} className="space-y-6">
                    {/* General Info */}
                    <div className="space-y-4">
                        <div>
                            <label htmlFor="name" className="block text-sm font-medium text-gray-300 mb-1">Full Name</label>
                            <input type="text" id="name" name="name" value={formData.name} onChange={handleInputChange} className="w-full bg-gray-800/50 border border-sky-800/50 text-white px-3 py-2 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500" />
                        </div>
                    </div>
                    {/* Contact Info */}
                    <div className="space-y-4 border-t border-sky-800/50 pt-6">
                         <h3 className="text-lg font-semibold text-white -mb-2">Contact Information</h3>
                        <div>
                            <label htmlFor="phone" className="block text-sm font-medium text-gray-300 mb-1">Phone</label>
                            <input type="tel" id="phone" name="phone" value={formData.contact.phone} onChange={handleContactChange} className="w-full bg-gray-800/50 border border-sky-800/50 text-white px-3 py-2 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500" />
                        </div>
                        <div>
                            <label htmlFor="email" className="block text-sm font-medium text-gray-300 mb-1">Email</label>
                            <input type="email" id="email" name="email" value={formData.contact.email} onChange={handleContactChange} className="w-full bg-gray-800/50 border border-sky-800/50 text-white px-3 py-2 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500" />
                        </div>
                        <div>
                            <label htmlFor="address" className="block text-sm font-medium text-gray-300 mb-1">Address</label>
                            <textarea id="address" name="address" value={formData.contact.address} onChange={handleContactChange} rows={3} className="w-full bg-gray-800/50 border border-sky-800/50 text-white px-3 py-2 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500"></textarea>
                        </div>
                    </div>

                    {/* Roles */}
                    <div className="space-y-4 border-t border-sky-800/50 pt-6">
                        <h3 className="text-lg font-semibold text-white">Your Qualities / Roles</h3>
                        {formData.roles.map((role, index) => (
                            <div key={index} className="bg-gray-800/50 p-4 rounded-lg border border-sky-900/50 space-y-3 relative">
                                <button type="button" onClick={() => handleRemoveRole(index)} className="absolute top-3 right-3 text-red-500 hover:text-red-400 p-1 rounded-full hover:bg-red-500/10" aria-label="Remove Role">
                                    <TrashIcon />
                                </button>
                                <h4 className="font-semibold text-sky-400">Role #{index + 1}</h4>
                                <div>
                                    <label className="text-xs text-gray-400">Title</label>
                                    <input type="text" value={role.title} onChange={(e) => handleRoleChange(index, 'title', e.target.value)} className="w-full bg-gray-900/70 border border-sky-800/50 text-white px-3 py-2 rounded-md focus:outline-none focus:ring-1 focus:ring-sky-500 text-sm" />
                                </div>
                                <div>
                                    <label className="text-xs text-gray-400">Description</label>
                                    <textarea value={role.description} onChange={(e) => handleRoleChange(index, 'description', e.target.value)} rows={2} className="w-full bg-gray-900/70 border border-sky-800/50 text-white px-3 py-2 rounded-md focus:outline-none focus:ring-1 focus:ring-sky-500 text-sm"></textarea>
                                </div>
                                <div>
                                    <label className="text-xs text-gray-400 mb-1 block">Google Drive Share Link</label>
                                    <div className="flex items-start gap-3">
                                        <div className="flex-grow">
                                            <input
                                                type="url"
                                                value={role.image}
                                                onChange={(e) => handleRoleChange(index, 'image', e.target.value)}
                                                className="w-full bg-gray-900/70 border border-sky-800/50 text-white px-3 py-2 rounded-md focus:outline-none focus:ring-1 focus:ring-sky-500 text-sm"
                                            />
                                            <p className="text-xs text-gray-500 mt-1">
                                                Only Google Drive links are supported. The preview will update if the link is valid.
                                            </p>
                                        </div>
                                        <img
                                            key={role.image} 
                                            src={convertGoogleDriveLink(role.image) || BROKEN_IMAGE_PLACEHOLDER}
                                            alt="Role preview"
                                            className="w-16 h-16 rounded-md object-cover bg-gray-800 border border-gray-600 shrink-0"
                                            onError={(e) => {
                                                if (e.currentTarget.src !== BROKEN_IMAGE_PLACEHOLDER) {
                                                    e.currentTarget.src = BROKEN_IMAGE_PLACEHOLDER;
                                                }
                                            }}
                                        />
                                    </div>
                                </div>
                            </div>
                        ))}
                        <button type="button" onClick={handleAddRole} className="w-full text-sm font-semibold py-2 px-4 rounded-lg bg-sky-500/10 text-sky-300 hover:bg-sky-500/20 transition-colors">
                            + Add Another Role
                        </button>
                    </div>

                    <div className="flex justify-end gap-4 pt-4">
                        <button type="button" onClick={() => setIsEditModalOpen(false)} className="px-4 py-2 rounded-lg text-gray-300 bg-gray-700 hover:bg-gray-600 transition-colors">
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

export default ProfileEditModal;
