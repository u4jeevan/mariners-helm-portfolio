
import React, { useState, useEffect } from 'react';

const HomeIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" /></svg>;
const ExperienceIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" /></svg>;
const CertificatesIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>;
const EducationIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path d="M12 14l9-5-9-5-9 5 9 5z" /><path d="M12 14l6.16-3.422a12.083 12.083 0 01.665 6.479A11.952 11.952 0 0012 20.055a11.952 11.952 0 00-6.824-2.998 12.078 12.078 0 01.665-6.479L12 14z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 14l9-5-9-5-9 5 9 5zm0 0v6" /></svg>;
const FamilyIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" /></svg>;

interface BottomNavProps {
    activeSectionIndex: number;
    onSectionChange: (index: number) => void;
}

const BottomNav: React.FC<BottomNavProps> = ({ activeSectionIndex, onSectionChange }) => {
    const sections = ['home', 'experience', 'certificates', 'education', 'family'];

    const navLinks = [
        { href: '#home', label: 'Home', icon: <HomeIcon />, id: 'home' },
        { href: '#experience', label: 'Work', icon: <ExperienceIcon />, id: 'experience' },
        { href: '#certificates', label: 'Certs', icon: <CertificatesIcon />, id: 'certificates' },
        { href: '#education', label: 'Edu', icon: <EducationIcon />, id: 'education' },
        { href: '#family', label: 'Family', icon: <FamilyIcon />, id: 'family' },
    ];

    return (
        <nav className="fixed bottom-0 left-0 right-0 z-50 lg:hidden bg-black/80 backdrop-blur-md border-t border-sky-900/40 px-2 pb-safe-offset-2 pt-2">
            <div className="flex justify-around items-center">
                {navLinks.map((link, index) => (
                    <button
                        key={link.id}
                        onClick={() => onSectionChange(index)}
                        className={`flex flex-col items-center p-2 transition-all duration-300 ${activeSectionIndex === index ? 'text-sky-400' : 'text-gray-500'
                            }`}
                    >
                        <span className={`transition-transform duration-300 ${activeSectionIndex === index ? 'scale-110' : 'scale-100'}`}>
                            {link.icon}
                        </span>
                        <span className="text-[10px] mt-1 font-medium">{link.label}</span>
                    </button>
                ))}
            </div>
        </nav>
    );
};

export default BottomNav;
