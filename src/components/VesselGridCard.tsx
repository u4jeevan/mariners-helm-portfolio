import React from 'react';
import type { VesselExperience } from '../types';
import { calculateServicePeriod } from '../utils';

interface VesselGridCardProps {
  vessel: VesselExperience;
  onClick: () => void;
}

const VesselGridCard: React.FC<VesselGridCardProps> = ({ vessel, onClick }) => {
  return (
    <button
      onClick={onClick}
      className="bg-gray-900/50 rounded-lg overflow-hidden glow-border text-left w-full h-full transform hover:-translate-y-1 transition-transform duration-300 shadow-lg shadow-sky-900/20 group focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-black focus:ring-sky-500"
    >
      <img src={vessel.image} alt={vessel.name} className="w-full h-24 object-cover" />
      <div className="p-3">
        <h4 className="text-sm font-bold text-white truncate group-hover:text-sky-400 transition-colors">{vessel.name}</h4>
        {vessel.company && <p className="text-xs text-gray-400 truncate">{vessel.company}</p>}
        <p className="text-xs text-sky-400">{vessel.rank}</p>
        <p className="text-xs text-gray-300 mt-1 font-medium bg-gray-800/50 inline-block px-1.5 py-0.5 rounded">
          {calculateServicePeriod(vessel.serviceStart, vessel.serviceEnd)}
        </p>
      </div>
    </button>
  );
};

export default VesselGridCard;