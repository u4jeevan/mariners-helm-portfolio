import React, { useState, useEffect } from 'react';
import Header from './components/Header';
import Hero from './components/Hero';
import Experience from './components/Skills';
import Certificates from './components/Projects';
import Education from './components/SkillBadge';
import Family from './components/Contact';
import Footer from './components/Footer';
import BottomNav from './components/BottomNav';
import { AuthProvider } from './contexts/AuthContext';
import { ProfileProvider } from './contexts/ProfileContext';
import { EditModeProvider } from './contexts/EditModeContext';
import SearchModal from './components/SearchModal';
import ShareModal from './components/ShareModal';
import SendDocumentsModal from './components/SendDocumentsModal';
import FirebaseDataViewer from './components/FirebaseDataViewer';
import FirebaseCollectionFinder from './components/FirebaseCollectionFinder';

// Icons for the new action bar - smaller
const SearchIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>;
const ShareIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M8.684 13.342C8.886 12.938 9 12.482 9 12s-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.367 2.684 3 3 0 00-5.367-2.684z" /></svg>;
const SendIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" /></svg>;


const App: React.FC = () => {
  const [isSearchModalOpen, setIsSearchModalOpen] = useState(false);
  const [isShareModalOpen, setIsShareModalOpen] = useState(false);
  const [isSendModalOpen, setIsSendModalOpen] = useState(false);
  const [isPublicView, setIsPublicView] = useState(() => window.location.hash.toLowerCase().startsWith('#public'));
  const [showDataViewer, setShowDataViewer] = useState(() => window.location.hash.toLowerCase().startsWith('#data-viewer'));
  const [showCollectionFinder, setShowCollectionFinder] = useState(() => window.location.hash.toLowerCase().startsWith('#collection-finder'));

  // Mobile Paging State
  const sections = ['home', 'experience', 'certificates', 'education', 'family'];
  const [activeSectionIndex, setActiveSectionIndex] = useState(0);
  const [touchStart, setTouchStart] = useState<number | null>(null);

  useEffect(() => {
    const checkHash = () => {
      const hash = window.location.hash.toLowerCase();
      setIsPublicView(hash.startsWith('#public'));
      setShowDataViewer(hash.startsWith('#data-viewer'));
      setShowCollectionFinder(hash.startsWith('#collection-finder'));

      // Update active index based on hash if present
      const hashId = hash.replace('#', '');
      const index = sections.indexOf(hashId);
      if (index !== -1) setActiveSectionIndex(index);
    };

    checkHash();

    window.addEventListener('hashchange', checkHash);
    return () => window.removeEventListener('hashchange', checkHash);
  }, []);

  const handleTouchStart = (e: React.TouchEvent) => {
    setTouchStart(e.targetTouches[0].clientY);
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStart === null) return;
    const touchEnd = e.changedTouches[0].clientY;
    const diff = touchStart - touchEnd;

    // Threshold for swipe
    if (Math.abs(diff) > 50) {
      if (diff > 0 && activeSectionIndex < sections.length - 1) {
        // Swipe Down -> Next
        setActiveSectionIndex(prev => prev + 1);
      } else if (diff < 0 && activeSectionIndex > 0) {
        // Swipe Up -> Previous
        setActiveSectionIndex(prev => prev - 1);
      }
    }
    setTouchStart(null);
  };


  // Show Firebase Data Viewer if #data-viewer hash is present
  if (showDataViewer) {
    return (
      <AuthProvider>
        <FirebaseDataViewer />
      </AuthProvider>
    );
  }

  // Show Firebase Collection Finder if #collection-finder hash is present
  if (showCollectionFinder) {
    return (
      <AuthProvider>
        <FirebaseCollectionFinder />
      </AuthProvider>
    );
  }

  return (
    <AuthProvider>
      <ProfileProvider>
        <EditModeProvider>
          <div className="bg-black text-gray-300 font-sans leading-normal tracking-tight h-screen overflow-hidden md:h-auto md:overflow-visible">
            <Header
              isPublicView={isPublicView}
              activeSectionIndex={activeSectionIndex}
              onSectionChange={setActiveSectionIndex}
            />
            <main
              className="h-full w-full transition-transform duration-500 ease-in-out md:transition-none md:transform-none"
              style={{ transform: window.innerWidth < 1024 ? `translateY(-${activeSectionIndex * 100}%)` : 'none' }}
              onTouchStart={handleTouchStart}
              onTouchEnd={handleTouchEnd}
            >
              <Hero isPublicView={isPublicView} />
              <Experience isPublicView={isPublicView} />
              <Certificates isPublicView={isPublicView} />
              <Education isPublicView={isPublicView} />
              <Family isPublicView={isPublicView} />
            </main>

            <div className="hidden md:block">
              <Footer />
            </div>

            {!isPublicView && (
              <div className="fixed top-[108px] right-4 z-[60] flex flex-col items-center space-y-2">
                <button onClick={() => setIsSearchModalOpen(true)} className="group relative p-2 rounded-full text-gray-300 bg-gray-800/80 hover:bg-sky-500/20 hover:text-sky-300 transition-colors" title="Search Portfolio">
                  <SearchIcon />
                  <span className="absolute right-full mr-3 w-auto min-w-max rounded-md bg-gray-900 px-3 py-2 text-sm font-medium text-white shadow-md opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">Search</span>
                </button>
                <button onClick={() => setIsShareModalOpen(true)} className="group relative p-2 rounded-full text-gray-300 bg-gray-800/80 hover:bg-sky-500/20 hover:text-sky-300 transition-colors" title="Share Portfolio">
                  <ShareIcon />
                  <span className="absolute right-full mr-3 w-auto min-w-max rounded-md bg-gray-900 px-3 py-2 text-sm font-medium text-white shadow-md opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">Share</span>
                </button>
                <button onClick={() => setIsSendModalOpen(true)} className="group relative p-2 rounded-full text-gray-300 bg-gray-800/80 hover:bg-sky-500/20 hover:text-sky-300 transition-colors" title="Send Documents">
                  <SendIcon />
                  <span className="absolute right-full mr-3 w-auto min-w-max rounded-md bg-gray-900 px-3 py-2 text-sm font-medium text-white shadow-md opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">Send Docs</span>
                </button>
              </div>
            )}

            {!isPublicView && <SearchModal isOpen={isSearchModalOpen} onClose={() => setIsSearchModalOpen(false)} />}
            <ShareModal isOpen={isShareModalOpen} onClose={() => setIsShareModalOpen(false)} />
            <SendDocumentsModal isOpen={isSendModalOpen} onClose={() => setIsSendModalOpen(false)} />
            <BottomNav activeSectionIndex={activeSectionIndex} onSectionChange={setActiveSectionIndex} />
          </div>
        </EditModeProvider>
      </ProfileProvider>
    </AuthProvider>
  );
};

export default App;