import React, { createContext, useState, useEffect, useContext, useCallback } from 'react';
import { useAuth } from './AuthContext';
import { firestore } from '../services/firebase';
import { offlineService } from '../services/offlineService';
import type { UserProfile } from '../types';
import { DEFAULT_USER_PROFILE } from '../constants';

interface ProfileContextType {
  profile: UserProfile;
  loading: boolean;
  isEditModalOpen: boolean;
  setIsEditModalOpen: React.Dispatch<React.SetStateAction<boolean>>;
  saveProfile: (updatedProfile: UserProfile) => Promise<void>;
  targetUid: string | null;
}

const ProfileContext = createContext<ProfileContextType | undefined>(undefined);

export const ProfileProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  const [profile, setProfile] = useState<UserProfile>(DEFAULT_USER_PROFILE);
  const [loading, setLoading] = useState(true);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [targetUid, setTargetUid] = useState<string | null>(null);

  useEffect(() => {
    const fetchProfile = async () => {
      // Check for a UID in the URL hash (e.g., #public?uid=...)
      const hash = window.location.hash;
      const uidFromUrl = hash.includes('uid=') ? hash.split('uid=')[1].split('?')[0].split('&')[0] : null;

      const tUid = uidFromUrl || user?.uid;
      setTargetUid(tUid || null);

      // Try loading from local storage first for immediate display
      const localProfile = await offlineService.getLocalProfile();
      if (localProfile) {
        setProfile(localProfile);
        setLoading(false); // Stop loading early if we have local data
      }

      if (tUid) {
        try {
          setLoading(true);
          const docRef = firestore.collection('users').doc(tUid);
          const doc = await docRef.get();
          if (doc.exists) {
            const data = doc.data() as Partial<UserProfile>;

            // Robustly merge profile data, handling nested objects and arrays
            const safeProfile: UserProfile = {
              name: data.name || DEFAULT_USER_PROFILE.name,
              roles: (Array.isArray(data.roles) && data.roles.length > 0) ? data.roles : DEFAULT_USER_PROFILE.roles,
              contact: data.contact ? { ...DEFAULT_USER_PROFILE.contact, ...data.contact } : DEFAULT_USER_PROFILE.contact,
              family: (Array.isArray(data.family) && data.family.length > 0) ? data.family : DEFAULT_USER_PROFILE.family,
              education: (Array.isArray(data.education) && data.education.length > 0) ? data.education : DEFAULT_USER_PROFILE.education,
              nriStatus: data.nriStatus || null,
            };
            setProfile(safeProfile);

          } else if (user && tUid === user.uid) {
            // Only create a new profile if the LOGGED-IN user doesn't have one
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
          } else {
            // If viewing a non-existent shared profile, fall back to default
            setProfile(DEFAULT_USER_PROFILE);
          }
        } catch (error) {
          console.error("Error fetching user profile:", error);
          setProfile(DEFAULT_USER_PROFILE); // Fallback on error
        } finally {
          setLoading(false);
        }
      } else {
        // No user logged in and no UID in URL, use default data
        setProfile(DEFAULT_USER_PROFILE);
        setTargetUid(null);
        setLoading(false);
      }
    };

    fetchProfile();

    // Also listen for hash changes to re-fetch if the UID changes
    const handleHashChange = () => fetchProfile();
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, [user]);

  const saveProfile = useCallback(async (updatedProfile: UserProfile) => {
    if (!user) {
      console.error("Cannot save profile, no user logged in.");
      return;
    }
    try {
      const docRef = firestore.collection('users').doc(user.uid);
      await docRef.set(updatedProfile, { merge: true });
      await offlineService.saveProfileLocally(updatedProfile); // Also save locally
      setProfile(updatedProfile); // Update local state
    } catch (error) {
      console.error("Error saving profile:", error);
      throw error; // Re-throw to handle in the modal
    }
  }, [user]);

  const value = { profile, loading, isEditModalOpen, setIsEditModalOpen, saveProfile, targetUid };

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