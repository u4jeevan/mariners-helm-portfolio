
import React from 'react';
import type { VesselExperience } from '../types';
import VesselCard from './VesselCard';

interface VesselDetailModalProps {
  vessel: VesselExperience | null;
  onClose: () => void;
  isPublicView: boolean;
}

const CloseIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
    </svg>
);

const VesselDetailModal: React.FC<VesselDetailModalProps> = ({ vessel, onClose, isPublicView }) => {
  if (!vessel) return null;

  return (
    <div
      className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-sm"
        onClick={e => e.stopPropagation()}
      >
         <button
            onClick={onClose}
            className="absolute -top-10 right-0 z-10 p-2 rounded-full text-white bg-black/50 hover:bg-white/20 transition-colors"
            aria-label="Close vessel details"
          >
            <CloseIcon />
         </button>
        <VesselCard vessel={vessel} isPublicView={isPublicView} />
      </div>
    </div>
  );
};

export default VesselDetailModal;
