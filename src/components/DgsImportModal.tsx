import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useProfile } from '../contexts/ProfileContext';
import { firestore } from '../services/firebase';
import { extractDgsProfileData } from '../services/geminiService';
import type {
  DgsExtractedData,
  DgsExtractedCertificate,
  DgsExtractedVessel,
  Certificate,
  VesselExperience,
  UserProfile,
  FamilyMember,
  OfficialDocument,
} from '../types';


// ---------------------------------------------------------------------------
// Props
// ---------------------------------------------------------------------------
interface DgsImportModalProps {
  isOpen: boolean;
  onClose: () => void;
}

// ---------------------------------------------------------------------------
// Step type
// ---------------------------------------------------------------------------
type Step = 'upload' | 'extracting' | 'review';
type ReviewTab = 'profile' | 'certificates' | 'seaService';

// ---------------------------------------------------------------------------
// Small Icons
// ---------------------------------------------------------------------------
const CloseIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
  </svg>
);
const UploadIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" className="h-12 w-12 text-sky-400 mx-auto mb-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5" />
  </svg>
);
const SpinnerIcon = () => (
  <svg className="animate-spin h-10 w-10 text-sky-400 mx-auto" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
  </svg>
);
const CheckCircleIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-green-400 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
  </svg>
);
const ShipIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-sky-400 shrink-0 mt-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 12l8.954-8.955c.44-.439 1.152-.439 1.591 0L21.75 12M4.5 9.75v10.125c0 .621.504 1.125 1.125 1.125H9.75v-4.875c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21h4.125c.621 0 1.125-.504 1.125-1.125V9.75M8.25 21h8.25" />
  </svg>
);

// ---------------------------------------------------------------------------
// Field component
// ---------------------------------------------------------------------------
const Field: React.FC<{
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
}> = ({ label, value, onChange, placeholder }) => (
  <div>
    <label className="block text-xs font-medium text-gray-400 mb-1">{label}</label>
    <input
      type="text"
      value={value || ''}
      onChange={e => onChange(e.target.value)}
      placeholder={placeholder}
      className="w-full bg-gray-900/70 border border-sky-800/40 text-white text-sm px-3 py-1.5 rounded-md focus:outline-none focus:ring-1 focus:ring-sky-500"
    />
  </div>
);

// ---------------------------------------------------------------------------
// Main Component
// ---------------------------------------------------------------------------
const DgsImportModal: React.FC<DgsImportModalProps> = ({ isOpen, onClose }) => {
  const { user } = useAuth();
  const { profile, saveProfile } = useProfile();

  const [step, setStep] = useState<Step>('upload');
  const [isDragging, setIsDragging] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const [profileData, setProfileData] = useState<DgsExtractedData['profile']>({});
  const [certs, setCerts] = useState<DgsExtractedCertificate[]>([]);
  const [vessels, setVessels] = useState<DgsExtractedVessel[]>([]);
  const [selectedCerts, setSelectedCerts] = useState<boolean[]>([]);
  const [selectedVessels, setSelectedVessels] = useState<boolean[]>([]);
  const [importProfile, setImportProfile] = useState(true);
  const [activeTab, setActiveTab] = useState<ReviewTab>('profile');

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      const pendingRaw = sessionStorage.getItem('pending_dgs_data');
      if (pendingRaw) {
        try {
          const extracted: DgsExtractedData = JSON.parse(pendingRaw);
          sessionStorage.removeItem('pending_dgs_data');
          if (extracted.certificates?.length || extracted.seaService?.length || extracted.profile?.name) {
            setProfileData(extracted.profile || {});
            setCerts(extracted.certificates || []);
            setVessels(extracted.seaService || []);
            setSelectedCerts((extracted.certificates || []).map(() => true));
            setSelectedVessels((extracted.seaService || []).map(() => true));
            setStep('review');
          }
        } catch (e) {
          console.error("Failed to parse pending DGS data:", e);
        }
      }
    }
  }, [isOpen]);

  const reset = useCallback(() => {
    setStep('upload');
    setIsDragging(false);
    setErrorMsg(null);
    setIsSaving(false);
    setProfileData({});
    setCerts([]);
    setVessels([]);
    setSelectedCerts([]);
    setSelectedVessels([]);
    setImportProfile(true);
    setActiveTab('profile');
  }, []);

  const handleClose = () => { reset(); onClose(); };

  const processFile = useCallback(async (file: File) => {
    if (!file.type.includes('pdf')) {
      setErrorMsg('Please upload a PDF file from the DG Shipping portal.');
      return;
    }
    if (file.size > 25 * 1024 * 1024) {
      setErrorMsg('File is too large. Please upload a PDF under 25MB.');
      return;
    }
    setErrorMsg(null);
    setStep('extracting');
    try {
      const reader = new FileReader();
      const base64 = await new Promise<string>((resolve, reject) => {
        reader.onload = () => resolve(reader.result as string);
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });
      const extracted = await extractDgsProfileData(base64);
      setProfileData(extracted.profile || {});
      setCerts(extracted.certificates || []);
      setVessels(extracted.seaService || []);
      setSelectedCerts((extracted.certificates || []).map(() => true));
      setSelectedVessels((extracted.seaService || []).map(() => true));
      setStep('review');
    } catch (err: any) {
      setErrorMsg(err?.message || 'Failed to extract data from the PDF. Please try again.');
      setStep('upload');
    }
  }, []);

  const handleDragOver = (e: React.DragEvent) => { e.preventDefault(); setIsDragging(true); };
  const handleDragLeave = () => setIsDragging(false);
  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) processFile(file);
  };
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) processFile(file);
    e.target.value = '';
  };

  const updateCert = (idx: number, field: keyof DgsExtractedCertificate, val: string) =>
    setCerts(prev => prev.map((c, i) => i === idx ? { ...c, [field]: val } : c));

  const updateVessel = (idx: number, field: keyof DgsExtractedVessel, val: string) =>
    setVessels(prev => prev.map((v, i) => i === idx ? { ...v, [field]: val } : v));

  const handleImport = async () => {
    if (!user) { setErrorMsg('You must be logged in to import data.'); return; }
    setIsSaving(true);
    setErrorMsg(null);
    try {
      if (importProfile) {
        // Clone family array
        const updatedFamily: FamilyMember[] = Array.isArray(profile.family) ? [...profile.family] : [];
        const meIndex = updatedFamily.findIndex(
          m => m.id === 'me' || m.relation?.toLowerCase() === 'me' || m.relation?.toLowerCase() === 'self'
        );

        const existingMe = meIndex >= 0 ? updatedFamily[meIndex] : null;

        const meMember: FamilyMember = existingMe
          ? { ...existingMe }
          : {
              id: 'me',
              name: profileData.name || profile.name || user.displayName || 'Me',
              relation: 'Me',
              avatar: user.photoURL || '',
              occupation: profileData.rank || '',
              companyOrSchool: '',
              dateOfBirth: profileData.dateOfBirth || '',
              officialDocuments: [],
              bankAccounts: [],
              properties: [],
              vehicles: [],
              policies: [],
              educationRecords: [],
            };

        if (profileData.name) meMember.name = profileData.name;
        if (profileData.dateOfBirth) meMember.dateOfBirth = profileData.dateOfBirth;
        if (profileData.rank) meMember.occupation = profileData.rank;

        // Upsert official documents on the 'Me' family member
        const officialDocs: OfficialDocument[] = Array.isArray(meMember.officialDocuments)
          ? [...meMember.officialDocuments]
          : [];

        const upsertDoc = (docName: string, docNumber?: string, authority?: string) => {
          if (!docNumber) return;
          const idx = officialDocs.findIndex(d => d.name?.toLowerCase().includes(docName.toLowerCase()));
          if (idx >= 0) {
            officialDocs[idx] = {
              ...officialDocs[idx],
              number: docNumber,
              ...(authority && !officialDocs[idx].issuingAuthority ? { issuingAuthority: authority } : {}),
            };
          } else {
            officialDocs.push({
              id: `doc_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`,
              name: docName,
              number: docNumber,
              issuingAuthority: authority || 'Government of India',
            });
          }
        };

        if (profileData.passportNumber) {
          upsertDoc('Passport', profileData.passportNumber, 'Government of India');
        }
        if (profileData.cdcNumber) {
          upsertDoc('Continuous Discharge Certificate (CDC)', profileData.cdcNumber, 'Directorate General of Shipping, India');
        }
        if (profileData.indosNumber) {
          upsertDoc('INDoS Certificate', profileData.indosNumber, 'Directorate General of Shipping, India');
        }

        meMember.officialDocuments = officialDocs;

        if (meIndex >= 0) {
          updatedFamily[meIndex] = meMember;
        } else {
          updatedFamily.unshift(meMember);
        }

        // Roles update if rank is provided
        const updatedRoles = Array.isArray(profile.roles) && profile.roles.length > 0
          ? profile.roles.map((r, i) => i === 0 && profileData.rank ? { ...r, title: profileData.rank } : r)
          : profileData.rank
            ? [{ title: profileData.rank, description: `Marine professional (${profileData.rank})`, image: '' }]
            : profile.roles;

        const updatedProfile: UserProfile = {
          ...profile,
          name: profileData.name || profile.name,
          roles: updatedRoles,
          contact: {
            phone: profileData.phone || profile.contact.phone,
            email: profileData.email || profile.contact.email,
            address: profileData.address || profile.contact.address,
          },
          family: updatedFamily,
        };

        await saveProfile(updatedProfile);
      }

      // 2. Certificates (with smart deduplication)
      const certsBatch = certs.filter((_, i) => selectedCerts[i]);
      let certsAdded = 0;
      let certsUpdated = 0;

      // Fetch existing certificates to check for duplicates
      const existingCertsSnap = await firestore
        .collection(`users/${user.uid}/certificates`)
        .get();
      const existingCerts = existingCertsSnap.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
      } as Certificate));

      for (const cert of certsBatch) {
        const certDoc: Omit<Certificate, 'id'> = {
          name: cert.name || 'Unknown Certificate',
          shortName: cert.shortName || '',
          institute: cert.institute || '',
          number: cert.number || '',
          issueDate: cert.issueDate || '',
          expiryDate: cert.expiryDate || '',
          wantsReminder: false,
          reminderMonths: 1,
          reminderSet: false,
        };

        // Match existing by number (if non-empty) or by name + issueDate
        const duplicateCert = existingCerts.find(existing => {
          const sameNumber = cert.number && existing.number &&
            existing.number.trim().toLowerCase() === cert.number.trim().toLowerCase();
          const sameNameAndDate = cert.name && existing.name &&
            existing.name.trim().toLowerCase() === cert.name.trim().toLowerCase() &&
            (existing.issueDate || '') === (cert.issueDate || '');
          return sameNumber || sameNameAndDate;
        });

        if (duplicateCert) {
          // Update existing certificate document
          await firestore
            .collection(`users/${user.uid}/certificates`)
            .doc(duplicateCert.id)
            .set(certDoc, { merge: true });
          certsUpdated++;
        } else {
          // Add new certificate document
          await firestore
            .collection(`users/${user.uid}/certificates`)
            .add(certDoc);
          certsAdded++;
        }
      }

      // 3. Sea Service / Vessels (with smart deduplication)
      const vesselsBatch = vessels.filter((_, i) => selectedVessels[i]);
      let vesselsAdded = 0;
      let vesselsUpdated = 0;

      // Fetch existing vessels to check for duplicates
      const existingVesselsSnap = await firestore
        .collection(`users/${user.uid}/vessels`)
        .get();
      const existingVessels = existingVesselsSnap.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
      } as VesselExperience));

      for (const v of vesselsBatch) {
        const vesselDoc: Omit<VesselExperience, 'id'> = {
          name: v.name || 'Unknown Vessel',
          company: v.company || '',
          rank: v.rank || '',
          imo: v.imo || '',
          flag: v.flag || '',
          grtNrt: v.grtNrt || '',
          mainEngine: v.mainEngine || '',
          serviceStart: v.serviceStart || '',
          serviceEnd: v.serviceEnd || '',
          image: '',
          passportUrl: '',
          cdcUrl: '',
          contractUrl: '',
          salarySlipUrl: '',
        };

        // Match existing by IMO + serviceStart, or by vessel name + serviceStart
        const duplicateVessel = existingVessels.find(existing => {
          const sameImoAndStart = v.imo && existing.imo &&
            existing.imo.trim() === v.imo.trim() &&
            (existing.serviceStart || '') === (v.serviceStart || '');
          const sameNameAndStart = v.name && existing.name &&
            existing.name.trim().toLowerCase() === v.name.trim().toLowerCase() &&
            (existing.serviceStart || '') === (v.serviceStart || '');
          return sameImoAndStart || sameNameAndStart;
        });

        if (duplicateVessel) {
          // Update existing vessel document without overwriting user-uploaded image/urls if any
          const mergedDoc = {
            ...vesselDoc,
            image: duplicateVessel.image || '',
            passportUrl: duplicateVessel.passportUrl || '',
            cdcUrl: duplicateVessel.cdcUrl || '',
            contractUrl: duplicateVessel.contractUrl || '',
            salarySlipUrl: duplicateVessel.salarySlipUrl || '',
          };
          await firestore
            .collection(`users/${user.uid}/vessels`)
            .doc(duplicateVessel.id)
            .set(mergedDoc, { merge: true });
          vesselsUpdated++;
        } else {
          // Add new vessel document
          await firestore
            .collection(`users/${user.uid}/vessels`)
            .add(vesselDoc);
          vesselsAdded++;
        }
      }

      handleClose();
      alert(
        'Import complete!\n' +
        (importProfile ? '• Profile and Family details updated\n' : '') +
        (certsAdded > 0 ? `• ${certsAdded} new certificate(s) added\n` : '') +
        (certsUpdated > 0 ? `• ${certsUpdated} existing certificate(s) updated\n` : '') +
        (vesselsAdded > 0 ? `• ${vesselsAdded} new sea service record(s) added\n` : '') +
        (vesselsUpdated > 0 ? `• ${vesselsUpdated} existing sea service record(s) updated` : '')
      );
    } catch (err: any) {
      setErrorMsg(err?.message || 'Import failed. Please try again.');
    } finally {
      setIsSaving(false);
    }

  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 bg-black/85 flex items-center justify-center z-[60] p-4"
      onClick={handleClose}
    >
      <div
        className="bg-gray-950 border border-sky-800/50 rounded-2xl w-full max-w-2xl max-h-[92vh] flex flex-col overflow-hidden shadow-2xl"
        style={{ boxShadow: '0 0 40px rgba(14,165,233,0.15)' }}
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-sky-900/40 shrink-0">
          <div>
            <h2 className="text-lg font-bold text-white">Import from DG Shipping PDF</h2>
            <p className="text-xs text-gray-400 mt-0.5">Auto-fill your profile from your official DGS seafarer profile PDF</p>
          </div>
          <button onClick={handleClose} className="p-1.5 rounded-full text-gray-400 hover:bg-gray-800 hover:text-white transition-colors">
            <CloseIcon />
          </button>
        </div>

        {/* Step progress bar */}
        <div className="flex items-center gap-2 px-6 py-3 border-b border-sky-900/40 shrink-0">
          {(['upload', 'extracting', 'review'] as Step[]).map((s, i) => {
            const labels: Record<Step, string> = { upload: '1. Upload PDF', extracting: '2. Reading\u2026', review: '3. Review & Import' };
            const isActive = step === s;
            const isDone = (step === 'review' && s !== 'review') || (step === 'extracting' && s === 'upload');
            return (
              <React.Fragment key={s}>
                {i > 0 && <div className={'flex-1 h-px ' + (isDone || (step === 'review' && s === 'extracting') ? 'bg-sky-500' : 'bg-gray-700')} />}
                <span className={'text-xs font-medium whitespace-nowrap ' + (isActive ? 'text-sky-400' : isDone ? 'text-green-400' : 'text-gray-500')}>
                  {labels[s]}
                </span>
              </React.Fragment>
            );
          })}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto">

          {/* UPLOAD STEP */}
          {step === 'upload' && (
            <div className="p-6 flex flex-col items-center justify-center min-h-[320px]">
              <div
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                className={'w-full cursor-pointer border-2 border-dashed rounded-xl p-10 text-center transition-all duration-200 ' +
                  (isDragging ? 'border-sky-400 bg-sky-500/10 scale-[1.01]' : 'border-sky-800/60 hover:border-sky-500/70 hover:bg-sky-500/5')}
              >
                <UploadIcon />
                <p className="text-white font-semibold text-base mb-1">Drop your DGS PDF here</p>
                <p className="text-gray-400 text-sm">or click to browse files</p>
                <p className="text-gray-500 text-xs mt-3">
                  Download from{' '}
                  <a href="https://www.dgshipping.gov.in" target="_blank" rel="noopener noreferrer"
                    className="text-sky-400 underline" onClick={e => e.stopPropagation()}>
                    dgshipping.gov.in
                  </a>
                  {' '}&rarr; Seafarer Login &rarr; View Profile
                </p>
              </div>
              <input type="file" accept="application/pdf" ref={fileInputRef} onChange={handleFileChange} className="hidden" />
              {errorMsg && (
                <div className="mt-4 w-full bg-red-900/30 border border-red-700/50 text-red-300 text-sm rounded-lg px-4 py-3">
                  {errorMsg}
                </div>
              )}
              <div className="mt-6 bg-sky-900/20 border border-sky-800/30 rounded-xl px-4 py-3 text-xs text-gray-400 w-full space-y-1.5">
                <p className="font-semibold text-sky-300 text-sm mb-1">How it works</p>
                <p>Gemini AI reads your PDF and extracts your personal info, certificates, and sea service records.</p>
                <p>You review and edit everything before it is saved — nothing is imported without your approval.</p>
              </div>
            </div>
          )}

          {/* EXTRACTING STEP */}
          {step === 'extracting' && (
            <div className="p-6 flex flex-col items-center justify-center min-h-[320px] text-center">
              <SpinnerIcon />
              <p className="text-white font-semibold text-lg mt-6 mb-2">Reading your DGS Profile&hellip;</p>
              <p className="text-gray-400 text-sm max-w-xs">Gemini AI is extracting your personal info, certificates, and sea service records. This may take up to 30 seconds.</p>
            </div>
          )}

          {/* REVIEW STEP */}
          {step === 'review' && (
            <div className="flex flex-col">
              {/* Tab bar */}
              <div className="flex border-b border-sky-900/40 px-6 shrink-0">
                {([
                  { key: 'profile' as ReviewTab, label: 'Profile', count: null },
                  { key: 'certificates' as ReviewTab, label: 'Certificates', count: certs.length },
                  { key: 'seaService' as ReviewTab, label: 'Sea Service', count: vessels.length },
                ]).map(tab => (
                  <button key={tab.key} onClick={() => setActiveTab(tab.key)}
                    className={'px-4 py-3 text-sm font-medium border-b-2 transition-colors -mb-px whitespace-nowrap ' +
                      (activeTab === tab.key ? 'border-sky-400 text-sky-400' : 'border-transparent text-gray-400 hover:text-gray-200')}>
                    {tab.label}
                    {tab.count !== null && (
                      <span className={'ml-1.5 text-xs px-1.5 py-0.5 rounded-full ' +
                        (activeTab === tab.key ? 'bg-sky-500/20 text-sky-300' : 'bg-gray-700 text-gray-400')}>
                        {tab.count}
                      </span>
                    )}
                  </button>
                ))}
              </div>

              <div className="p-6 space-y-4">

                {/* PROFILE TAB */}
                {activeTab === 'profile' && (
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <p className="text-sm text-gray-300">Review and edit your personal information before importing.</p>
                      <label className="flex items-center gap-2 cursor-pointer shrink-0 ml-4">
                        <input type="checkbox" checked={importProfile} onChange={e => setImportProfile(e.target.checked)} className="w-4 h-4 rounded accent-sky-500" />
                        <span className="text-sm text-gray-300 whitespace-nowrap">Import this</span>
                      </label>
                    </div>
                    <div className={'bg-gray-900/50 border border-sky-900/40 rounded-xl p-4 space-y-3 transition-opacity ' + (!importProfile ? 'opacity-40 pointer-events-none' : '')}>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <Field label="Full Name" value={profileData.name || ''} onChange={v => setProfileData(p => ({ ...p, name: v }))} />
                        <Field label="Date of Birth (YYYY-MM-DD)" value={profileData.dateOfBirth || ''} onChange={v => setProfileData(p => ({ ...p, dateOfBirth: v }))} placeholder="YYYY-MM-DD" />
                        <Field label="Phone" value={profileData.phone || ''} onChange={v => setProfileData(p => ({ ...p, phone: v }))} />
                        <Field label="Email" value={profileData.email || ''} onChange={v => setProfileData(p => ({ ...p, email: v }))} />
                        <Field label="Rank" value={profileData.rank || ''} onChange={v => setProfileData(p => ({ ...p, rank: v }))} />
                        <Field label="INDOS Number" value={profileData.indosNumber || ''} onChange={v => setProfileData(p => ({ ...p, indosNumber: v }))} />
                        <Field label="CDC Number" value={profileData.cdcNumber || ''} onChange={v => setProfileData(p => ({ ...p, cdcNumber: v }))} />
                        <Field label="Passport Number" value={profileData.passportNumber || ''} onChange={v => setProfileData(p => ({ ...p, passportNumber: v }))} />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-gray-400 mb-1">Permanent Address</label>
                        <textarea value={profileData.address || ''} onChange={e => setProfileData(p => ({ ...p, address: e.target.value }))}
                          rows={2} className="w-full bg-gray-900/70 border border-sky-800/40 text-white text-sm px-3 py-1.5 rounded-md focus:outline-none focus:ring-1 focus:ring-sky-500" />
                      </div>
                    </div>
                  </div>
                )}

                {/* CERTIFICATES TAB */}
                {activeTab === 'certificates' && (
                  <div className="space-y-3">
                    {certs.length === 0 ? (
                      <p className="text-gray-400 text-sm text-center py-8">No certificates were found in the PDF.</p>
                    ) : (
                      <>
                        <div className="flex items-center justify-between">
                          <p className="text-sm text-gray-400">{selectedCerts.filter(Boolean).length} of {certs.length} selected</p>
                          <div className="flex gap-2">
                            <button onClick={() => setSelectedCerts(certs.map(() => true))} className="text-xs text-sky-400 hover:underline">All</button>
                            <span className="text-gray-600">|</span>
                            <button onClick={() => setSelectedCerts(certs.map(() => false))} className="text-xs text-sky-400 hover:underline">None</button>
                          </div>
                        </div>
                        {certs.map((cert, idx) => (
                          <div key={idx} className={'bg-gray-900/50 border rounded-xl p-4 space-y-3 transition-all ' +
                            (selectedCerts[idx] ? 'border-sky-700/60' : 'border-gray-700/40 opacity-50')}>
                            <div className="flex items-start gap-3">
                              <input type="checkbox" checked={selectedCerts[idx]}
                                onChange={e => setSelectedCerts(prev => prev.map((v, i) => i === idx ? e.target.checked : v))}
                                className="mt-1 w-4 h-4 rounded accent-sky-500 shrink-0" />
                              <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <div className="sm:col-span-2">
                                  <Field label="Certificate Name" value={cert.name} onChange={v => updateCert(idx, 'name', v)} />
                                </div>
                                <Field label="Short Name / Abbr." value={cert.shortName || ''} onChange={v => updateCert(idx, 'shortName', v)} />
                                <Field label="Certificate Number" value={cert.number || ''} onChange={v => updateCert(idx, 'number', v)} />
                                <div className="sm:col-span-2">
                                  <Field label="Issuing Institute" value={cert.institute || ''} onChange={v => updateCert(idx, 'institute', v)} />
                                </div>
                                <Field label="Issue Date (YYYY-MM-DD)" value={cert.issueDate || ''} onChange={v => updateCert(idx, 'issueDate', v)} placeholder="YYYY-MM-DD" />
                                <Field label="Expiry Date (YYYY-MM-DD)" value={cert.expiryDate || ''} onChange={v => updateCert(idx, 'expiryDate', v)} placeholder="Leave blank if no expiry" />
                              </div>
                            </div>
                          </div>
                        ))}
                      </>
                    )}
                  </div>
                )}

                {/* SEA SERVICE TAB */}
                {activeTab === 'seaService' && (
                  <div className="space-y-3">
                    {vessels.length === 0 ? (
                      <p className="text-gray-400 text-sm text-center py-8">No sea service records were found in the PDF.</p>
                    ) : (
                      <>
                        <div className="flex items-center justify-between">
                          <p className="text-sm text-gray-400">{selectedVessels.filter(Boolean).length} of {vessels.length} selected</p>
                          <div className="flex gap-2">
                            <button onClick={() => setSelectedVessels(vessels.map(() => true))} className="text-xs text-sky-400 hover:underline">All</button>
                            <span className="text-gray-600">|</span>
                            <button onClick={() => setSelectedVessels(vessels.map(() => false))} className="text-xs text-sky-400 hover:underline">None</button>
                          </div>
                        </div>
                        {vessels.map((v, idx) => (
                          <div key={idx} className={'bg-gray-900/50 border rounded-xl p-4 space-y-3 transition-all ' +
                            (selectedVessels[idx] ? 'border-sky-700/60' : 'border-gray-700/40 opacity-50')}>
                            <div className="flex items-start gap-3">
                              <input type="checkbox" checked={selectedVessels[idx]}
                                onChange={e => setSelectedVessels(prev => prev.map((val, i) => i === idx ? e.target.checked : val))}
                                className="mt-1 w-4 h-4 rounded accent-sky-500 shrink-0" />
                              <div className="flex-1">
                                <div className="flex items-center gap-2 mb-3">
                                  <ShipIcon />
                                  <div className="flex-1">
                                    <Field label="Vessel Name" value={v.name} onChange={val => updateVessel(idx, 'name', val)} />
                                  </div>
                                </div>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                  <Field label="Shipping Company" value={v.company || ''} onChange={val => updateVessel(idx, 'company', val)} />
                                  <Field label="Rank" value={v.rank || ''} onChange={val => updateVessel(idx, 'rank', val)} />
                                  <Field label="IMO Number" value={v.imo || ''} onChange={val => updateVessel(idx, 'imo', val)} />
                                  <Field label="Flag State" value={v.flag || ''} onChange={val => updateVessel(idx, 'flag', val)} />
                                  <Field label="GRT / NRT" value={v.grtNrt || ''} onChange={val => updateVessel(idx, 'grtNrt', val)} />
                                  <Field label="Main Engine" value={v.mainEngine || ''} onChange={val => updateVessel(idx, 'mainEngine', val)} />
                                  <Field label="Service Start (YYYY-MM-DD)" value={v.serviceStart || ''} onChange={val => updateVessel(idx, 'serviceStart', val)} placeholder="YYYY-MM-DD" />
                                  <Field label="Service End (YYYY-MM-DD)" value={v.serviceEnd || ''} onChange={val => updateVessel(idx, 'serviceEnd', val)} placeholder="YYYY-MM-DD" />
                                </div>
                              </div>
                            </div>
                          </div>
                        ))}
                      </>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Footer (review step only) */}
        {step === 'review' && (
          <div className="border-t border-sky-900/40 px-6 py-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shrink-0 bg-gray-950">
            {errorMsg ? (
              <p className="text-red-400 text-sm">{errorMsg}</p>
            ) : (
              <div className="flex items-center gap-2 text-sm text-gray-400">
                <CheckCircleIcon />
                <span>
                  {importProfile ? 'Profile · ' : ''}
                  {selectedCerts.filter(Boolean).length} cert(s) · {selectedVessels.filter(Boolean).length} vessel(s) ready to import
                </span>
              </div>
            )}
            <div className="flex gap-3 ml-auto shrink-0">
              <button onClick={handleClose} className="px-4 py-2 rounded-lg text-gray-300 bg-gray-800 hover:bg-gray-700 transition-colors text-sm">
                Cancel
              </button>
              <button
                onClick={handleImport}
                disabled={isSaving || (!importProfile && selectedCerts.every(v => !v) && selectedVessels.every(v => !v))}
                className="px-5 py-2 rounded-lg text-white bg-sky-500 hover:bg-sky-600 transition-colors font-semibold text-sm disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
              >
                {isSaving ? (
                  <><div className="h-4 w-4 border-2 border-white/50 border-t-white rounded-full animate-spin" />Importing&hellip;</>
                ) : 'Import Selected'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default DgsImportModal;
