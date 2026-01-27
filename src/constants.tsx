import React from 'react';
// Fix: Import HoldingWithMarketData type.
import type { UserProfile, EducationItem, AboutPoint, Role, VesselExperience, FamilyMember, Holding, HoldingWithMarketData, EducationRecord } from './types';

export const APP_VERSION = "1.0.0";

// --- ICONS ---
const VesselIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-sky-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" /><path strokeLinecap="round" strokeLinejoin="round" d="M12 21V3" /></svg>;
const PropulsionIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-sky-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066 2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" /><path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /></svg>;
const CertifiedIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-sky-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" /></svg>;
const GlobalIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-sky-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M3.055 11H5a2 2 0 012 2v1a2 2 0 002 2h10a2 2 0 002-2v-1a2 2 0 012-2h1.945M7.724 7.724l-.09.09a2 2 0 01-2.828 0l.09-.09a2 2 0 012.828 0z" /><path strokeLinecap="round" strokeLinejoin="round" d="M12 21a9 9 0 100-18 9 9 0 000 18zM12 3v1m0 16v1m-6.364-2.364l.707-.707M6.343 6.343l.707.707m10.607 10.607l-.707-.707M17.657 6.343l-.707.707" /></svg>;

// --- DEFAULT FAMILY DATA ---
export const DEFAULT_FAMILY_MEMBERS: FamilyMember[] = [
    { 
      id: 'me', name: 'Jeevan V Damien', relation: 'Me', avatar: 'https://i.pravatar.cc/150?u=jeevan', occupation: 'Marine Engineer / App Developer', companyOrSchool: 'Self-Employed', dateOfBirth: '1988-05-20',
      officialDocuments: [
        { id: 'doc1', name: 'Indian Passport', number: 'Z1234567', issueDate: '2020-01-15', expiryDate: '2030-01-14', issuingAuthority: 'Govt. of India' },
        { id: 'doc2', name: 'Aadhar', number: '**** **** 1234' },
      ],
      bankAccounts: [
        { id: 'bank1', bankName: 'HDFC Bank', accountNumber: '**** **** 5678', ifscCode: 'HDFC0001234', accountType: 'NRE' }
      ],
      vehicles: [
        { id: 'veh1', name: 'Royal Enfield Classic', registrationNumber: 'KL 07 XX 1234', type: 'Bike', documents: [
          { id: 'vd1', name: 'Insurance', issueDate: '2024-03-20', expiryDate: '2025-03-19' }
        ]}
      ],
      policies: [
        { id: 'pol1', policyName: 'Term Life Insurance', provider: 'LIC India', type: 'Life' }
      ],
      educationRecords: [
        { id: 'edu_rec1', name: 'Sathyabama Institute of Science and Technology', year: '2005-2009', grade: 'First Class' },
        { id: 'edu_rec2', name: 'Marthoma Public School', year: '2004-2005', grade: 'Distinction' }
      ]
    },
    { id: 'father', name: 'J C Damien', relation: 'Father', avatar: 'https://i.pravatar.cc/150?u=father', occupation: 'Retired', companyOrSchool: 'Government Service', dateOfBirth: '1955-01-15' },
    { id: 'mother', name: 'Beena Xavier K', relation: 'Mother', avatar: 'https://i.pravatar.cc/150?u=mother', occupation: 'Homemaker', dateOfBirth: '1960-03-25' },
    { id: 'wife', name: 'Jisna Jaison T', relation: 'Wife', avatar: 'https://i.pravatar.cc/150?u=jisna', occupation: 'Teacher', companyOrSchool: 'Private School', dateOfBirth: '1990-08-10', educationRecords: [ { id: 'edu_rec3', name: 'St. Teresa\'s College', year: '2008-2011', grade: 'First Class' }] },
    { id: 'brother', name: 'Kevin V Damien', relation: 'Brother', avatar: 'https://i.pravatar.cc/150?u=kevin', occupation: 'Software Engineer', companyOrSchool: 'Tech Corp', dateOfBirth: '1992-12-05' },
    { id: 'son', name: 'Jerome V Jeevan', relation: 'Son', avatar: 'https://i.pravatar.cc/150?u=jerome', companyOrSchool: 'Elementary School', dateOfBirth: '2018-06-01' },
    { id: 'daughter', name: 'Jessica Mary Jeevan', relation: 'Daughter', avatar: 'https://i.pravatar.cc/150?u=jessica', companyOrSchool: 'Preschool', dateOfBirth: '2021-11-22' },
];

// --- EDUCATION SECTION ---
export const EDUCATION_DATA: EducationItem[] = [
  {
    id: "edu1",
    year: "2010-2011",
    degree: "Graduate Marine Engineering",
    institution: "Marine Engineering Training Institute, Kochi",
    details: "1 year GME course at METI, Cochin Shipyard Limited",
    certificateUrl: "",
  },
  {
    id: "edu2",
    year: "2005-2009",
    degree: "Bachelor of Engineering Mechanical",
    institution: "Sathyabama Institute of Science and Technology, Chennai, TN",
    details: "4 Year of B.E Mechanical Engineering",
    certificateUrl: "",
  },
  {
    id: "edu3",
    year: "2004-2005",
    degree: "Central Board of Secondary Education, 12th",
    institution: "Marthoma Public School, Kochi",
    details: "Cleared with Distinction",
    certificateUrl: "",
  },
    {
    id: "edu4",
    year: "2002-2003",
    degree: "Central Board of Secondary Education, 10th",
    institution: "Naval Public School, Kochi",
    details: "Cleared with Distinction",
    certificateUrl: "",
  },
];


// --- DEFAULT USER PROFILE DATA ---
export const DEFAULT_USER_PROFILE: UserProfile = {
  name: "Jeevan V Damien",
  roles: [
    {
      title: "Marine Engineer",
      description: "Specialized in marine propulsion systems and vessel optimization with over 6 years of experience in maritime engineering.",
      image: "https://i.imgur.com/qL8nFzY.jpeg"
    },
    {
      title: "App Developer",
      description: "Passionate about creating innovative software and app solutions and user-friendly applications.",
      image: "https://images.unsplash.com/photo-1534972195531-d756b9bfa9f2?q=80&w=2070&auto=format&fit=crop"
    },
    {
      title: "Bike Rider",
      description: "Enthusiastic about exploring new trails and adventures on two wheels.",
      image: "https://images.unsplash.com/photo-1623835741633-de11b402377b?q=80&w=2070&auto=format&fit=crop"
    },
    {
      title: "Family Man",
      description: "Dedicated to maintaining a healthy work-life balance and spending quality time with family.",
      image: "https://images.unsplash.com/photo-1541643600914-78b084683601?q=80&w=1904&auto=format&fit=crop"
    }
  ],
  contact: {
    phone: "+91 99959 05647",
    email: "u4jeevan@gmail.com",
    address: "4A, Skypark Residency,\nNorth Janatha Road, Palarivattom,\nKochi, Kerala - 682025,\nIndia"
  },
  aboutTitle: "Passionate About Maritime Innovation",
  aboutDescription: "With a decade of experience in marine engineering, I specialize in designing and optimizing marine propulsion systems. My work focuses on improving vessel efficiency and reducing environmental impact.",
  family: DEFAULT_FAMILY_MEMBERS,
  education: EDUCATION_DATA,
};

// --- ABOUT SECTION ---
export const ABOUT_IMAGE = "https://images.unsplash.com/photo-1554415707-6e8cfc93fe23?q=80&w=2070&auto=format&fit=crop&ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D";
export const ABOUT_POINTS: AboutPoint[] = [
    { title: "Vessel Design", icon: <VesselIcon /> },
    { title: "Propulsion Systems", icon: <PropulsionIcon /> },
    { title: "Certified Engineer", icon: <CertifiedIcon /> },
    { title: "Global Projects", icon: <GlobalIcon /> }
];

// --- VESSEL EXPERIENCE SECTION ---
export const VESSEL_EXPERIENCE_DATA: VesselExperience[] = [
  {
    id: "1",
    image: "https://images.unsplash.com/photo-1541692383815-9a4a4282f429?q=80&w=2070&auto=format&fit=crop",
    name: "MV Ever Ace",
    company: "Evergreen Marine Corp.",
    rank: "Third Engineer",
    serviceStart: "2024-05-15",
    serviceEnd: "2024-10-20",
    imo: "9893890",
    flag: "Panama",
    mainEngine: "Wärtsilä 11X92-B",
    grtNrt: "235,579 / 121,000",
    flyOutDate: "2024-05-14",
    flyInDate: "2024-10-22",
  },
  {
    id: "2",
    image: "https://images.unsplash.com/photo-1610490033481-2c98d63a8e99?q=80&w=2070&auto=format&fit=crop",
    name: "CMA CGM Jacques Saadé",
    company: "CMA CGM Group",
    rank: "Fourth Engineer",
    serviceStart: "2020-09-23",
    serviceEnd: "2021-04-10",
    imo: "9839179",
    flag: "France",
    mainEngine: "WinGD 12X92DF (LNG)",
    grtNrt: "236,583 / 118,000",
  },
  {
    id: "3",
    image: "https://images.unsplash.com/photo-1525962599934-1421591aa298?q=80&w=2070&auto=format&fit=crop",
    name: "MS Mærsk Mc-Kinney Møller",
    company: "Maersk Line",
    rank: "Trainee Marine Engineer",
    serviceStart: "2019-05-01",
    serviceEnd: "2019-11-15",
    imo: "9619907",
    flag: "Denmark",
    mainEngine: "MAN B&W 8S80ME-C 9.2",
    grtNrt: "194,849 / 93,754",
  },
];

// --- HOLDINGS SECTION ---
// Fix: Changed type to HoldingWithMarketData[] to match component state.
export const DEFAULT_HOLDINGS_DATA: HoldingWithMarketData[] = [
  {
    id: '1',
    name: 'Reliance Industries',
    symbol: 'RELIANCE.NS',
    type: 'Equity',
    quantity: 15,
    purchasePrice: 2850.75,
    purchaseDate: '2023-05-10',
  },
  {
    id: '2',
    name: 'Tata Consultancy Services',
    symbol: 'TCS.NS',
    type: 'Equity',
    quantity: 25,
    purchasePrice: 3205.10,
    purchaseDate: '2023-02-20',
  },
  {
    id: '3',
    name: 'Parag Parikh Flexi Cap Fund',
    symbol: '0P0000XWJ1.F',
    type: 'Mutual Fund',
    quantity: 150,
    purchasePrice: 65.80,
    purchaseDate: '2022-11-15',
  },
    {
    id: '4',
    name: 'HDFC Bank',
    symbol: 'HDFCBANK.NS',
    type: 'Equity',
    quantity: 50,
    purchasePrice: 1650.00,
    purchaseDate: '2023-08-01',
  },
];


// --- CERTIFICATIONS SECTION ---
export const COMMON_CERTIFICATE_NAMES: string[] = [
  "Certificate of Competency (CoC) - Motor",
  "Basic Safety Training (STCW)",
  "Proficiency in Survival Craft and Rescue Boats (PSCRB)",
  "Advanced Fire Fighting (AFF)",
  "Medical First Aid (MFA)",
  "Ship Security Officer (SSO)",
  "Engine Room Resource Management (ERM)",
  "High Voltage Safety and Switch Gear (HV)",
  "Tanker Fire Fighting",
  "Oil Tanker Familiarization",
  "Chemical Tanker Familiarization",
  "Gas Tanker Familiarization",
];

// --- DOCUMENT VAULT SECTION ---
export const COMMON_LINKED_DOCUMENT_NAMES: string[] = [
  "Sale Deed",
  "Tax Receipt",
  "Loan Agreement",
  "Insurance Policy",
  "Registration Certificate (RC)",
  "Pollution Under Control (PUC)",
  "Aadhar Card",
  "PAN Card",
  "Driving License",
  "Birth Certificate",
  "Marriage Certificate",
  "Marksheet",
  "Degree Certificate",
  "Leaving Certificate",
];