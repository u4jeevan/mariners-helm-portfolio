
import React, { useState, useEffect, useRef } from 'react';
import firebase from 'firebase/compat/app';
import { useAuth } from '../contexts/AuthContext';
import { useProfile } from '../contexts/ProfileContext';
import { useEditMode } from '../contexts/EditModeContext';
import { auth } from '../services/firebase';
import { offlineService } from '../services/offlineService';
import LoginModal from './LoginModal';
import MarinerCvModal from './MarinerCvModal';
import DgsImportModal from './DgsImportModal';
import { convertGoogleDriveLink } from '../utils';

const DgsUploadIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2 text-sky-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5M16.5 12L12 16.5m0 0L7.5 12m4.5 4.5V3" /></svg>;
const HomeIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" /></svg>;

const ExperienceIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" /></svg>;
const CertificatesIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>;
const EducationIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path d="M12 14l9-5-9-5-9 5 9 5z" /><path d="M12 14l6.16-3.422a12.083 12.083 0 01.665 6.479A11.952 11.952 0 0012 20.055a11.952 11.952 0 00-6.824-2.998 12.078 12.078 0 01.665-6.479L12 14z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 14l9-5-9-5-9 5 9 5zm0 0v6" /></svg>;
const FamilyIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" /></svg>;
const LoginIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 16l-4-4m0 0l4-4m-4 4h14m-5 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h7a3 3 0 013 3v1" /></svg>;
const LogoutIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h7a3 3 0 013 3v1" /></svg>;
const UserIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-9 w-9 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M5.121 17.804A13.937 13.937 0 0112 16c2.5 0 4.847.655 6.879 1.804M15 10a3 3 0 11-6 0 3 3 0 016 0zm6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>;
const EditIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.5L16.732 3.732z" /></svg>;
const MenuIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16m4 6h-16" /></svg>;
const CloseIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>;
const KeyIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.629 5.655l-2.91 2.91a2.121 2.121 0 01-3 0l-1.121-1.121a2.121 2.121 0 010-3L9.345 11.69a6 6 0 015.655-7.63m-3.978 4.028a1.5 1.5 0 10-2.122-2.121 1.5 1.5 0 002.122 2.121z" /></svg>;
const CloudIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M12 16.5V9.75m0 0l3 3m-3-3l-3 3M6.75 19.5a4.5 4.5 0 01-1.41-8.775 5.25 5.25 0 0110.233-2.33 3 3 0 013.758 3.848A3.752 3.752 0 0118 19.5H6.75z" /></svg>;
const DownloadIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5M16.5 12L12 16.5m0 0L7.5 12m4.5 4.5V3" /></svg>;
const DocumentCvIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>;



const ChangePasswordModal: React.FC<{ isOpen: boolean; onClose: () => void }> = ({ isOpen, onClose }) => {
  const { user } = useAuth();
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  const resetState = () => {
    setCurrentPassword('');
    setNewPassword('');
    setConfirmPassword('');
    setError('');
    setSuccess('');
    setLoading(false);
  };

  const handleClose = () => {
    resetState();
    onClose();
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      setError("New passwords do not match.");
      return;
    }
    if (newPassword.length < 6) {
      setError("New password should be at least 6 characters.");
      return;
    }
    if (!user || !user.email) {
      setError("User not found. Please log in again.");
      return;
    }

    setLoading(true);
    setError('');
    setSuccess('');

    try {
      const credential = firebase.auth.EmailAuthProvider.credential(user.email, currentPassword);
      await user.reauthenticateWithCredential(credential);
      await user.updatePassword(newPassword);
      setSuccess("Password updated successfully!");
      setTimeout(() => {
        handleClose();
      }, 2000);
    } catch (err: any) {
      if (err.code === 'auth/wrong-password') {
        setError("Incorrect current password.");
      } else {
        setError("An error occurred. Please try again.");
        console.error(err);
      }
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-[70]" onClick={handleClose}>
      <div className="bg-black/80 backdrop-blur-md rounded-2xl p-8 border border-sky-800/50 glow-border w-full max-w-sm" onClick={e => e.stopPropagation()}>
        <h2 className="text-2xl font-bold text-white mb-2 text-center">Change Password</h2>
        <p className="text-gray-400 mb-6 text-center text-sm">Enter your current and new password.</p>
        <form onSubmit={handleChangePassword} className="space-y-4">
          <input type="password" placeholder="Current Password" value={currentPassword} onChange={e => setCurrentPassword(e.target.value)} className="w-full bg-gray-800/50 border border-sky-800/50 text-white px-3 py-2.5 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500" required />
          <input type="password" placeholder="New Password" value={newPassword} onChange={e => setNewPassword(e.target.value)} className="w-full bg-gray-800/50 border border-sky-800/50 text-white px-3 py-2.5 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500" required />
          <input type="password" placeholder="Confirm New Password" value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} className="w-full bg-gray-800/50 border border-sky-800/50 text-white px-3 py-2.5 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500" required />
          {error && <p className="text-red-400 text-xs text-center bg-red-500/10 p-2 rounded-md">{error}</p>}
          {success && <p className="text-green-400 text-xs text-center bg-green-500/10 p-2 rounded-md">{success}</p>}
          <button type="submit" disabled={loading} className="w-full bg-sky-500 text-white font-semibold px-6 py-2.5 rounded-lg hover:bg-sky-600 transition-colors shadow-lg shadow-sky-500/30 disabled:opacity-50">
            {loading ? 'Updating...' : 'Update Password'}
          </button>
        </form>
      </div>
    </div>
  );
};


const Header: React.FC<{
  isPublicView: boolean;
  activeSectionIndex: number;
  onSectionChange: (index: number) => void;
}> = ({ isPublicView, activeSectionIndex, onSectionChange }) => {
  const { user, loading } = useAuth();
  const { profile, targetUid } = useProfile();
  const { isEditMode, toggleEditMode } = useEditMode();
  const [isScrolled, setIsScrolled] = useState(false);
  const [activeSection, setActiveSection] = useState('home');
  const [isLoginModalOpen, setIsLoginModalOpen] = useState(false);
  const [loginModalInitialView, setLoginModalInitialView] = useState<'login' | 'signup'>('login');
  const [isChangePasswordModalOpen, setIsChangePasswordModalOpen] = useState(false);
  const [isCvModalOpen, setIsCvModalOpen] = useState(false);
  const [isDgsImportModalOpen, setIsDgsImportModalOpen] = useState(false);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);

  const [isNavMenuOpen, setIsNavMenuOpen] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const sections = ['home', 'experience', 'certificates', 'education', 'family'];

  // Sync activeSection with activeSectionIndex for desktop view
  useEffect(() => {
    setActiveSection(sections[activeSectionIndex]);
  }, [activeSectionIndex]);

  const handleNavClick = (e: React.MouseEvent<HTMLAnchorElement>, href: string) => {
    e.preventDefault();
    setIsNavMenuOpen(false);

    const id = href.substring(1);
    const index = sections.indexOf(id);
    if (index !== -1) {
      onSectionChange(index);
    }
  };

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20);
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    const isMobile = window.innerWidth < 1024; // Tailwind 'lg' breakpoint
    if (isNavMenuOpen && isMobile) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }
    return () => { document.body.style.overflow = 'unset'; };
  }, [isNavMenuOpen]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [dropdownRef]);

  const handleOpenLoginModal = (view: 'login' | 'signup' = 'login') => {
    setLoginModalInitialView(view);
    setIsLoginModalOpen(true);
    setIsDropdownOpen(false);
  };

  const handleLogout = async () => {
    setIsDropdownOpen(false);
    try {
      await auth.signOut();
    } catch (error) {
      console.error("Sign out error:", error);
    }
  };

  const handleSyncOffline = async () => {
    if (!profile) return;
    setIsSyncing(true);
    try {
      await offlineService.saveProfileLocally(profile);
      for (const member of profile.family) {
        const categories = ['officialDocuments', 'bankAccounts', 'properties', 'vehicles', 'policies', 'educationRecords'] as const;
        for (const cat of categories) {
          const items = (member[cat] || []) as any[];
          for (const item of items) {
            if (item.url) await offlineService.cacheFile(item.url, `${item.id}_main`);
            if (item.documents) {
              for (const doc of item.documents) {
                if (doc.url) await offlineService.cacheFile(doc.url, `${doc.id}`);
              }
            }
          }
        }
      }
      alert("All data and documents synced for offline access!");
    } catch (e) {
      console.error(e);
      alert("Failed to sync some documents.");
    } finally {
      setIsSyncing(false);
      setIsDropdownOpen(false);
    }
  };

  const handleDownloadAll = async () => {
    if (!profile || !user) return;
    setIsDownloading(true);
    try {
      await offlineService.downloadAllAsZip(profile, user.uid);
    } catch (e) {
      console.error(e);
      alert("Failed to generate archive.");
    } finally {
      setIsDownloading(false);
      setIsDropdownOpen(false);
    }
  };


  const navLinks = [
    { href: '#home', label: 'Home', icon: <HomeIcon />, id: 'home' },
    { href: '#experience', label: 'Experience', icon: <ExperienceIcon />, id: 'experience' },
    { href: '#certificates', label: 'Certificates', icon: <CertificatesIcon />, id: 'certificates' },
    { href: '#education', label: 'Education', icon: <EducationIcon />, id: 'education' },
    { href: '#family', label: 'Family', icon: <FamilyIcon />, id: 'family' },
  ];

  const me = user ? profile.family?.find(m => m.relation.toLowerCase() === 'me') : undefined;
  const userAvatar = me?.avatar
    ? convertGoogleDriveLink(me.avatar)
    : user?.photoURL;
  const fallbackAvatar = `https://api.dicebear.com/8.x/initials/svg?seed=${user?.email}`;
  const isEmailPasswordUser = user?.providerData.some(p => p.providerId === 'password');


  return (
    <>
      <header
        className={`fixed top-0 right-0 left-0 z-50 transition-all duration-300 ${isScrolled || isNavMenuOpen ? 'bg-black/80 backdrop-blur-sm' : 'bg-transparent'
          }`}
      >
        <div className="container mx-auto px-4 sm:px-6 py-3 flex justify-between items-center relative">
          <a href="#home" className="text-lg font-bold text-white">
            <span className="text-sky-400">Mariner's</span> Helm
          </a>

          {/* Desktop Centered Nav - Animated */}
          <div className="hidden lg:flex absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2">
            <nav className={`flex items-center space-x-1 bg-gray-900/60 backdrop-blur-md glow-border rounded-full p-1.5 transition-all duration-300 ease-in-out transform ${isNavMenuOpen ? 'opacity-100 scale-100' : 'opacity-0 scale-95 pointer-events-none'}`}>
              {navLinks.map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  onClick={(e) => handleNavClick(e, link.href)}
                  className={`flex items-center px-4 py-2 text-sm font-medium rounded-full transition-all duration-300 ${activeSection === link.id
                    ? 'bg-sky-500/20 text-sky-300'
                    : 'text-gray-300 hover:bg-gray-800 hover:text-white'
                    }`}
                >
                  {link.icon}
                  {link.label}
                </a>
              ))}
            </nav>
          </div>

          <div className="flex items-center space-x-2 sm:space-x-4">
            <div className="flex items-center space-x-2 sm:space-x-4">
              <button
                onClick={() => setIsNavMenuOpen(p => !p)}
                className="p-2 rounded-full text-gray-300 bg-gray-800/80 hover:bg-sky-500/20 hover:text-sky-300 transition-colors"
                aria-controls="navigation-menu"
                aria-expanded={isNavMenuOpen}
              >
                <span className="sr-only">Open navigation menu</span>
                {isNavMenuOpen ? <CloseIcon /> : <MenuIcon />}
              </button>

              <div className="relative" ref={dropdownRef}>
                <button onClick={() => setIsDropdownOpen(p => !p)} className="flex items-center justify-center w-9 h-9 bg-gray-800/80 rounded-full focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-black focus:ring-sky-500">
                  {loading ? (
                    <div className="w-9 h-9 bg-gray-700/50 animate-pulse rounded-full"></div>
                  ) : user ? (
                    <img src={userAvatar || fallbackAvatar} alt={user.displayName || 'User'} className="w-full h-full rounded-full border-2 border-sky-500 object-cover" referrerPolicy="no-referrer" />
                  ) : (
                    <UserIcon />
                  )}
                </button>
                {isDropdownOpen && (
                  <div className="absolute right-0 mt-2 w-56 bg-gray-800/90 backdrop-blur-md rounded-lg shadow-lg border border-sky-900/50 py-1 transition-all origin-top-right animate-in fade-in-0 slide-in-from-top-2 duration-200">
                    {user ? (
                      <>
                        <div className="px-3 py-2 border-b border-gray-700">
                          <p className="text-sm font-medium text-white truncate">{user.displayName || 'User'}</p>
                          <p className="text-xs text-gray-400 truncate">{user.email}</p>
                        </div>
                        {(!isPublicView || (targetUid === user.uid)) && (
                          <button onClick={() => { toggleEditMode(); setIsDropdownOpen(false); }} className={`w-full flex items-center px-3 py-2 text-sm text-left transition-colors ${isEditMode ? 'text-sky-300 bg-sky-500/10' : 'text-gray-300 hover:bg-gray-700'}`}>
                            <EditIcon />
                            {isEditMode ? 'Deactivate' : 'Activate'} Edit Mode
                          </button>
                        )}
                        {isEmailPasswordUser && (
                          <button onClick={() => { setIsChangePasswordModalOpen(true); setIsDropdownOpen(false); }} className="w-full flex items-center px-3 py-2 text-sm text-gray-300 hover:bg-gray-700 transition-colors text-left">
                            <KeyIcon /> Change Password
                          </button>
                        )}
                        {!isPublicView && (
                          <>
                            <button onClick={() => { setIsDgsImportModalOpen(true); setIsDropdownOpen(false); }} className="w-full flex items-center px-3 py-2 text-sm text-gray-300 hover:bg-sky-500/10 hover:text-sky-300 transition-colors text-left font-medium">
                              <DgsUploadIcon /> Import DG Profile (PDF)
                            </button>
                            <button onClick={() => { setIsCvModalOpen(true); setIsDropdownOpen(false); }} className="w-full flex items-center px-3 py-2 text-sm text-gray-300 hover:bg-sky-500/10 hover:text-sky-300 transition-colors text-left">
                              <DocumentCvIcon /> Generate CV (PDF)
                            </button>
                            <button onClick={handleSyncOffline} disabled={isSyncing} className="w-full flex items-center px-3 py-2 text-sm text-gray-300 hover:bg-gray-700 transition-colors text-left disabled:opacity-50">
                              <CloudIcon /> {isSyncing ? 'Syncing...' : 'Sync for Offline'}
                            </button>
                            <button onClick={handleDownloadAll} disabled={isDownloading} className="w-full flex items-center px-3 py-2 text-sm text-gray-300 hover:bg-gray-700 transition-colors text-left disabled:opacity-50">
                              <DownloadIcon /> {isDownloading ? 'Downloading...' : 'Download Archive'}
                            </button>
                          </>
                        )}


                        <div className="border-t border-gray-700 my-1"></div>
                        <button onClick={handleLogout} className="w-full flex items-center px-3 py-2 text-sm text-gray-300 hover:bg-red-500/10 hover:text-red-300 transition-colors text-left">
                          <LogoutIcon /> Logout
                        </button>
                      </>
                    ) : (
                      <>
                        <button onClick={() => handleOpenLoginModal('login')} className="w-full flex items-center px-3 py-2 text-sm text-gray-300 hover:bg-gray-700 transition-colors text-left">
                          <LoginIcon /> Login / Sign Up
                        </button>
                        <button onClick={() => handleOpenLoginModal('signup')} className="w-full flex items-center px-3 py-2 text-sm text-sky-400 hover:bg-sky-500/10 transition-colors text-left font-medium">
                          <DgsUploadIcon /> Register with DG Profile (PDF)
                        </button>
                      </>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Mobile Vertical Menu */}
        {isNavMenuOpen && (
          <div id="mobile-menu" className="lg:hidden absolute top-full left-0 right-0 bg-black/95 backdrop-blur-md animate-in fade-in-0 slide-in-from-top-4 duration-300">
            <nav className="container mx-auto px-4 pt-2 pb-4 flex flex-col space-y-1">
              {navLinks.map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  onClick={(e) => handleNavClick(e, link.href)}
                  className={`flex items-center px-4 py-3 text-base font-medium rounded-lg transition-all duration-300 ${activeSection === link.id
                    ? 'bg-sky-500/20 text-sky-300'
                    : 'text-gray-300 hover:bg-gray-700/50 hover:text-white'
                    }`}
                >
                  {link.icon}
                  {link.label}
                </a>
              ))}
            </nav>
          </div>
        )}
      </header>
      <LoginModal 
        isOpen={isLoginModalOpen} 
        onClose={() => setIsLoginModalOpen(false)} 
        onOpenDgsImport={() => setIsDgsImportModalOpen(true)}
        initialView={loginModalInitialView}
      />
      <ChangePasswordModal isOpen={isChangePasswordModalOpen} onClose={() => setIsChangePasswordModalOpen(false)} />
      <MarinerCvModal isOpen={isCvModalOpen} onClose={() => setIsCvModalOpen(false)} />
      <DgsImportModal isOpen={isDgsImportModalOpen} onClose={() => setIsDgsImportModalOpen(false)} />
    </>
  );
};


export default Header;
