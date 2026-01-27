import React from 'react';
import type { VesselExperience } from '../types';

interface VesselCardProps {
  vessel: VesselExperience;
  onEdit?: (vessel: VesselExperience) => void;
  onDelete?: () => void;
  isPublicView: boolean;
}

const EditIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.5L16.732 3.732z" />
    </svg>
);

const DeleteIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
    </svg>
);

const VesselCard: React.FC<VesselCardProps> = ({ vessel, onEdit, onDelete, isPublicView }) => {
  const calculateServicePeriod = (start: string, end: string): string => {
    const startDate = new Date(start);
    const endDate = new Date(end);
    if (isNaN(startDate.getTime()) || isNaN(endDate.getTime())) return 'N/A';
    
    const diffTime = endDate.getTime() - startDate.getTime();
    const totalDays = Math.round(diffTime / (1000 * 60 * 60 * 24)) + 1;

    if (totalDays <= 0) return '0 days';

    const months = Math.floor(totalDays / 30.4375);
    const days = Math.round(totalDays % 30.4375);

    const resultParts: string[] = [];
    if (months > 0) {
      resultParts.push(`${months} mo`);
    }
    if (days > 0) {
      resultParts.push(`${days} days`);
    }
    
    return resultParts.length > 0 ? resultParts.join(', ') : '0 days';
  };

  const formatDate = (dateString: string): string => {
    if (!dateString) return 'N/A';
    return new Date(dateString + 'T00:00:00Z').toLocaleDateString('en-GB', { timeZone: 'UTC' }).replace(/\//g, '-');
  };

  const servicePeriod = calculateServicePeriod(vessel.serviceStart, vessel.serviceEnd);
  
  const documents = [
    { label: 'Passport', url: vessel.passportUrl },
    { label: 'CDC', url: vessel.cdcUrl },
    { label: 'Contract', url: vessel.contractUrl },
    { label: 'Salary Slip', url: vessel.salarySlipUrl },
  ].filter(doc => doc.url);

  return (
    <div className="relative bg-gray-900/50 rounded-2xl overflow-hidden glow-border flex flex-col h-full transform hover:-translate-y-2 transition-transform duration-300 shadow-lg shadow-sky-900/20 group">
      {!isPublicView && onEdit && onDelete && (
        <div className="absolute top-3 right-3 z-10 flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
            <button 
              onClick={() => onEdit(vessel)}
              className="p-2 rounded-full bg-black/50 text-sky-300 hover:bg-sky-500 hover:text-white transition-colors"
              aria-label={`Edit ${vessel.name}`}
            >
                <EditIcon />
            </button>
            <button 
              onClick={onDelete}
              className="p-2 rounded-full bg-black/50 text-red-400 hover:bg-red-500 hover:text-white transition-colors"
              aria-label={`Delete ${vessel.name}`}
            >
                <DeleteIcon />
            </button>
        </div>
      )}
      <img src={vessel.image} alt={vessel.name} className="w-full h-48 object-cover" />
      <div className="p-6 flex flex-col flex-grow">
        <h3 className="text-xl font-bold text-white mb-1">{vessel.name}</h3>
        {vessel.company && <p className="text-sm text-gray-400 mb-2">{vessel.company}</p>}
        <p className="text-sky-400 font-semibold mb-4">{vessel.rank}</p>
        
        <div className="border-t border-gray-700/50 pt-4 mt-auto space-y-3 text-sm">
          <div className="flex justify-between items-start">
            <span className="text-gray-400 shrink-0 mr-4">Sea Service:</span>
            <span className="font-medium text-white text-right">{formatDate(vessel.serviceStart)} to {formatDate(vessel.serviceEnd)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-400">Days Onboard:</span>
            <span className="font-bold text-sky-300">{servicePeriod}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-400">IMO:</span>
            <span className="font-medium text-white">{vessel.imo}</span>
          </div>
           <div className="flex justify-between">
            <span className="text-gray-400">Flag:</span>
            <span className="font-medium text-white">{vessel.flag}</span>
          </div>
          <div className="flex justify-between items-start">
            <span className="text-gray-400 shrink-0 mr-4">Main Engine:</span>
            <span className="font-medium text-white text-right">{vessel.mainEngine}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-400">GRT / NRT:</span>
            <span className="font-medium text-white">{vessel.grtNrt}</span>
          </div>
        </div>
      </div>
      {!isPublicView && documents.length > 0 && (
        <div className="border-t border-gray-700/50 px-6 py-4">
          <h4 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">Documents</h4>
          <div className="flex justify-start items-center gap-2 flex-wrap">
            {documents.map(doc => (
              <a
                key={doc.label}
                href={doc.url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 text-xs px-3 py-1.5 bg-sky-900/50 text-sky-300 rounded-full hover:bg-sky-900 hover:text-white transition-colors"
                aria-label={`View ${doc.label}`}
              >
                <span>{doc.label}</span>
              </a>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default VesselCard;