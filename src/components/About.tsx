
import React, { useState } from 'react';
import Section from './Section';
import { useProfile } from '../contexts/ProfileContext';
import { ABOUT_POINTS, ABOUT_IMAGE } from '../constants';
import { convertGoogleDriveLink } from '../utils';
import { useAuth } from '../contexts/AuthContext';
import { useEditMode } from '../contexts/EditModeContext';
import AboutEditModal from './AboutEditModal';

const About: React.FC = () => {
  const { profile } = useProfile();
  const { user } = useAuth();
  const { isEditMode } = useEditMode();
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);

  const me = profile.family?.find(m => m.relation.toLowerCase() === 'me');
  
  const aboutImageUrl = me?.avatar
    ? convertGoogleDriveLink(me.avatar) 
    : ABOUT_IMAGE;
  
  return (
    <>
      <section id="about" className="pt-10 sm:pt-12 pb-16 sm:pb-20 bg-black">
          <div className="container mx-auto px-6">
              <div className="grid lg:grid-cols-2 gap-12 lg:gap-16 items-center">
                  {/* Left Column */}
                  <div className="bg-gray-900/50 p-8 rounded-2xl glow-border relative">
                     {user && isEditMode && (
                        <button
                          onClick={() => setIsEditModalOpen(true)}
                          className="absolute top-4 right-4 text-sm font-medium px-4 py-2 rounded-lg bg-gray-800/80 hover:bg-sky-500/20 hover:text-sky-300 transition-colors"
                        >
                          Edit
                        </button>
                     )}
                     <div className="inline-block mx-auto mb-4">
                          <span className="bg-sky-500/10 text-sky-400 text-sm font-semibold px-4 py-1.5 rounded-full">
                             About Me
                          </span>
                      </div>
                      <h3 className="text-3xl font-bold text-white mb-4">
                          {profile.aboutTitle}
                      </h3>
                      <p className="text-gray-400 mb-8">
                          {profile.aboutDescription}
                      </p>
                      <div className="grid grid-cols-2 gap-6">
                          {ABOUT_POINTS.map(point => (
                              <div key={point.title} className="flex items-center space-x-3">
                                  <div className="bg-sky-900/50 p-2 rounded-md">
                                      {point.icon}
                                  </div>
                                  <span className="font-semibold">{point.title}</span>
                              </div>
                          ))}
                      </div>
                  </div>

                  {/* Right Column */}
                  <div className="h-80 md:h-96 lg:h-full">
                      <img 
                          src={aboutImageUrl} 
                          alt={profile.name}
                          className="w-full h-full object-cover rounded-2xl shadow-xl shadow-sky-900/20"
                      />
                  </div>
              </div>
          </div>
      </section>
      <AboutEditModal isOpen={isEditModalOpen} onClose={() => setIsEditModalOpen(false)} />
    </>
  );
};

export default About;
