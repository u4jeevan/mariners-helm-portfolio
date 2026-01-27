import React from 'react';
import type { EducationItem } from '../types';

interface EducationCardProps {
  item: EducationItem;
  isActive: boolean;
}

const EducationCard: React.FC<EducationCardProps> = ({ item, isActive }) => {
  return (
    <div className={`p-6 rounded-xl transition-all duration-300 ${
      isActive
        ? 'bg-gray-800/50 glow-border'
        : 'bg-gray-900/50 border border-gray-800 hover:border-gray-700'
    }`}>
      <div className="flex items-center gap-4 mb-2">
         <div className="bg-sky-900/50 p-2 rounded-md">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-sky-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path d="M12 14l9-5-9-5-9 5 9 5z" /><path d="M12 14l6.16-3.422a12.083 12.083 0 01.665 6.479A11.952 11.952 0 0012 20.055a11.952 11.952 0 00-6.824-2.998 12.078 12.078 0 01.665-6.479L12 14z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 14l9-5-9-5-9 5 9 5zm0 0v6" /></svg>
        </div>
        <div>
          <h3 className="text-lg font-bold text-white">{item.degree}</h3>
          <p className="text-sm text-sky-400">{item.institution}</p>
        </div>
      </div>
      <p className="text-gray-400 text-sm">{item.details}</p>
    </div>
  );
};

export default EducationCard;
