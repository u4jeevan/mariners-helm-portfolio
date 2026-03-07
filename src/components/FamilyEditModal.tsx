import React, { useState, useEffect } from 'react';
import type { UserProfile, FamilyMember } from '../types';
import { useProfile } from '../contexts/ProfileContext';
import { convertGoogleDriveLink, formatDisplayDate, parseDisplayDate, autoMaskDate } from '../utils';
import DatePicker from './DatePicker';
import ConfirmationModal from './ConfirmationModal';

const BROKEN_IMAGE_PLACEHOLDER = "data:image/svg+xml,%3csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='%234b5563'%3e%3cpath d='M21 19V5c0-1.1-.9-2-2-2H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2zM8.5 13.5l2.5 3.01L14.5 12l4.5 6H5l3.5-4.5z'/%3e%3c/svg%3e";

const TrashIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
    </svg>
);

interface FamilyEditModalProps {
    isOpen: boolean;
    onClose: () => void;
}

const MemberInputGroup: React.FC<{
    member: FamilyMember;
    onMemberChange: (id: string, field: keyof Omit<FamilyMember, 'id'>, value: string) => void;
    onRemove: () => void;
}> = ({ member, onMemberChange, onRemove }) => (
    <div className="bg-gray-800/50 p-4 rounded-lg border border-sky-900/50 space-y-3 relative">
        {member.relation.toLowerCase() !== 'me' && (
            <button type="button" onClick={onRemove} className="absolute top-3 right-3 text-red-500 hover:text-red-400 p-1 rounded-full hover:bg-red-500/10" aria-label={`Remove ${member.name}`}>
                <TrashIcon />
            </button>
        )}
        <h4 className="font-semibold text-sky-400">{member.relation || 'New Member'}</h4>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
                <label className="text-xs text-gray-400">Name</label>
                <input
                    type="text"
                    value={member.name}
                    onChange={(e) => onMemberChange(member.id, 'name', e.target.value)}
                    className="w-full bg-gray-900/70 border border-sky-800/50 text-white px-3 py-2 rounded-md focus:outline-none focus:ring-1 focus:ring-sky-500 text-sm"
                />
            </div>
            <div>
                <label className="text-xs text-gray-400">Relation</label>
                <input
                    type="text"
                    value={member.relation}
                    onChange={(e) => onMemberChange(member.id, 'relation', e.target.value)}
                    className="w-full bg-gray-900/70 border border-sky-800/50 text-white px-3 py-2 rounded-md focus:outline-none focus:ring-1 focus:ring-sky-500 text-sm"
                    disabled={member.relation.toLowerCase() === 'me'}
                />
            </div>
        </div>
        <div>
            <label className="text-xs text-gray-400">Occupation</label>
            <input
                type="text"
                placeholder="e.g., Software Engineer, Student"
                value={member.occupation || ''}
                onChange={(e) => onMemberChange(member.id, 'occupation', e.target.value)}
                className="w-full bg-gray-900/70 border border-sky-800/50 text-white px-3 py-2 rounded-md focus:outline-none focus:ring-1 focus:ring-sky-500 text-sm"
            />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
                <label className="text-xs text-gray-400">Company / School</label>
                <input
                    type="text"
                    placeholder="e.g., Tech Corp, Public School"
                    value={member.companyOrSchool || ''}
                    onChange={(e) => onMemberChange(member.id, 'companyOrSchool', e.target.value)}
                    className="w-full bg-gray-900/70 border border-sky-800/50 text-white px-3 py-2 rounded-md focus:outline-none focus:ring-1 focus:ring-sky-500 text-sm"
                />
            </div>
            <div>
                <label className="text-xs text-gray-400 font-medium mb-1 block">Date of Birth</label>
                <DatePicker
                    value={member.dateOfBirth || ''}
                    onChange={(val) => onMemberChange(member.id, 'dateOfBirth', val)}
                    placeholder="dd/mm/yyyy"
                    className="w-full bg-gray-900/70 border border-sky-800/50 text-white px-3 py-2 rounded-md focus:outline-none focus:ring-1 focus:ring-sky-500 text-sm"
                />
            </div>
        </div>
        <div>
            <label className="text-xs text-gray-400 mb-1 block">Google Drive Avatar Link</label>
            <div className="flex items-start gap-3">
                <input
                    type="url"
                    value={member.avatar}
                    onChange={(e) => onMemberChange(member.id, 'avatar', e.target.value)}
                    className="w-full bg-gray-900/70 border border-sky-800/50 text-white px-3 py-2 rounded-md focus:outline-none focus:ring-1 focus:ring-sky-500 text-sm"
                />
                <img
                    key={member.avatar}
                    src={convertGoogleDriveLink(member.avatar) || BROKEN_IMAGE_PLACEHOLDER}
                    alt={`${member.name} preview`}
                    className="w-16 h-16 rounded-md object-cover bg-gray-800 border border-gray-600 shrink-0"
                    referrerPolicy="no-referrer"
                    onError={(e) => {
                        const currentSrc = e.currentTarget.src;
                        if (currentSrc.includes('googleusercontent.com') || currentSrc.includes('drive.google.com/thumbnail')) {
                            const fileIdMatch = member.avatar.match(/[-\w]{25,}/);
                            if (fileIdMatch && !currentSrc.includes('thumbnail')) {
                                e.currentTarget.src = `https://drive.google.com/thumbnail?id=${fileIdMatch[0]}&sz=w1000`;
                                return;
                            }
                        }
                        if (e.currentTarget.src !== BROKEN_IMAGE_PLACEHOLDER) {
                            e.currentTarget.src = BROKEN_IMAGE_PLACEHOLDER;
                        }
                    }}
                />
            </div>
        </div>
    </div>
);


const FamilyEditModal: React.FC<FamilyEditModalProps> = ({ isOpen, onClose }) => {
    const { profile, saveProfile } = useProfile();
    const [formData, setFormData] = useState<FamilyMember[]>(profile.family);
    const [isSaving, setIsSaving] = useState(false);
    const [confirmModalState, setConfirmModalState] = useState({ isOpen: false, memberId: '' });


    useEffect(() => {
        if (isOpen) {
            setFormData(profile.family);
        }
    }, [profile.family, isOpen]);

    const handleMemberChange = (id: string, field: keyof Omit<FamilyMember, 'id'>, value: string) => {
        setFormData(prev => prev.map(member =>
            member.id === id ? { ...member, [field]: value } : member
        ));
    };

    const handleAddMember = () => {
        const newMember: FamilyMember = {
            id: `new_${Date.now()}`, // Temporary unique ID for React key
            name: '',
            relation: '',
            avatar: '',
            occupation: '',
            companyOrSchool: '',
            dateOfBirth: ''
        };
        setFormData(prev => [...prev, newMember]);
    };

    const promptRemoveMember = (id: string) => {
        setConfirmModalState({ isOpen: true, memberId: id });
    };

    const handleConfirmRemove = () => {
        if (!confirmModalState.memberId) return;
        setFormData(prev => prev.filter(member => member.id !== confirmModalState.memberId));
        setConfirmModalState({ isOpen: false, memberId: '' });
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsSaving(true);
        try {
            // Finalize IDs for new members before saving
            // AND Parse dates back to ISO
            const finalFamilyData = formData.map(member => ({
                ...member,
                id: member.id.startsWith('new_') ? `member_${Date.now()}_${Math.random().toString(36).substring(2, 9)}` : member.id,
                dateOfBirth: member.dateOfBirth ? parseDisplayDate(member.dateOfBirth) : ''
            }));
            await saveProfile({ ...profile, family: finalFamilyData });
            onClose();
        } catch (error) {
            alert('Failed to save family data. Please try again.');
        } finally {
            setIsSaving(false);
        }
    };

    if (!isOpen) return null;

    return (
        <>
            <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4" onClick={onClose}>
                <div
                    className="bg-black/80 backdrop-blur-md rounded-2xl p-6 md:p-8 border border-sky-800/50 glow-border w-full max-w-2xl max-h-[90vh] overflow-y-auto"
                    onClick={e => e.stopPropagation()}
                >
                    <h2 className="text-2xl font-bold text-white mb-6">Edit Family Tree</h2>
                    <form onSubmit={handleSubmit} className="space-y-4">
                        {formData.map((member) => (
                            <MemberInputGroup
                                key={member.id}
                                member={member}
                                onMemberChange={handleMemberChange}
                                onRemove={() => promptRemoveMember(member.id)}
                            />
                        ))}

                        <button type="button" onClick={handleAddMember} className="w-full text-sm font-semibold py-2 px-4 rounded-lg bg-sky-500/10 text-sky-300 hover:bg-sky-500/20 transition-colors">
                            + Add Family Member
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
            <ConfirmationModal
                isOpen={confirmModalState.isOpen}
                onClose={() => setConfirmModalState({ isOpen: false, memberId: '' })}
                onConfirm={handleConfirmRemove}
                title="Confirm Removal"
                message="Are you sure you want to remove this family member? This action cannot be undone."
            />
        </>
    );
};

export default FamilyEditModal;