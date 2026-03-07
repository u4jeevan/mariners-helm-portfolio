import React from 'react';
import { APP_VERSION } from '../constants';


const Footer: React.FC = () => {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="bg-black border-t border-gray-800/50">
      <div className="container mx-auto px-6 py-8 text-center text-gray-500">
        <p className="text-sm">&copy; {currentYear} Jeevan V Damien. All Rights Reserved.</p>
        <p className="mt-1 text-xs">Version {APP_VERSION}</p>
      </div>
    </footer>
  );
};

export default Footer;