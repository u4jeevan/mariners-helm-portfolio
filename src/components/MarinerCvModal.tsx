import React, { useState, useEffect } from 'react';
import { useProfile } from '../contexts/ProfileContext';
import { useAuth } from '../contexts/AuthContext';
import { firestore } from '../services/firebase';
import { VESSEL_EXPERIENCE_DATA, COMMON_CERTIFICATE_NAMES } from '../constants';
import type { VesselExperience, Certificate } from '../types';
import { convertGoogleDriveLink } from '../utils';

interface MarinerCvModalProps {
  isOpen: boolean;
  onClose: () => void;
}

// Icons
const PrintIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
  </svg>
);

const CloseIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
  </svg>
);

const EditIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.5L16.732 3.732z" />
  </svg>
);

const CheckIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
  </svg>
);

const EmailIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5 text-sky-400 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
  </svg>
);

const PhoneIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5 text-sky-400 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
  </svg>
);

const LocationIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5 text-sky-400 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
    <path strokeLinecap="round" strokeLinejoin="round" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
  </svg>
);

// Format date to "Month YYYY" (e.g. "May 2023")
const formatMonthYear = (dateStr?: string) => {
  if (!dateStr) return '';
  const date = new Date(dateStr);
  if (isNaN(date.getTime())) {
    if (dateStr.includes('/')) {
      const parts = dateStr.split('/');
      if (parts.length === 3) {
        const d = new Date(Number(parts[2]), Number(parts[1]) - 1, Number(parts[0]));
        if (!isNaN(d.getTime())) {
          return d.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
        }
      }
    }
    return dateStr;
  }
  return date.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
};

// Format date to "Month D, YYYY" (e.g. "June 3, 1987")
const formatFullDate = (dateStr?: string) => {
  if (!dateStr) return '';
  const date = new Date(dateStr);
  if (isNaN(date.getTime())) return dateStr;
  return date.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
};

// Format date to simple string (e.g. "26/04/2022" or "Unlimited")
const formatSlashDate = (dateStr?: string) => {
  if (!dateStr) return 'Unlimited';
  if (dateStr.toLowerCase() === 'unlimited' || dateStr.toLowerCase() === 'no expiry') return 'Unlimited';
  const date = new Date(dateStr);
  if (isNaN(date.getTime())) return dateStr;
  return date.toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric' });
};

// Calculate total sea time (months, days) for a specific rank
const calculateRankSeaTime = (rankToMatch: string, vesselList: VesselExperience[]): string => {
  if (!rankToMatch || !vesselList || vesselList.length === 0) return '';
  let totalDays = 0;
  const matchUpper = rankToMatch.trim().toUpperCase();

  vesselList.forEach(v => {
    if (v.rank && v.rank.trim().toUpperCase() === matchUpper) {
      const start = new Date(v.serviceStart);
      const end = new Date(v.serviceEnd);
      if (!isNaN(start.getTime()) && !isNaN(end.getTime())) {
        const diff = end.getTime() - start.getTime();
        totalDays += Math.round(diff / (1000 * 60 * 60 * 24)) + 1;
      }
    }
  });

  if (totalDays <= 0) return '';

  const months = Math.floor(totalDays / 30.4375);
  const days = Math.round(totalDays % 30.4375);

  const parts: string[] = [];
  if (months > 0) parts.push(`${months} mo`);
  if (days > 0) parts.push(`${days} days`);

  return parts.length > 0 ? parts.join(', ') : '';
};

const MarinerCvModal: React.FC<MarinerCvModalProps> = ({ isOpen, onClose }) => {
  const { profile, targetUid } = useProfile();
  const { user } = useAuth();

  const [vessels, setVessels] = useState<VesselExperience[]>([]);
  const [certificates, setCertificates] = useState<Certificate[]>([]);
  const [selectedCertIds, setSelectedCertIds] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);

  // Workflow mode: 'preview' (default view) or 'edit' (editing form)
  const [viewMode, setViewMode] = useState<'preview' | 'edit'>('preview');

  // Customization fields
  const [currentRank, setCurrentRank] = useState('');
  const [photoCustom, setPhotoCustom] = useState('');
  const [passportCustom, setPassportCustom] = useState('');
  const [cdcCustom, setCdcCustom] = useState('');
  const [cocCustom, setCocCustom] = useState('');
  const [dobCustom, setDobCustom] = useState('');
  const [nameCustom, setNameCustom] = useState('');
  const [phoneCustom, setPhoneCustom] = useState('');
  const [emailCustom, setEmailCustom] = useState('');
  const [addressCustom, setAddressCustom] = useState('');

  const me = profile.family?.find(m => m.relation.toLowerCase() === 'me');

  // Storage key for persistent storage
  const uidToUse = targetUid || user?.uid || 'default';
  const storageKey = `mariner_cv_customs_${uidToUse}`;

  // Load data from Firestore or constants + localStorage
  useEffect(() => {
    if (!isOpen) return;

    const loadCvData = async () => {
      setLoading(true);
      setViewMode('preview'); // Default to preview mode when opened

      try {
        let loadedVessels: VesselExperience[] = [];
        let loadedCerts: Certificate[] = [];

        if (uidToUse && uidToUse !== 'default') {
          // Fetch Vessels
          const vesselsSnap = await firestore
            .collection(`users/${uidToUse}/vessels`)
            .orderBy('serviceStart', 'desc')
            .get();
          loadedVessels = vesselsSnap.docs.map(d => ({ id: d.id, ...d.data() } as VesselExperience));

          // Fetch Certificates
          const certsSnap = await firestore
            .collection(`users/${uidToUse}/certificates`)
            .get();
          loadedCerts = certsSnap.docs.map(d => ({ id: d.id, ...d.data() } as Certificate));
        }

        // Fallbacks if empty
        if (loadedVessels.length === 0) {
          loadedVessels = VESSEL_EXPERIENCE_DATA;
        }

        if (loadedCerts.length === 0) {
          loadedCerts = COMMON_CERTIFICATE_NAMES.slice(0, 6).map((name, idx) => ({
            id: `cert-${idx}`,
            name,
            institute: 'EURO TECH MARITIME ACADEMY, KOCHI',
            number: `STCW-202${idx}`,
            issueDate: '2022-04-26',
            expiryDate: idx % 2 === 0 ? '2026-05-10' : '',
          }));
        }

        // Sort certificates by sortOrder or issueDate desc
        loadedCerts.sort((a, b) => {
          if (a.sortOrder !== undefined && b.sortOrder !== undefined) return a.sortOrder - b.sortOrder;
          return new Date(b.issueDate).getTime() - new Date(a.issueDate).getTime();
        });

        setVessels(loadedVessels);
        setCertificates(loadedCerts);

        // Initial defaults derived from profile
        const primaryRole = profile.roles?.[0]?.title || '';
        const latestRank = loadedVessels[0]?.rank || primaryRole || 'Mariner';

        const initialAvatar = me?.avatar
          ? convertGoogleDriveLink(me.avatar)
          : user?.photoURL || '';

        // Find official docs in 'Me' family member
        const passportDoc = me?.officialDocuments?.find(d => d.name?.toLowerCase().includes('passport'));
        const cdcDoc = me?.officialDocuments?.find(d => d.name?.toLowerCase().includes('cdc') || d.name?.toLowerCase().includes('continuous discharge'));
        const cocDoc = me?.officialDocuments?.find(d => d.name?.toLowerCase().includes('coc') || d.name?.toLowerCase().includes('competency'));

        // If CoC not found in officialDocuments, search certificates collection
        const cocCert = loadedCerts.find(c => {
          const n = (c.name || '').toLowerCase();
          const s = (c.shortName || '').toLowerCase();
          return (
            n.includes('competency') ||
            n.includes('coc') ||
            s.includes('coc') ||
            n.includes('class 1') ||
            n.includes('class 2') ||
            n.includes('class 3') ||
            n.includes('class 4') ||
            n.includes('master') ||
            n.includes('chief engineer') ||
            n.includes('mate') ||
            n.includes('officer in charge') ||
            n.includes('second engineer') ||
            n.includes('watchkeeping')
          );
        });

        let initName = profile.name || user?.displayName || 'Mariner';
        let initRank = latestRank;
        let initPhoto = initialAvatar;
        let initDob = me?.dateOfBirth || '';
        let initPassport = passportDoc?.number || '';
        let initCdc = cdcDoc?.number || '';
        let initCoc = cocDoc?.number || cocCert?.number || (cocCert?.name ? cocCert.name : '');
        let initEmail = profile.contact?.email || user?.email || '';
        let initPhone = profile.contact?.phone || '';
        let initAddress = profile.contact?.address?.replace(/\n/g, ', ') || '';
        let initSelectedCerts = new Set(loadedCerts.map(c => c.id));

        // Legacy mock placeholder check so obsolete mock data doesn't override real user data
        const isMockPlaceholder = (val?: string) => {
          if (!val) return false;
          return [
            'Z5172357(With valid US Visa)',
            'Z5172357',
            'MUM 180188',
            '95X-14524',
            '1987-06-03',
            'Jeevan Vallanattu Damien',
            'u4jeevan@gmail.com',
            '+919995905647',
            '4A, Skypark Residency North Janatha Road, Palarivattom P.O, 682025 Kochi, Kerala, India'
          ].includes(val.trim());
        };

        // Check if user has saved persistent customizations in localStorage
        const savedCustomsRaw = localStorage.getItem(storageKey);
        if (savedCustomsRaw) {
          try {
            const saved = JSON.parse(savedCustomsRaw);
            if (saved.nameCustom && !isMockPlaceholder(saved.nameCustom)) initName = saved.nameCustom;
            if (saved.currentRank) initRank = saved.currentRank;
            if (saved.photoCustom) initPhoto = saved.photoCustom;
            if (saved.dobCustom && !isMockPlaceholder(saved.dobCustom)) initDob = saved.dobCustom;
            if (saved.passportCustom && !isMockPlaceholder(saved.passportCustom)) initPassport = saved.passportCustom;
            if (saved.cdcCustom && !isMockPlaceholder(saved.cdcCustom)) initCdc = saved.cdcCustom;
            if (saved.cocCustom && !isMockPlaceholder(saved.cocCustom)) initCoc = saved.cocCustom;
            if (saved.emailCustom && !isMockPlaceholder(saved.emailCustom)) initEmail = saved.emailCustom;
            if (saved.phoneCustom && !isMockPlaceholder(saved.phoneCustom)) initPhone = saved.phoneCustom;
            if (saved.addressCustom && !isMockPlaceholder(saved.addressCustom)) initAddress = saved.addressCustom;
            if (Array.isArray(saved.selectedCertIds) && saved.selectedCertIds.length > 0) {
              initSelectedCerts = new Set(saved.selectedCertIds);
            }
          } catch (e) {
            console.error('Failed to parse saved CV customizations', e);
          }
        }

        setNameCustom(initName);
        setCurrentRank(initRank);
        setPhotoCustom(initPhoto);
        setDobCustom(initDob);
        setPassportCustom(initPassport);
        setCdcCustom(initCdc);
        setCocCustom(initCoc);
        setEmailCustom(initEmail);
        setPhoneCustom(initPhone);
        setAddressCustom(initAddress);
        setSelectedCertIds(initSelectedCerts);


      } catch (err) {
        console.error('Failed to load CV data:', err);
        setVessels(VESSEL_EXPERIENCE_DATA);
      } finally {
        setLoading(false);
      }
    };

    loadCvData();
  }, [isOpen, targetUid, user, profile, me, storageKey]);

  // Handle Save & Preview Action (persists customizations to localStorage)
  const handleSaveChanges = () => {
    const customData = {
      nameCustom,
      currentRank,
      photoCustom,
      passportCustom,
      cdcCustom,
      cocCustom,
      dobCustom,
      phoneCustom,
      emailCustom,
      addressCustom,
      selectedCertIds: Array.from(selectedCertIds),
    };

    try {
      localStorage.setItem(storageKey, JSON.stringify(customData));
    } catch (e) {
      console.error('Failed to save CV customizations to localStorage', e);
    }

    setViewMode('preview');
  };

  // Handle Print Action
  const handlePrint = () => {
    window.print();
  };

  if (!isOpen) return null;

  // Filter certificates to display based on user selection
  const displayCertificates = certificates.filter(c => selectedCertIds.has(c.id));

  // Calculate sea time experience for current rank
  const rankSeaTimeStr = calculateRankSeaTime(currentRank, vessels);

  // Split employment items across Page 1 and Page 2
  const vesselsPage1 = vessels.slice(0, 8);
  const vesselsPage2 = vessels.slice(8);

  // Fit up to 6 certificates on Page 1 to balance the left column (7-8 vessels) nicely without giant empty gaps
  const maxCertsPage1 = 6;
  const certsPage1 = displayCertificates.slice(0, maxCertsPage1);
  const certsPage2 = displayCertificates.slice(maxCertsPage1);

  const isEducationOnPage1 = displayCertificates.length <= maxCertsPage1;

  return (
    <div className="cv-modal-portal-wrapper fixed inset-0 z-[80] bg-black/85 backdrop-blur-sm flex flex-col items-center overflow-y-auto p-2 sm:p-4 md:p-6 print:p-0 print:bg-white print:static print:overflow-visible">
      {/* Top Navigation / Action Bar (hidden on print) */}
      <div className="no-print w-full max-w-4xl bg-gray-900 border border-sky-800/60 rounded-xl p-3 sm:p-4 mb-4 flex flex-wrap items-center justify-between gap-3 shadow-2xl sticky top-2 z-50">
        <div className="flex items-center gap-2">
          <span className="h-3 w-3 rounded-full bg-emerald-400 animate-pulse"></span>
          <h2 className="text-base sm:text-lg font-bold text-white tracking-wide">
            {viewMode === 'edit' ? 'Edit CV Details' : 'Mariner CV Preview'}
          </h2>
        </div>

        <div className="flex items-center gap-2 sm:gap-3">
          {viewMode === 'preview' ? (
            <>
              <button
                onClick={() => setViewMode('edit')}
                className="flex items-center gap-1.5 px-3 py-2 bg-amber-500/20 text-amber-300 hover:bg-amber-500/30 border border-amber-500/50 rounded-lg text-xs sm:text-sm font-semibold transition-colors"
              >
                <EditIcon />
                Edit CV Details
              </button>

              <button
                onClick={handlePrint}
                className="flex items-center gap-2 px-4 py-2 bg-sky-500 hover:bg-sky-600 text-white rounded-lg text-xs sm:text-sm font-bold shadow-lg shadow-sky-500/30 transition-all active:scale-95"
              >
                <PrintIcon />
                Print / Save PDF
              </button>
            </>
          ) : (
            <button
              onClick={handleSaveChanges}
              className="flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs sm:text-sm font-bold shadow-lg shadow-emerald-500/30 transition-all active:scale-95"
            >
              <CheckIcon />
              Save Changes & Preview CV
            </button>
          )}

          <button
            onClick={onClose}
            className="p-1.5 text-gray-400 hover:text-white hover:bg-gray-800 rounded-lg transition-colors"
            aria-label="Close modal"
          >
            <CloseIcon />
          </button>
        </div>
      </div>

      {/* VIEW MODE: EDITING FORM */}
      {viewMode === 'edit' && (
        <div className="no-print w-full max-w-4xl bg-gray-900 border border-amber-500/40 rounded-xl p-5 mb-8 shadow-2xl text-xs animate-in fade-in duration-200">
          <div className="border-b border-gray-800 pb-3 mb-4">
            <h3 className="text-base font-bold text-amber-300 uppercase tracking-wider">Edit PDF CV Details</h3>
            <p className="text-gray-400 text-xs mt-0.5">Customize your details, upload a photo, and select certificates to show on the PDF.</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-gray-300 font-medium mb-1">Full Name</label>
              <input
                type="text"
                value={nameCustom}
                onChange={e => setNameCustom(e.target.value)}
                className="w-full bg-gray-800 border border-gray-700 rounded px-3 py-2 text-white focus:outline-none focus:border-sky-500"
              />
            </div>

            <div>
              <label className="block text-gray-300 font-medium mb-1">Current Rank (Subtitle)</label>
              <input
                type="text"
                value={currentRank}
                onChange={e => setCurrentRank(e.target.value)}
                className="w-full bg-gray-800 border border-gray-700 rounded px-3 py-2 text-white focus:outline-none focus:border-sky-500"
                placeholder="e.g. 2nd Engineer"
              />
            </div>

            <div>
              <label className="block text-gray-300 font-medium mb-1">Header Photo Upload / URL</label>
              <div className="flex items-center gap-2">
                <input
                  type="file"
                  accept="image/*"
                  onChange={e => {
                    const file = e.target.files?.[0];
                    if (file) {
                      const reader = new FileReader();
                      reader.onloadend = () => setPhotoCustom(reader.result as string);
                      reader.readAsDataURL(file);
                    }
                  }}
                  className="hidden"
                  id="cv-photo-upload-input"
                />
                <label htmlFor="cv-photo-upload-input" className="bg-sky-600 hover:bg-sky-500 text-white rounded px-2.5 py-1.5 text-xs font-semibold cursor-pointer shrink-0">
                  Upload Photo
                </label>
                <input
                  type="text"
                  value={photoCustom}
                  onChange={e => setPhotoCustom(e.target.value)}
                  className="w-full bg-gray-800 border border-gray-700 rounded px-2.5 py-1.5 text-white text-xs"
                  placeholder="Or paste photo URL..."
                />
              </div>
            </div>

            <div>
              <label className="block text-gray-300 font-medium mb-1">Date of Birth</label>
              <input
                type="date"
                value={dobCustom}
                onChange={e => setDobCustom(e.target.value)}
                className="w-full bg-gray-800 border border-gray-700 rounded px-3 py-2 text-white focus:outline-none focus:border-sky-500"
              />
            </div>

            <div>
              <label className="block text-gray-300 font-medium mb-1">Passport & Visa Details</label>
              <input
                type="text"
                value={passportCustom}
                onChange={e => setPassportCustom(e.target.value)}
                className="w-full bg-gray-800 border border-gray-700 rounded px-3 py-2 text-white focus:outline-none focus:border-sky-500"
                placeholder="e.g. Z5172357(With valid US Visa)"
              />
            </div>

            <div>
              <label className="block text-gray-300 font-medium mb-1">CDC Number</label>
              <input
                type="text"
                value={cdcCustom}
                onChange={e => setCdcCustom(e.target.value)}
                className="w-full bg-gray-800 border border-gray-700 rounded px-3 py-2 text-white focus:outline-none focus:border-sky-500"
                placeholder="e.g. MUM 180188"
              />
            </div>

            <div>
              <label className="block text-gray-300 font-medium mb-1">CoC Number</label>
              <input
                type="text"
                value={cocCustom}
                onChange={e => setCocCustom(e.target.value)}
                className="w-full bg-gray-800 border border-gray-700 rounded px-3 py-2 text-white focus:outline-none focus:border-sky-500"
                placeholder="e.g. 95X-14524"
              />
            </div>

            <div>
              <label className="block text-gray-300 font-medium mb-1">Email Address</label>
              <input
                type="email"
                value={emailCustom}
                onChange={e => setEmailCustom(e.target.value)}
                className="w-full bg-gray-800 border border-gray-700 rounded px-3 py-2 text-white focus:outline-none focus:border-sky-500"
              />
            </div>

            <div>
              <label className="block text-gray-300 font-medium mb-1">Phone Number</label>
              <input
                type="text"
                value={phoneCustom}
                onChange={e => setPhoneCustom(e.target.value)}
                className="w-full bg-gray-800 border border-gray-700 rounded px-3 py-2 text-white focus:outline-none focus:border-sky-500"
              />
            </div>

            <div className="sm:col-span-2 md:col-span-3">
              <label className="block text-gray-300 font-medium mb-1">Location Address</label>
              <input
                type="text"
                value={addressCustom}
                onChange={e => setAddressCustom(e.target.value)}
                className="w-full bg-gray-800 border border-gray-700 rounded px-3 py-2 text-white focus:outline-none focus:border-sky-500"
              />
            </div>

            {/* Certificate Multi-Selection */}
            <div className="sm:col-span-2 md:col-span-3 border-t border-gray-800 pt-4 mt-2">
              <div className="flex justify-between items-center mb-2.5">
                <label className="text-amber-300 font-bold text-xs uppercase tracking-wider">
                  Select Certificates to Show on PDF CV ({selectedCertIds.size}/{certificates.length})
                </label>
                <div className="flex gap-4 text-xs font-semibold">
                  <button
                    type="button"
                    onClick={() => setSelectedCertIds(new Set(certificates.map(c => c.id)))}
                    className="text-sky-400 hover:underline"
                  >
                    Select All
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedCertIds(new Set())}
                    className="text-gray-400 hover:underline"
                  >
                    Deselect All
                  </button>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5 max-h-48 overflow-y-auto bg-gray-800/80 p-3 rounded-lg border border-gray-700">
                {certificates.map(cert => (
                  <label key={cert.id} className="flex items-center gap-2 text-gray-200 text-xs cursor-pointer hover:text-white truncate">
                    <input
                      type="checkbox"
                      checked={selectedCertIds.has(cert.id)}
                      onChange={e => {
                        const next = new Set(selectedCertIds);
                        if (e.target.checked) next.add(cert.id);
                        else next.delete(cert.id);
                        setSelectedCertIds(next);
                      }}
                      className="rounded border-gray-600 bg-gray-700 text-sky-500 focus:ring-sky-500 h-4 w-4 shrink-0"
                    />
                    <span className="truncate font-medium" title={cert.name}>{cert.name}</span>
                  </label>
                ))}
              </div>
            </div>
          </div>

          <div className="mt-6 pt-4 border-t border-gray-800 flex justify-end">
            <button
              type="button"
              onClick={handleSaveChanges}
              className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-500 text-white px-5 py-2.5 rounded-lg font-bold text-sm transition-all shadow-lg shadow-emerald-500/30 active:scale-95"
            >
              <CheckIcon />
              Save Changes & Preview CV
            </button>
          </div>
        </div>
      )}

      {/* VIEW MODE: PREVIEW (PRINTABLE CV DOCUMENT) */}
      {viewMode === 'preview' && (
        loading ? (
          <div className="text-center py-20 text-sky-400 font-semibold">Loading your Mariner CV preview...</div>
        ) : (
          /* Printable CV Document Container */
          <div className="cv-document-wrapper flex flex-col gap-8 items-center w-full max-w-[215mm] pb-12 print:gap-0 print:pb-0 print:w-full print:max-w-none">
            {/* ================= PAGE 1 ================= */}
            <div className="cv-page bg-white text-slate-800 shadow-2xl rounded-sm print:rounded-none print:shadow-none w-full min-h-[297mm] p-[10mm] sm:p-[12mm] box-border relative flex flex-col justify-between print:min-h-0 print:p-0 print:m-0">
              <div>
                {/* Dark Header Banner */}
                <div className="cv-header bg-[#242c3d] text-white rounded-md p-4 sm:p-5 flex items-center gap-4 sm:gap-5 mb-5 shadow-sm print:bg-[#242c3d] print:text-white">
                  <div className="shrink-0">
                    <img
                      src={photoCustom || (nameCustom ? `https://ui-avatars.com/api/?name=${encodeURIComponent(nameCustom)}&background=0284c7&color=fff&bold=true` : 'https://i.pravatar.cc/150?u=mariner')}
                      alt={nameCustom}
                      className="w-20 h-24 sm:w-24 sm:h-28 object-cover rounded-md border border-slate-600 shadow"

                      onError={e => {
                        e.currentTarget.src = `https://ui-avatars.com/api/?name=${encodeURIComponent(nameCustom)}&background=0284c7&color=fff&bold=true`;
                      }}
                    />
                  </div>

                  <div className="flex-1 min-w-0">
                    <h1 className="text-xl sm:text-2xl font-bold uppercase tracking-wider text-white truncate leading-tight font-sans">
                      {nameCustom}
                    </h1>
                    <p className="text-sm text-sky-300 font-medium mt-0.5 mb-2.5">
                      Current Rank-{currentRank} {rankSeaTimeStr ? `(${rankSeaTimeStr})` : ''}
                    </p>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-300">
                      <span className="flex items-center gap-1.5">
                        <EmailIcon />
                        {emailCustom}
                      </span>
                      <span className="flex items-center gap-1.5">
                        <PhoneIcon />
                        {phoneCustom}
                      </span>
                    </div>

                    <div className="flex items-start gap-1.5 text-[10.5px] text-slate-300 mt-1">
                      <LocationIcon />
                      <span className="leading-snug">{addressCustom}</span>
                    </div>
                  </div>
                </div>

                {/* 2-Column Body */}
                <div className="grid grid-cols-12 gap-5 sm:gap-6">
                  {/* Left Column: Employment */}
                  <div className="col-span-7 pr-1">
                    <h2 className="text-base font-normal text-slate-600 border-b border-slate-200 pb-1 mb-3">
                      Employment
                    </h2>

                    <div className="space-y-3.5">
                      {vesselsPage1.map(vessel => (
                        <div key={vessel.id} className="text-[11px] leading-tight">
                          <div className="flex justify-between items-baseline font-bold text-slate-900 uppercase">
                            <span className="truncate pr-2">{vessel.name}{vessel.imo ? `(IMO-${vessel.imo})` : ''}</span>
                            <span className="text-[10.5px] font-normal text-slate-500 whitespace-nowrap">
                              {formatMonthYear(vessel.serviceStart)} - {formatMonthYear(vessel.serviceEnd)}
                            </span>
                          </div>
                          <div className="text-slate-600 font-medium uppercase mt-0.5">{vessel.rank}</div>
                          {vessel.company && <div className="text-slate-700 uppercase font-medium">COMPANY-{vessel.company}</div>}
                          {vessel.flag && <div className="text-slate-500 uppercase">FLAG-{vessel.flag}</div>}
                          {vessel.grtNrt && <div className="text-slate-500 uppercase">GRT-{vessel.grtNrt}</div>}
                          {vessel.mainEngine && <div className="text-slate-500 uppercase">M.E-{vessel.mainEngine}</div>}
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Right Column: Personal Details -> Certificates (ALL FIRST) -> Education (ALWAYS AFTER) */}
                  <div className="col-span-5 border-l border-slate-100 pl-4 sm:pl-5">
                    {/* Personal details */}
                    <div className="mb-4">
                      <h2 className="text-base font-normal text-slate-600 border-b border-slate-200 pb-1 mb-2.5">
                        Personal details
                      </h2>
                      <div className="space-y-2 text-[11px]">
                        <div>
                          <div className="text-slate-500 text-[10.5px]">Date of birth</div>
                          <div className="font-medium text-slate-800">{formatFullDate(dobCustom)}</div>
                        </div>
                        <div>
                          <div className="text-slate-500 text-[10.5px]">Passport</div>
                          <div className="font-medium text-slate-800">{passportCustom}</div>
                        </div>
                        <div>
                          <div className="text-slate-500 text-[10.5px]">CDC</div>
                          <div className="font-medium text-slate-800">{cdcCustom}</div>
                        </div>
                        <div>
                          <div className="text-slate-500 text-[10.5px]">CoC</div>
                          <div className="font-medium text-slate-800">{cocCustom}</div>
                        </div>
                      </div>
                    </div>

                    {/* Certificates (FIRST SECTION IN RIGHT COLUMN) */}
                    {certsPage1.length > 0 && (
                      <div className="mb-4">
                        <h2 className="text-base font-normal text-slate-600 border-b border-slate-200 pb-1 mb-2.5">
                          Certificates
                        </h2>
                        <div className="space-y-2.5">
                          {certsPage1.map((cert, idx) => (
                            <div key={cert.id} className="text-[10.5px]">
                              <div className="font-bold text-slate-900 uppercase leading-snug">{cert.name}</div>
                              <div className="text-slate-500 uppercase text-[9.5px] mt-0.5">
                                {cert.institute} {cert.number ? `• NO: ${cert.number}` : ''}
                              </div>
                              <div className="mt-1 text-[9.5px] text-slate-600 flex justify-between font-medium">
                                <span>Issue: {formatSlashDate(cert.issueDate)}</span>
                                <span>Expiry: {formatSlashDate(cert.expiryDate)}</span>
                              </div>
                              {idx < certsPage1.length - 1 && (
                                <div className="border-b border-slate-200 mt-2 mb-2"></div>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Education (ALWAYS RENDERED AFTER CERTIFICATES) */}
                    {isEducationOnPage1 && (
                      <div className="mt-4">
                        <h2 className="text-base font-normal text-slate-600 border-b border-slate-200 pb-1 mb-2.5">
                          Education
                        </h2>
                        <div className="space-y-2.5 text-[11px]">
                          {profile.education?.map(edu => (
                            <div key={edu.id}>
                              <div className="font-bold text-slate-900 leading-tight">{edu.degree}</div>
                              <div className="text-slate-500 text-[10px] leading-tight mt-0.5">{edu.institution}</div>
                              <div className="text-slate-400 text-[10px] mt-0.5">{edu.year}</div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Page 1 indicator */}
              <div className="text-right text-[10px] text-slate-400 pt-4 print:hidden">Page 1 of 2</div>
            </div>

            {/* ================= PAGE 2 ================= */}
            {(vesselsPage2.length > 0 || certsPage2.length > 0 || !isEducationOnPage1) && (
              <div className="cv-page cv-page-break bg-white text-slate-800 shadow-2xl rounded-sm print:rounded-none print:shadow-none w-full min-h-[297mm] p-[10mm] sm:p-[12mm] box-border relative flex flex-col justify-between print:min-h-0 print:p-0 print:m-0">
                <div>
                  <div className="grid grid-cols-12 gap-5 sm:gap-6 pt-4">
                    {/* Left Column: Remaining Employment */}
                    <div className="col-span-7 pr-1">
                      {vesselsPage2.length > 0 && (
                        <div className="space-y-4">
                          {vesselsPage2.map(vessel => (
                            <div key={vessel.id} className="text-[11px] leading-tight">
                              <div className="flex justify-between items-baseline font-bold text-slate-900 uppercase">
                                <span className="truncate pr-2">{vessel.name}{vessel.imo ? `(IMO-${vessel.imo})` : ''}</span>
                                <span className="text-[10.5px] font-normal text-slate-500 whitespace-nowrap">
                                  {formatMonthYear(vessel.serviceStart)} - {formatMonthYear(vessel.serviceEnd)}
                                </span>
                              </div>
                              <div className="text-slate-600 font-medium uppercase mt-0.5">{vessel.rank}</div>
                              {vessel.company && <div className="text-slate-700 uppercase font-medium">COMPANY-{vessel.company}</div>}
                              {vessel.flag && <div className="text-slate-500 uppercase">FLAG-{vessel.flag}</div>}
                              {vessel.grtNrt && <div className="text-slate-500 uppercase">GRT-{vessel.grtNrt}</div>}
                              {vessel.mainEngine && <div className="text-slate-500 uppercase">M.E-{vessel.mainEngine}</div>}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Right Column: Remaining Certificates (CONTINUED) -> THEN Education */}
                    <div className="col-span-5 border-l border-slate-100 pl-4 sm:pl-5">
                      {certsPage2.length > 0 && (
                        <div className="mb-4">
                          <h2 className="text-base font-normal text-slate-600 border-b border-slate-200 pb-1 mb-2.5">
                            Certificates (Contd.)
                          </h2>
                          <div className="space-y-2.5">
                            {certsPage2.map((cert, idx) => (
                              <div key={cert.id} className="text-[10.5px]">
                                <div className="font-bold text-slate-900 uppercase leading-snug">{cert.name}</div>
                                <div className="text-slate-500 uppercase text-[9.5px] mt-0.5">
                                  {cert.institute} {cert.number ? `• NO: ${cert.number}` : ''}
                                </div>
                                <div className="mt-1 text-[9.5px] text-slate-600 flex justify-between font-medium">
                                  <span>Issue: {formatSlashDate(cert.issueDate)}</span>
                                  <span>Expiry: {formatSlashDate(cert.expiryDate)}</span>
                                </div>
                                {idx < certsPage2.length - 1 && (
                                  <div className="border-b border-slate-200 mt-2 mb-2"></div>
                                )}
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Education rendered AFTER all certificates */}
                      {!isEducationOnPage1 && (
                        <div className="mt-4">
                          <h2 className="text-base font-normal text-slate-600 border-b border-slate-200 pb-1 mb-2.5">
                            Education
                          </h2>
                          <div className="space-y-2.5 text-[11px]">
                            {profile.education?.map(edu => (
                              <div key={edu.id}>
                                <div className="font-bold text-slate-900 leading-tight">{edu.degree}</div>
                                <div className="text-slate-500 text-[10px] leading-tight mt-0.5">{edu.institution}</div>
                                <div className="text-slate-400 text-[10px] mt-0.5">{edu.year}</div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Page 2 indicator */}
                <div className="text-right text-[10px] text-slate-400 pt-4 print:hidden">Page 2 of 2</div>
              </div>
            )}
          </div>
        )
      )}

      {/* Embedded CSS for Print Mode to isolate CV PDF rendering */}
      <style>{`
        @media print {
          body {
            background-color: #ffffff !important;
            color: #000000 !important;
            margin: 0 !important;
            padding: 0 !important;
          }

          /* Hide site header, main, footer, navigation, floating action buttons and no-print elements */
          .no-print, nav, button, [class*="fixed"], #root > div > header, #root > div > main, #root > div > footer {
            display: none !important;
          }

          .cv-header {
            display: flex !important;
            background-color: #242c3d !important;
            color: #ffffff !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }

          .cv-modal-portal-wrapper {
            position: static !important;
            display: block !important;
            width: 100% !important;
            height: auto !important;
            background: white !important;
            overflow: visible !important;
            padding: 0 !important;
            margin: 0 !important;
          }

          .cv-document-wrapper {
            display: block !important;
            width: 100% !important;
            max-width: 100% !important;
            margin: 0 !important;
            padding: 0 !important;
          }

          .cv-page {
            box-shadow: none !important;
            border-radius: 0 !important;
            margin: 0 !important;
            padding: 10mm 12mm !important;
            width: 210mm !important;
            min-height: 297mm !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }

          .cv-page-break {
            page-break-before: always !important;
            break-before: page !important;
          }

          @page {
            size: A4 portrait;
            margin: 0;
          }
        }
      `}</style>
    </div>
  );
};

export default MarinerCvModal;
