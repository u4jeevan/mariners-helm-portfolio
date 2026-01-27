import React, { useState, useEffect } from 'react';
import { getMarketRates } from '../services/geminiService';
import type { MarketDataItem } from '../types';

const TickerItem: React.FC<{ item: MarketDataItem }> = ({ item }) => (
  <div className="inline-flex items-center mx-6">
    <span className="text-gray-400 font-semibold">{item.name}:</span>
    <span className="text-white ml-2">{item.value}</span>
    <span className={`ml-2 font-medium flex items-center ${item.isPositive ? 'text-green-400' : 'text-red-400'}`}>
      {item.isPositive ? (
        <svg className="w-3 h-3 mr-1" fill="currentColor" viewBox="0 0 20 20" aria-hidden="true"><path fillRule="evenodd" d="M10 17a.75.75 0 01-.75-.75V5.612L6.22 8.64a.75.75 0 11-1.06-1.06l4.25-4.25a.75.75 0 011.06 0l4.25 4.25a.75.75 0 01-1.06 1.06L10.75 5.612V16.25A.75.75 0 0110 17z" clipRule="evenodd" /></svg>
      ) : (
        <svg className="w-3 h-3 mr-1" fill="currentColor" viewBox="0 0 20 20" aria-hidden="true"><path fillRule="evenodd" d="M10 3a.75.75 0 01.75.75v10.638l3.03-3.03a.75.75 0 011.06 1.06l-4.25 4.25a.75.75 0 01-1.06 0L5.72 12.47a.75.75 0 011.06-1.06l3.03 3.03V3.75A.75.75 0 0110 3z" clipRule="evenodd" /></svg>
      )}
      {item.change}
    </span>
  </div>
);

const Ticker: React.FC = () => {
  const [marketData, setMarketData] = useState<MarketDataItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        setError(null);
        setIsLoading(true);
        const data = await getMarketRates();
        setMarketData(data);
      } catch (err) {
        if (err instanceof Error) {
          setError(err.message);
        } else {
          setError("An unknown error occurred.");
        }
      } finally {
        setIsLoading(false);
      }
    };
    fetchData();
  }, []);

  const today = new Date().toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  });

  const renderContent = () => {
    if (isLoading) {
      return <div className="py-2.5 text-center w-full text-gray-400">Fetching latest market data...</div>;
    }
    if (error) {
      return <div className="py-2.5 text-center w-full text-red-400">{error}</div>;
    }
    if (marketData.length > 0) {
      // Duplicate the array for a seamless scrolling effect
      const tickerContent = [...marketData, ...marketData];
      return (
        <div className="py-2.5 animate-scroll-left whitespace-nowrap group-hover:[animation-play-state:paused]">
          <div className="inline-flex items-center mx-6">
            <span className="text-gray-400 font-semibold">LIVE RATES:</span>
            <span className="text-white ml-2">{today}</span>
          </div>
          {tickerContent.map((item, index) => (
            <TickerItem key={`${item.name}-${index}`} item={item} />
          ))}
        </div>
      );
    }
    return <div className="py-2.5 text-center w-full text-gray-500">No market data available.</div>;
  };

  return (
    <>
      <style>{`
        @keyframes scroll-left {
          0% {
            transform: translateX(0%);
          }
          100% {
            transform: translateX(-50%);
          }
        }
        .animate-scroll-left {
          animation: scroll-left 40s linear infinite;
        }
      `}</style>
      <div className="fixed top-[60px] right-0 left-0 z-40 bg-black/80 backdrop-blur-sm border-b border-t border-gray-800/50 group" role="marquee">
        <div className="relative flex overflow-x-hidden text-sm">
          {renderContent()}
        </div>
      </div>
    </>
  );
};

export default Ticker;