import React, { useState, useEffect, useCallback, useMemo } from 'react';
import Section from './Section';
import VesselCard from './VesselCard';
import VesselFormModal from './VesselFormModal';
import ConfirmationModal from './ConfirmationModal';
import { VESSEL_EXPERIENCE_DATA } from '../constants';
import type { VesselExperience as VesselExperienceType } from '../types';
import { useAuth } from '../contexts/AuthContext';
import { useEditMode } from '../contexts/EditModeContext';
import { firestore } from '../services/firebase';
import VesselGridCard from './VesselGridCard';
import VesselDetailModal from './VesselDetailModal';


const AddIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
    </svg>
);

const ChevronLeftIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
    </svg>
);

const ChevronRightIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
    </svg>
);

const Experience: React.FC<{ isPublicView: boolean }> = ({ isPublicView }) => {
  const { user } = useAuth();
  const { isEditMode } = useEditMode();
  const [vessels, setVessels] = useState<VesselExperienceType[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingVessel, setEditingVessel] = useState<VesselExperienceType | null>(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [confirmModalState, setConfirmModalState] = useState({ isOpen: false, vesselId: '' });
  const [detailModalVessel, setDetailModalVessel] = useState<VesselExperienceType | null>(null);


  const getVisibleSlides = useCallback(() => {
    if (typeof window === 'undefined') return 3;
    if (window.innerWidth >= 1024) return 3; // lg
    if (window.innerWidth >= 768) return 2; // md
    return 1;
  }, []);

  const [visibleSlides, setVisibleSlides] = useState(getVisibleSlides());

  useEffect(() => {
    const fetchVessels = async () => {
      if (!user) {
        setVessels(VESSEL_EXPERIENCE_DATA);
        setIsLoading(false);
        return;
      }
      
      try {
        setIsLoading(true);
        const vesselsCollectionRef = firestore.collection(`users/${user.uid}/vessels`);
        const q = vesselsCollectionRef.orderBy('serviceStart', 'desc');
        const querySnapshot = await q.get();
        const userVessels = querySnapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data(),
        } as VesselExperienceType));
        
        setVessels(userVessels);
      } catch (error) {
        console.error("Error fetching vessel data from Firestore:", error);
        setVessels(VESSEL_EXPERIENCE_DATA); // Fallback on error
      } finally {
        setIsLoading(false);
      }
    };

    fetchVessels();
  }, [user]);
  
  const allRanks = ['All Ranks', ...new Set(vessels.map(exp => exp.rank))];
  const [selectedRank, setSelectedRank] = useState(allRanks[0]);

  const filteredExperience = selectedRank === 'All Ranks' 
    ? vessels 
    : vessels.filter(exp => exp.rank === selectedRank);
    
  const rankSuggestions = useMemo(() => [...new Set(vessels.map(v => v.rank))].sort(), [vessels]);
  const flagSuggestions = useMemo(() => [...new Set(vessels.map(v => v.flag))].sort(), [vessels]);
  const mainEngineSuggestions = useMemo(() => [...new Set(vessels.map(v => v.mainEngine))].sort(), [vessels]);
  const companySuggestions = useMemo(() => [...new Set(vessels.map(v => v.company).filter(c => c))].sort() as string[], [vessels]);


  useEffect(() => {
    const handleResize = () => setVisibleSlides(getVisibleSlides());
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [getVisibleSlides]);

  const maxIndex = Math.max(0, filteredExperience.length - visibleSlides);

  useEffect(() => {
    if (currentIndex > maxIndex) {
      setCurrentIndex(maxIndex);
    }
  }, [visibleSlides, filteredExperience.length, currentIndex, maxIndex]);

  useEffect(() => {
    setCurrentIndex(0);
    setSelectedRank('All Ranks');
  }, [vessels]);

  useEffect(() => {
    setCurrentIndex(0);
  }, [selectedRank]);


  const goToPrevious = useCallback(() => {
    setCurrentIndex(prev => Math.max(0, prev - 1));
  }, []);

  const goToNext = useCallback(() => {
    setCurrentIndex(prev => Math.min(maxIndex, prev + 1));
  }, [maxIndex]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') goToPrevious();
      if (e.key === 'ArrowRight') goToNext();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [goToPrevious, goToNext]);


  const handleOpenAddModal = () => {
    setEditingVessel(null);
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (vessel: VesselExperienceType) => {
    setEditingVessel(vessel);
    setIsModalOpen(true);
  };
  
  const promptDeleteVessel = (vesselId: string) => {
    setConfirmModalState({ isOpen: true, vesselId });
  };
  
  const handleConfirmDeleteVessel = async () => {
    if (!user || !confirmModalState.vesselId) return;

    try {
      const vesselDocRef = firestore.collection(`users/${user.uid}/vessels`).doc(confirmModalState.vesselId);
      await vesselDocRef.delete();
      setVessels(prev => prev.filter(v => v.id !== confirmModalState.vesselId));
    } catch (error) {
      console.error("Error deleting document from Firestore: ", error);
      alert("Failed to delete vessel. Please try again.");
    } finally {
      setConfirmModalState({ isOpen: false, vesselId: '' });
    }
  };
  
  const handleSaveVessel = async (vesselData: Omit<VesselExperienceType, 'id'>) => {
    if (!user) return;

    const dataToSave = { ...vesselData };

    if (editingVessel && editingVessel.id) {
        try {
          const vesselDocRef = firestore.collection(`users/${user.uid}/vessels`).doc(editingVessel.id);
          await vesselDocRef.set(dataToSave);
          setVessels(prev => prev.map(v => v.id === editingVessel.id ? { ...dataToSave, id: editingVessel.id } : v));
        } catch (error) {
          console.error("Error updating document in Firestore: ", error);
          alert("Failed to update vessel. Please try again.");
        }
    } else {
        try {
          const vesselsCollectionRef = firestore.collection(`users/${user.uid}/vessels`);
          const newDocRef = await vesselsCollectionRef.add(dataToSave);
          const newVessel = { ...dataToSave, id: newDocRef.id };
          setVessels(prev => [newVessel, ...prev]);
        } catch (error) {
          console.error("Error adding document to Firestore: ", error);
          alert("Failed to add new vessel. Please try again.");
        }
    }
    setIsModalOpen(false);
    setEditingVessel(null);
  };

  const calculateTotalSeaTime = (experiences: VesselExperienceType[]): { months: number, days: number } => {
    let totalDays = 0;
    experiences.forEach(exp => {
      const startDate = new Date(exp.serviceStart);
      const endDate = new Date(exp.serviceEnd);
      if (!isNaN(startDate.getTime()) && !isNaN(endDate.getTime())) {
          const diffTime = endDate.getTime() - startDate.getTime();
          totalDays += Math.round(diffTime / (1000 * 60 * 60 * 24)) + 1;
      }
    });
    const totalMonths = Math.floor(totalDays / 30.4375);
    const remainingDays = Math.round(totalDays % 30.4375);
    return { months: totalMonths, days: remainingDays };
  };
  const totalSeaTime = calculateTotalSeaTime(filteredExperience);
  
  return (
    <Section id="experience" tag="Ship Experience" title="Vessel Experience & Optimization">
        <div className="max-w-5xl mx-auto flex flex-col sm:flex-row justify-center items-center gap-4 mb-12">
            <div className="relative w-full sm:w-auto">
                <select 
                  className="appearance-none w-full sm:w-48 bg-gray-800/50 border border-sky-800/50 text-white px-4 py-3 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500"
                  value={selectedRank}
                  onChange={(e) => setSelectedRank(e.target.value)}
                  aria-label="Filter by rank"
                >
                    {allRanks.map(rank => <option key={rank} value={rank}>{rank}</option>)}
                </select>
                <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2 text-gray-400">
                    <svg className="fill-current h-4 w-4" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20"><path d="M9.293 12.95l.707.707L15.657 8l-1.414-1.414L10 10.828 5.757 6.586 4.343 8z"/></svg>
                </div>
            </div>
             {user && (
                <>
                    {isEditMode && (
                      <button
                          className="w-full sm:w-auto flex items-center justify-center bg-sky-500 text-white font-semibold px-4 py-3 rounded-lg hover:bg-sky-600 transition-all duration-300 shadow-lg shadow-sky-500/30"
                          onClick={handleOpenAddModal}
                      >
                          <AddIcon />
                          Add Vessel
                      </button>
                    )}
                    <div className="bg-gray-800/50 border border-sky-800/50 text-white px-4 py-3 rounded-lg w-full sm:w-auto text-center">
                        Sea Time ({selectedRank === 'All Ranks' ? 'Total' : selectedRank}): {totalSeaTime.months} mo, {totalSeaTime.days} days
                    </div>
                </>
             )}
        </div>
        
        {isLoading ? (
            <div className="text-center text-gray-400">Loading experience data...</div>
        ) : filteredExperience.length > 0 ? (
          <div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 md:hidden">
              {filteredExperience.map((vessel) => (
                <VesselGridCard
                  key={`grid-${vessel.id}`}
                  vessel={vessel}
                  onClick={() => setDetailModalVessel(vessel)}
                />
              ))}
            </div>

            <div className="relative hidden md:block">
              <div className="overflow-hidden">
                  <div 
                      className="flex transition-transform duration-500 ease-in-out -mx-2" 
                      style={{ transform: `translateX(-${currentIndex * (100 / visibleSlides)}%)` }}
                  >
                      {filteredExperience.map((vessel) => (
                        <div key={vessel.id} className="w-full md:w-1/2 lg:w-1/3 flex-shrink-0 px-2">
                          <VesselCard 
                              vessel={vessel} 
                              onEdit={user && isEditMode && !isPublicView ? () => handleOpenEditModal(vessel) : undefined} 
                              onDelete={user && isEditMode && !isPublicView ? () => promptDeleteVessel(vessel.id) : undefined}
                              isPublicView={isPublicView}
                          />
                        </div>
                      ))}
                  </div>
              </div>

              {filteredExperience.length > visibleSlides && (
                  <>
                      <button 
                          onClick={goToPrevious}
                          disabled={currentIndex === 0}
                          className="absolute top-1/2 -left-4 md:-left-6 transform -translate-y-1/2 bg-black/50 backdrop-blur-sm p-3 rounded-full text-white hover:bg-sky-500/50 transition-all z-20 focus:outline-none focus:ring-2 focus:ring-sky-500 disabled:opacity-50 disabled:cursor-not-allowed"
                          aria-label="Previous vessel"
                      >
                          <ChevronLeftIcon />
                      </button>
                      <button 
                          onClick={goToNext}
                          disabled={currentIndex === maxIndex}
                          className="absolute top-1/2 -right-4 md:-right-6 transform -translate-y-1/2 bg-black/50 backdrop-blur-sm p-3 rounded-full text-white hover:bg-sky-500/50 transition-all z-20 focus:outline-none focus:ring-2 focus:ring-sky-500 disabled:opacity-50 disabled:cursor-not-allowed"
                          aria-label="Next vessel"
                      >
                          <ChevronRightIcon />
                      </button>
                  </>
              )}

              <div className="flex justify-center items-center space-x-2 mt-6">
                  {Array.from({ length: maxIndex + 1 }).map((_, index) => (
                      <button
                          key={index}
                          onClick={() => setCurrentIndex(index)}
                          className={`h-2 rounded-full transition-all duration-300 ${currentIndex === index ? 'w-6 bg-sky-400' : 'w-2 bg-gray-600'}`}
                          aria-label={`Go to slide page ${index + 1}`}
                      />
                  ))}
              </div>
            </div>
          </div>
        ) : (
          <div className="mt-12 text-center text-gray-500">
            <p>No experience records found. Try selecting a different rank {user && isEditMode ? 'or adding a new vessel.' : '.'}</p>
          </div>
        )}

        <VesselFormModal
            isOpen={isModalOpen}
            onClose={() => setIsModalOpen(false)}
            onSave={handleSaveVessel}
            vessel={editingVessel}
            rankSuggestions={rankSuggestions}
            flagSuggestions={flagSuggestions}
            mainEngineSuggestions={mainEngineSuggestions}
            companySuggestions={companySuggestions}
        />
        <ConfirmationModal
            isOpen={confirmModalState.isOpen}
            onClose={() => setConfirmModalState({ isOpen: false, vesselId: '' })}
            onConfirm={handleConfirmDeleteVessel}
            title="Confirm Deletion"
            message="Are you sure you want to delete this vessel experience? This action cannot be undone."
        />
        <VesselDetailModal
            vessel={detailModalVessel}
            onClose={() => setDetailModalVessel(null)}
            isPublicView={isPublicView}
        />
    </Section>
  );
};

export default Experience;