import React from 'react';

// --- DGS PDF Import Types ---

export interface DgsExtractedProfile {
  name?: string;
  dateOfBirth?: string;   // "YYYY-MM-DD"
  phone?: string;
  email?: string;
  address?: string;
  cdcNumber?: string;
  passportNumber?: string;
  indosNumber?: string;
  rank?: string;
}

export interface DgsExtractedCertificate {
  name: string;
  shortName?: string;
  institute?: string;
  number?: string;
  issueDate?: string;   // "YYYY-MM-DD"
  expiryDate?: string;  // "YYYY-MM-DD" or empty
}

export interface DgsExtractedVessel {
  name: string;
  imo?: string;
  flag?: string;
  rank?: string;
  grtNrt?: string;
  serviceStart?: string; // "YYYY-MM-DD"
  serviceEnd?: string;   // "YYYY-MM-DD"
  company?: string;
  mainEngine?: string;
}

export interface DgsExtractedData {
  profile: DgsExtractedProfile;
  certificates: DgsExtractedCertificate[];
  seaService: DgsExtractedVessel[];
}

export interface EducationItem {
  id: string;
  year: string;
  degree: string;
  institution: string;
  details: string;
  certificateUrl?: string;
}

export interface LinkedDocument {
  id: string;
  name: string;
  url?: string;
  issueDate?: string;
  expiryDate?: string;
  wantsReminder?: boolean;
  reminderMonths?: number;
  reminderSet?: boolean;
}

export interface OfficialDocument extends LinkedDocument {
  number?: string;
  issuingAuthority?: string;
}

export interface BankAccount {
  id: string;
  bankName: string;
  accountType?: 'NRE' | 'NRO' | 'Savings' | 'Other';
  branchAddress?: string;
  accountNumber?: string;
  ifscCode?: string;
  customerId?: string;
  rmName?: string;
  rmContact?: string;
  documents?: LinkedDocument[];
}

export interface Property {
  id: string;
  name: string; // e.g., 'Skypark Apartment', 'Family Home'
  address: string;
  type: 'Land' | 'Apartment' | 'House';
  documents?: LinkedDocument[]; // Tax receipts, agreements, etc.
}

export interface Vehicle {
  id: string;
  name?: string;
  registrationNumber?: string;
  type?: 'Car' | 'Bike';
  chassisNumber?: string;
  engineNumber?: string;
  documents?: LinkedDocument[]; // RC, Insurance, PUC
}

export interface Policy {
  id: string;
  policyName: string;
  policyNumber?: string;
  provider?: string;
  type: 'Life' | 'Health' | 'Investment' | 'Vehicle' | 'Other';
  documents?: LinkedDocument[];
}

export interface EducationRecord {
  id: string;
  name: string; // School/College Name
  year: string; // e.g., 2005-2009
  grade: string; // e.g., Distinction
  documents?: LinkedDocument[];
}


// New union type for generic item handling in DocumentManagerModal
export type Item = OfficialDocument | BankAccount | Property | Vehicle | Policy | EducationRecord;

export interface FamilyMember {
  id: string;
  name: string;
  avatar: string;
  relation: string;
  occupation?: string;
  companyOrSchool?: string;
  dateOfBirth?: string; // "YYYY-MM-DD"
  // New document management fields
  officialDocuments?: OfficialDocument[];
  bankAccounts?: BankAccount[];
  properties?: Property[];
  vehicles?: Vehicle[];
  policies?: Policy[];
  educationRecords?: EducationRecord[];
}

export interface Role {
  title: string;
  description: string;
  image: string;
}

export interface ContactInfo {
  phone: string;
  email: string;
  address: string;
}

export interface UserProfile {
  name: string;
  roles: Role[];
  contact: ContactInfo;
  family: FamilyMember[];
  education: EducationItem[];
  nriStatus?: any;
}

export interface VesselExperience {
  id: string;
  image: string;
  name: string;
  company?: string;
  rank: string;
  serviceStart: string; // "YYYY-MM-DD"
  serviceEnd: string;   // "YYYY-MM-DD"
  imo: string;
  flag: string;
  mainEngine: string;
  grtNrt: string;
  passportUrl?: string;
  cdcUrl?: string;
  contractUrl?: string;
  salarySlipUrl?: string;
  flyOutDate?: string; // "YYYY-MM-DD"
  flyInDate?: string;  // "YYYY-MM-DD"
}

export interface Certificate {
  id: string;
  name: string;
  shortName?: string;
  institute: string;
  number: string;
  issueDate: string; // "YYYY-MM-DD"
  expiryDate: string;  // "YYYY-MM-DD" or empty for no expiry
  documentUrl?: string;
  wantsReminder?: boolean;
  reminderMonths?: number;
  reminderSet?: boolean;
  sortOrder?: number;
}

export interface MarketDataItem {
  name: string;
  value: string;
  change: string;
  isPositive: boolean;
}

export interface Holding {
  id: string;
  name: string;
  symbol: string; // e.g., 'RELIANCE.NS' or ISIN for MFs
  type: 'Equity' | 'Mutual Fund';
  quantity: number;
  purchasePrice: number;
  purchaseDate?: string;
}

export interface HoldingWithMarketData extends Holding {
  currentPrice?: number;
  change?: number;
  changeIsPositive?: boolean;
}