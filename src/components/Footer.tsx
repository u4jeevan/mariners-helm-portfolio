import React, { useState, useEffect } from 'react';
import { getFunTechFact } from '../services/geminiService';
import { APP_VERSION } from '../constants';

const LightbulbIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2 text-yellow-300" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
  </svg>
);

const RefreshIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M4 4v5h5M20 20v-5h-5M4 4l1.5 1.5A9 9 0 0121.66 12M20 20l-1.5-1.5A9 9 0 002.34 12" />
    </svg>
);


const Footer: React.FC = () => {
  const currentYear = new Date().getFullYear();
  const [fact, setFact] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const fetchFact = async () => {
    setLoading(true);
    setError(null);
    try {
      const newFact = await getFunTechFact();
      setFact(newFact);
    } catch (e) {
      if (e instanceof Error) {
        setError(e.message);
      } else {
        setError('An unknown error occurred.');
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFact();
  }, []);

  return (
    <footer className="bg-black border-t border-gray-800/50">
      <div className="container mx-auto px-6 py-8 text-center text-gray-500">
        <div className="mb-6 min-h-[60px] flex flex-col items-center justify-center">
            <div className="flex items-center text-yellow-300 mb-2">
                <LightbulbIcon />
                <h4 className="font-semibold text-sm uppercase tracking-wider">Fun Tech Fact</h4>
            </div>
            {loading && <p>Generating a fun fact...</p>}
            {error && <p className="text-red-400">{error}</p>}
            {fact && !loading && !error && (
                <blockquote className="max-w-2xl mx-auto">
                    <p className="italic">"{fact}"</p>
                </blockquote>
            )}
        </div>
        <button 
            onClick={fetchFact}
            disabled={loading}
            className="flex items-center gap-2 mx-auto text-xs px-3 py-1.5 border border-gray-700 rounded-full hover:bg-gray-800 hover:text-white transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
           <RefreshIcon />
           Get Another Fact
        </button>
        <p className="mt-6 text-sm">&copy; {currentYear} Jeevan V Damien. All Rights Reserved.</p>
        <p className="mt-1 text-xs">Version {APP_VERSION}</p>
      </div>
    </footer>
  );
};

export default Footer;