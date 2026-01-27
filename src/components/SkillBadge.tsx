
import React, { useState, useEffect } from 'react';
import Section from './Section';
import { useProfile } from '../contexts/ProfileContext';
import { useAuth } from '../contexts/AuthContext';
import { useEditMode } from '../contexts/EditModeContext';
import type { EducationItem } from '../types';
import EducationEditModal from './EducationEditModal';

const EditIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
    </svg>
);

const GraduationCapIcon = ({ isActive }: { isActive: boolean }) => (
    <svg xmlns="http://www.w3.org/2000/svg" className={`h-5 w-5 ${isActive ? 'text-white' : 'text-sky-400'}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M4.26 10.147a60.436 60.436 0 00-.491 6.347A48.627 48.627 0 0112 20.904a48.627 48.627 0 018.232-4.41 60.46 60.46 0 00-.491-6.347m-15.482 0a50.57 50.57 0 00-2.658-.813A59.905 59.905 0 0112 3.493a59.902 59.902 0 0110.399 5.84c-.896.248-1.783.52-2.658.814m-15.482 0l-.07.07m15.482 0l.07.07m0 0l-5.223 5.223m0 0l-5.223-5.223" />
    </svg>
);

const EducationCard: React.FC<{ item: EducationItem, isActive: boolean, isPublicView: boolean }> = ({ item, isActive, isPublicView }) => {
  return (
    <div className={`p-3 md:p-5 rounded-xl w-full text-left transition-all duration-300 md:h-full flex flex-col shadow-lg ${
      isActive
        ? 'bg-sky-900/40 glow-border'
        : 'bg-gray-900/50 border border-gray-800 hover:border-gray-700'
    }`}>
      <h3 className="font-semibold md:font-bold text-white text-sm md:text-base leading-tight mb-1">{item.degree}</h3>
      <p className="text-xs md:text-sm text-gray-400 md:mt-2">{item.institution}</p>
      <div className="border-t border-gray-700 my-2"></div>
      <p className="text-xs text-gray-500">{item.details}</p>
      {!isPublicView && item.certificateUrl && (
         <div className="mt-2.5 md:mt-4">
            <a 
              href={item.certificateUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 text-xs px-3 py-1.5 bg-sky-900/50 text-sky-300 rounded-full hover:bg-sky-900 hover:text-white transition-colors"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
              </svg>
              View Certificate
            </a>
        </div>
      )}
    </div>
  );
};

const Education: React.FC<{ isPublicView: boolean }> = ({ isPublicView }) => {
  const { profile } = useProfile();
  const { user } = useAuth();
  const { isEditMode } = useEditMode();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);

  const educationData = profile.education || [];

  useEffect(() => {
    if (educationData.length > 0) {
      const interval = setInterval(() => {
        setActiveIndex((prevIndex) => (prevIndex + 1) % educationData.length);
      }, 3000);
      return () => clearInterval(interval);
    }
  }, [educationData.length]);

  return (
    <Section 
      id="education" 
      tag="Education" 
      title="Educational Journey"
    >
      <style>{`
        .timeline-item {
          opacity: 0;
          transform: translateY(30px);
          animation: slide-in 0.6s ease-out forwards;
        }
        @keyframes slide-in {
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        .timeline-horizontal::before {
          content: '';
          position: absolute;
          top: 3.5rem;
          left: 5%;
          right: 5%;
          height: 2px;
          background-color: #374151;
        }
      `}</style>

      {user && isEditMode && !isPublicView && (
         <div className="text-center mb-12">
            <button 
              onClick={() => setIsModalOpen(true)}
              className="inline-flex items-center text-sm font-medium px-4 py-2 rounded-lg bg-gray-800/80 hover:bg-sky-500/20 hover:text-sky-300 transition-colors"
            >
              <EditIcon />
              Edit Education
            </button>
         </div>
      )}

      <div className="md:hidden relative">
        <div className="absolute left-4 top-2 h-full w-0.5 bg-gray-700" aria-hidden="true"></div>
        <div className="space-y-6">
          {educationData.map((item, index) => {
             const isActive = index === activeIndex;
             return (
                <div key={item.id} className="relative pl-12 timeline-item" style={{ animationDelay: `${index * 150}ms` }}>
                  <div className={`absolute left-[7px] top-1 w-7 h-7 flex items-center justify-center rounded-full border-2 transition-colors duration-300 ${isActive ? 'bg-sky-500 border-sky-400' : 'bg-gray-800 border-gray-600'}`}>
                    <GraduationCapIcon isActive={isActive} />
                  </div>
                  <p className={`text-sm font-semibold mb-2 transition-colors duration-300 ${isActive ? 'text-sky-400' : 'text-gray-400'}`}>{item.year}</p>
                  <EducationCard item={item} isActive={isActive} isPublicView={isPublicView} />
                </div>
             )
          })}
        </div>
      </div>
      
      <div className="hidden md:block relative timeline-horizontal pt-28">
        <div className="flex justify-between">
          {educationData.map((item, index) => {
            const isActive = index === activeIndex;
            return (
              <div key={item.id} className="w-1/4 px-4 timeline-item" style={{ animationDelay: `${index * 150}ms` }}>
                <div className="relative flex flex-col items-center h-full">
                    <p className={`absolute -top-24 text-sm font-semibold transition-colors duration-300 ${isActive ? 'text-sky-400' : 'text-gray-400'}`}>{item.year}</p>
                    <div className={`absolute -top-16 w-9 h-9 flex items-center justify-center rounded-full border-2 transition-colors duration-300 ${isActive ? 'bg-sky-500 border-sky-400' : 'bg-gray-800 border-gray-600'}`}>
                      <GraduationCapIcon isActive={isActive} />
                    </div>
                    <div className="mt-8 w-full h-full">
                         <EducationCard item={item} isActive={isActive} isPublicView={isPublicView} />
                    </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
      <EducationEditModal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} />
    </Section>
  );
};

export default Education;
