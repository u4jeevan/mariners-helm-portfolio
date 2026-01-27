import React, { createContext, useState, useEffect, useContext, useCallback } from 'react';
import { useAuth } from './AuthContext';
import { firestore } from '../services/firebase';
import type { UserProfile } from '../types';
import { DEFAULT_USER_PROFILE } from '../constants';

interface ProfileContextType {
  profile: UserProfile;
  loading: boolean;
  isEditModalOpen: boolean;
  setIsEditModalOpen: React.Dispatch<React.SetStateAction<boolean>>;
  saveProfile: (updatedProfile: UserProfile) => Promise<void>;
}

const ProfileContext = createContext<ProfileContextType | undefined>(undefined);

export const ProfileProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  const [profile, setProfile] = useState<UserProfile>(DEFAULT_USER_PROFILE);
  const [loading, setLoading] = useState(true);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);

  useEffect(() => {
    const fetchProfile = async () => {
      if (user) {
        try {
          setLoading(true);
          const docRef = firestore.collection('users').doc(user.uid);
          const doc = await docRef.get();
          if (doc.exists) {
            const data = doc.data() as Partial<UserProfile>;
            
            // Robustly merge profile data, handling nested objects and arrays
            const safeProfile: UserProfile = {
              name: data.name || DEFAULT_USER_PROFILE.name,
              roles: (Array.isArray(data.roles) && data.roles.length > 0) ? data.roles : DEFAULT_USER_PROFILE.roles,
              contact: data.contact ? { ...DEFAULT_USER_PROFILE.contact, ...data.contact } : DEFAULT_USER_PROFILE.contact,
              aboutTitle: data.aboutTitle || DEFAULT_USER_PROFILE.aboutTitle,
              aboutDescription: data.aboutDescription || DEFAULT_USER_PROFILE.aboutDescription,
              family: (Array.isArray(data.family) && data.family.length > 0) ? data.family : DEFAULT_USER_PROFILE.family,
              education: (Array.isArray(data.education) && data.education.length > 0) ? data.education : DEFAULT_USER_PROFILE.education,
              nriStatus: data.nriStatus || null,
            };
            setProfile(safeProfile);

          } else {
            // First time user, set a personalized default profile in Firestore
            const newProfile: UserProfile = {
              name: user.displayName || 'New User',
              roles: [
                {
                  title: "New Role",
                  description: "Describe your role or quality here.",
                  image: "https://images.unsplash.com/photo-1534972195531-d756b9bfa9f2?q=80&w=2070&auto=format&fit=crop"
                }
              ],
              contact: {
                phone: '',
                email: user.email || '',
                address: ''
              },
              aboutTitle: "About Me",
              aboutDescription: "Write a short description about yourself.",
              family: [
                {
                  id: 'me',
                  name: user.displayName || 'Me',
                  relation: 'Me',
                  avatar: user.photoURL || '',
                  occupation: '',
                  companyOrSchool: '',
                  dateOfBirth: '',
                  officialDocuments: [],
                  bankAccounts: [],
                  properties: [],
                  vehicles: [],
                  policies: [],
                  educationRecords: []
                }
              ],
              education: [],
              nriStatus: null
            };
            await docRef.set(newProfile);
            setProfile(newProfile);
          }
        } catch (error) {
          console.error("Error fetching user profile:", error);
          setProfile(DEFAULT_USER_PROFILE); // Fallback on error
        } finally {
          setLoading(false);
        }
      } else {
        // No user logged in, use default data
        setProfile(DEFAULT_USER_PROFILE);
        setLoading(false);
      }
    };

    fetchProfile();
  }, [user]);

  const saveProfile = useCallback(async (updatedProfile: UserProfile) => {
    if (!user) {
      console.error("Cannot save profile, no user logged in.");
      return;
    }
    try {
      const docRef = firestore.collection('users').doc(user.uid);
      await docRef.set(updatedProfile, { merge: true });
      setProfile(updatedProfile); // Update local state
    } catch (error) {
      console.error("Error saving profile:", error);
      throw error; // Re-throw to handle in the modal
    }
  }, [user]);

  const value = { profile, loading, isEditModalOpen, setIsEditModalOpen, saveProfile };

  return (
    <ProfileContext.Provider value={value}>
      {children}
    </ProfileContext.Provider>
  );
};

export const useProfile = () => {
  const context = useContext(ProfileContext);
  if (context === undefined) {
    throw new Error('useProfile must be used within a ProfileProvider');
  }
  return context;
};