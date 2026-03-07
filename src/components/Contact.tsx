
import React, { useState } from 'react';
import Section from './Section';
import { useProfile } from '../contexts/ProfileContext';
import { useAuth } from '../contexts/AuthContext';
import { useEditMode } from '../contexts/EditModeContext';
import FamilyEditModal from './FamilyEditModal';
import DocumentManagerModal from './DocumentManagerModal';
import { convertGoogleDriveLink } from '../utils';
import type { FamilyMember } from '../types';
import Footer from './Footer';

const EditIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
  </svg>
);
const BriefcaseIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-sky-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M20.25 14.15v4.05a2.25 2.25 0 01-2.25 2.25h-12a2.25 2.25 0 01-2.25-2.25v-4.05m16.5 0v-3.75a2.25 2.25 0 00-2.25-2.25h-12a2.25 2.25 0 00-2.25 2.25v3.75m16.5 0h-16.5" /></svg>;
const BuildingIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-sky-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M3.75 21h16.5M4.5 3h15M5.25 3v18m13.5-18v18M9 6.75h6.375a.375.375 0 01.375.375v1.5a.375.375 0 01-.375.375H9a.375.375 0 01-.375-.375v-1.5A.375.375 0 019 6.75zM9 12.75h6.375a.375.375 0 01.375.375v1.5a.375.375 0 01-.375.375H9a.375.375 0 01-.375-.375v-1.5A.375.375 0 019 12.75z" /></svg>;
const CakeIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-sky-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M21 15.25a2.25 2.25 0 01-2.25 2.25H5.25A2.25 2.25 0 013 15.25V11a2.25 2.25 0 012.25-2.25h13.5A2.25 2.25 0 0121 11v4.25zM12 15V9" /><path strokeLinecap="round" strokeLinejoin="round" d="M12 9a3.375 3.375 0 00-3.375-3.375c-1.86 0-3.375 1.515-3.375 3.375 0 1.353.81 2.523 1.943 3.052M12 9a3.375 3.375 0 013.375-3.375c1.86 0 3.375 1.515 3.375 3.375 0 1.353-.81 2.523-1.943 3.052" /></svg>;
const DocsIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" /></svg>;


const FamilyMemberDetailModal = ({ member, onClose, onOpenDocs, isPublicView }: { member: FamilyMember | null, onClose: () => void, onOpenDocs: (member: FamilyMember) => void; isPublicView: boolean; }) => {
  const { user } = useAuth();
  if (!member) return null;

  const calculateAge = (dobString?: string): number | null => {
    if (!dobString) return null;
    try {
      const birthDate = new Date(dobString);
      if (isNaN(birthDate.getTime())) return null;
      const today = new Date();
      let age = today.getFullYear() - birthDate.getFullYear();
      const m = today.getMonth() - birthDate.getMonth();
      if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) {
        age--;
      }
      return age;
    } catch (e) { return null; }
  };

  const formatDate = (dateString?: string): string | null => {
    if (!dateString) return null;
    try {
      const date = new Date(dateString + 'T00:00:00Z');
      if (isNaN(date.getTime())) return null;
      return date.toLocaleDateString('en-GB', { timeZone: 'UTC' });
    } catch (e) { return null; }
  };

  const age = calculateAge(member.dateOfBirth);
  const formattedDob = formatDate(member.dateOfBirth);

  return (
    <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4" onClick={onClose}>
      <div className="bg-black/80 backdrop-blur-md rounded-2xl p-6 border border-sky-800/50 glow-border w-full max-w-xs text-center" onClick={e => e.stopPropagation()}>
        <img
          src={convertGoogleDriveLink(member.avatar) || member.avatar}
          alt={member.name}
          className="w-28 h-28 rounded-full object-cover bg-gray-700 border-2 border-sky-500 shadow-lg mx-auto -mt-16 mb-4"
          referrerPolicy="no-referrer"
          onError={(e) => {
            const currentSrc = e.currentTarget.src;
            if (currentSrc.includes('googleusercontent.com')) {
              // Try the thumbnail endpoint as fallback if lh3 failed
              const fileIdMatch = member.avatar.match(/[-\w]{25,}/);
              if (fileIdMatch) {
                e.currentTarget.src = `https://drive.google.com/thumbnail?id=${fileIdMatch[0]}&sz=w1000`;
                return;
              }
            }
            // If all else fails, use a generic avatar placeholder
            e.currentTarget.src = `https://ui-avatars.com/api/?name=${encodeURIComponent(member.name)}&background=0284c7&color=fff&bold=true`;
          }}
        />
        <h3 className="text-2xl font-bold text-white">{member.name}</h3>
        <p className="text-sm text-sky-400 uppercase tracking-wider mb-4">{member.relation}</p>
        <div className="border-t border-gray-700/50 my-4"></div>
        <div className="space-y-3 text-left">
          {member.occupation && (
            <div className="flex items-center gap-3">
              <BriefcaseIcon />
              <div>
                <p className="font-medium text-white text-sm">Occupation</p>
                <p className="text-gray-400 text-sm">{member.occupation}</p>
              </div>
            </div>
          )}
          {member.companyOrSchool && (
            <div className="flex items-center gap-3">
              <BuildingIcon />
              <div>
                <p className="font-medium text-white text-sm">{member.relation.toLowerCase() === 'son' || member.relation.toLowerCase() === 'daughter' ? 'School' : 'Company'}</p>
                <p className="text-gray-400 text-sm">{member.companyOrSchool}</p>
              </div>
            </div>
          )}
          {formattedDob && (
            <div className="flex items-center gap-3">
              <CakeIcon />
              <div>
                <p className="font-medium text-white text-sm">Birthday</p>
                <p className="text-gray-400 text-sm">{formattedDob} {age !== null && `(Age ${age})`}</p>
              </div>
            </div>
          )}
        </div>
        {user && !isPublicView && (
          <div className="mt-6">
            <button
              onClick={() => onOpenDocs(member)}
              className="w-full flex items-center justify-center text-sm font-medium px-4 py-2 rounded-lg bg-sky-500/20 hover:bg-sky-500/30 text-sky-300 transition-colors"
            >
              <DocsIcon />
              Document Vault
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

const FamilyMemberNode: React.FC<{ member: FamilyMember, onClick: () => void }> = ({ member, onClick }) => {
  const imageUrl = convertGoogleDriveLink(member.avatar) || member.avatar;
  return (
    <button onClick={onClick} className="flex flex-col items-center text-center w-28 group/node focus:outline-none focus:ring-2 focus:ring-sky-500 focus:ring-offset-2 focus:ring-offset-black rounded-full">
      <img
        src={imageUrl}
        alt={member.name}
        className="w-20 h-20 rounded-full object-cover bg-gray-700 border-2 border-sky-500 shadow-lg group-hover/node:scale-110 group-hover/node:shadow-sky-500/30 transition-all duration-300"
        referrerPolicy="no-referrer"
        onError={(e) => {
          const currentSrc = e.currentTarget.src;
          if (currentSrc.includes('googleusercontent.com')) {
            const fileIdMatch = member.avatar.match(/[-\w]{25,}/);
            if (fileIdMatch) {
              e.currentTarget.src = `https://drive.google.com/thumbnail?id=${fileIdMatch[0]}&sz=w1000`;
              return;
            }
          }
          e.currentTarget.src = `https://ui-avatars.com/api/?name=${encodeURIComponent(member.name)}&background=0284c7&color=fff&bold=true`;
        }}
      />
      <h4 className="font-bold mt-2 text-white text-sm">{member.name}</h4>
      <p className="text-xs text-sky-400 uppercase tracking-wider">{member.relation}</p>
    </button>
  );
};


const Family: React.FC<{ isPublicView: boolean }> = ({ isPublicView }) => {
  const { profile, saveProfile } = useProfile();
  const { user } = useAuth();
  const { isEditMode } = useEditMode();
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isDocsModalOpen, setIsDocsModalOpen] = useState(false);
  const [selectedMember, setSelectedMember] = useState<FamilyMember | null>(null);

  const familyData = profile.family;

  const handleOpenDocs = (member: FamilyMember) => {
    setSelectedMember(member);
    setIsDocsModalOpen(true);
  };

  const handleSaveDocs = async (updatedMember: FamilyMember) => {
    const updatedFamily = profile.family.map(m => m.id === updatedMember.id ? updatedMember : m);
    try {
      await saveProfile({ ...profile, family: updatedFamily });
      setSelectedMember(updatedMember);
      setIsDocsModalOpen(false);
    } catch (error) {
      console.error("Failed to save document updates:", error);
      alert("Failed to save changes. Please try again.");
    }
  };


  if (!familyData || !Array.isArray(familyData)) {
    return (
      <Section id="family" tag="Family" title="My Family Circle">
        <p className="text-center text-gray-500">Could not load family data.</p>
      </Section>
    );
  }

  const me = familyData.find(m => m.relation.toLowerCase() === 'me');
  const petals = familyData.filter(m => m.relation.toLowerCase() !== 'me' && m.name && m.relation);

  if (!me) {
    return (
      <Section id="family" tag="Family" title="My Family Circle">
        <p className="text-center text-gray-500">Could not load family data: User ('Me') profile not found.</p>
      </Section>
    );
  }

  return (
    <Section
      id="family"
      tag="Family"
      title="My Family Circle"
      description="The people who are the center of my world, my constant support and inspiration."
    >
      <style>{`
        @keyframes rotate-circle {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
        @keyframes rotate-circle-reverse {
          from { transform: rotate(0deg); }
          to { transform: rotate(-360deg); }
        }
        .animate-spin-slow {
          animation: rotate-circle 40s linear infinite;
        }
        .animate-spin-slow-reverse {
          animation: rotate-circle-reverse 40s linear infinite;
        }
        .group:hover .animate-spin-slow,
        .group:hover .animate-spin-slow-reverse {
          animation-play-state: paused;
        }
      `}</style>
      {user && isEditMode && !isPublicView && (
        <div className="text-center mb-12">
          <button
            onClick={() => setIsEditModalOpen(true)}
            className="inline-flex items-center text-sm font-medium px-4 py-2 rounded-lg bg-gray-800/80 hover:bg-sky-500/20 hover:text-sky-300 transition-colors"
          >
            <EditIcon />
            Edit Family
          </button>
        </div>
      )}
      <div className="hidden md:flex justify-center items-center min-h-[550px] py-10 group">
        <div className="relative w-[500px] h-[500px]">
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-10">
            <div className="flex flex-col items-center text-center">
              <button onClick={() => setSelectedMember(me)} className="group/node focus:outline-none focus:ring-2 focus:ring-sky-500 focus:ring-offset-2 focus:ring-offset-black rounded-full">
                <img
                  src={convertGoogleDriveLink(me.avatar) || me.avatar}
                  alt={me.name}
                  className="w-32 h-32 rounded-full object-cover bg-gray-700 border-4 border-sky-400 shadow-2xl shadow-sky-500/30 group-hover/node:scale-110 transition-transform duration-300"
                  referrerPolicy="no-referrer"
                  onError={(e) => {
                    const currentSrc = e.currentTarget.src;
                    if (currentSrc.includes('googleusercontent.com')) {
                      const fileIdMatch = me.avatar.match(/[-\w]{25,}/);
                      if (fileIdMatch) {
                        e.currentTarget.src = `https://drive.google.com/thumbnail?id=${fileIdMatch[0]}&sz=w1000`;
                        return;
                      }
                    }
                    e.currentTarget.src = `https://ui-avatars.com/api/?name=${encodeURIComponent(me.name)}&background=0284c7&color=fff&bold=true`;
                  }}
                />
              </button>
              <h4 className="font-bold mt-3 text-white text-xl">{me.name}</h4>
              <p className="text-md text-sky-400 uppercase tracking-wider">{me.relation}</p>
            </div>
          </div>

          <div className="absolute inset-0 animate-spin-slow">
            {petals.map((member, index) => {
              const angle = (index * 360) / petals.length;
              const style = {
                transform: `rotate(${angle}deg) translate(15.5rem)`,
                transformOrigin: 'center center'
              };
              return (
                <div
                  key={member.id}
                  className="absolute top-1/2 left-1/2 -mt-[3.5rem] -ml-[3.5rem] w-28 h-28"
                  style={style}
                >
                  <div className="w-full h-full animate-spin-slow-reverse">
                    <div style={{ transform: `rotate(-${angle}deg)` }}>
                      <FamilyMemberNode member={member} onClick={() => setSelectedMember(member)} />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <div className="md:hidden flex flex-col items-center gap-12">
        <div className="text-center">
          <h3 className="text-xl font-bold text-white mb-2">Me</h3>
          <FamilyMemberNode member={me} onClick={() => setSelectedMember(me)} />
        </div>
        <div>
          <h3 className="text-xl font-bold text-white mb-6 text-center">My Family</h3>
          <div className="grid grid-cols-2 gap-x-8 gap-y-10">
            {petals.map((member) => (
              <FamilyMemberNode key={member.id} member={member} onClick={() => setSelectedMember(member)} />
            ))}
          </div>
        </div>
      </div>

      <FamilyEditModal isOpen={isEditModalOpen} onClose={() => setIsEditModalOpen(false)} />

      <FamilyMemberDetailModal member={selectedMember} onClose={() => setSelectedMember(null)} onOpenDocs={handleOpenDocs} isPublicView={isPublicView} />

      {selectedMember && (
        <DocumentManagerModal
          isOpen={isDocsModalOpen}
          onClose={() => setIsDocsModalOpen(false)}
          member={selectedMember}
          onSave={handleSaveDocs}
          isEditMode={isEditMode}
        />
      )}

      <div className="mt-auto lg:hidden">
        <Footer />
      </div>
    </Section>
  );
};

export default Family;
