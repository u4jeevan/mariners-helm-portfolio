import React, { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useProfile } from '../contexts/ProfileContext';
import { getWhatsAppShareLink } from '../utils';

interface ShareModalProps {
    isOpen: boolean;
    onClose: () => void;
}

const CopyIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" /></svg>;
const CheckIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>;
const MailIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" /></svg>;
const WhatsAppIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" viewBox="0 0 24 24" fill="currentColor"><path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946.003-6.556 5.338-11.891 11.893-11.891 3.181.001 6.167 1.24 8.413 3.488 2.245 2.248 3.481 5.236 3.48 8.414-.003 6.557-5.338 11.892-11.894 11.892-1.99-.001-3.951-.5-5.688-1.448l-6.305 1.654zm6.597-3.807c1.676.995 3.276 1.591 5.392 1.592 5.448 0 9.886-4.434 9.889-9.885.002-5.462-4.415-9.89-9.881-9.892-5.452 0-9.887 4.434-9.889 9.886-.001 2.267.655 4.398 1.908 6.161l-1.317 4.814 4.893-1.282zM9.06 8.903c-.193 0-.38.019-.558.056-.178.037-.365.118-.463.187-.132.095-.27.232-.39.41-.12.179-.25.385-.348.616-.174.402-.338.836-.338 1.396s.215 1.25.338 1.481c.07.152.173.29.302.42.13.13.288.25.463.354.51.305 1.162.363 1.162.363.333 0 .619-.06.859-.109.24-.049.638-.282.887-.543.248-.26.438-.57.572-.911.133-.34.204-.707.204-1.134 0-.428-.07-.852-.205-1.183-.134-.33-.324-.64-.572-.9-.249-.261-.639-.493-.888-.542-.24-.05-.526-.11-.859-.11z" /></svg>;


const ShareModal: React.FC<ShareModalProps> = ({ isOpen, onClose }) => {
    const { user } = useAuth();
    const { profile } = useProfile();
    const [copied, setCopied] = useState(false);
    const [recipientEmail, setRecipientEmail] = useState('');

    if (!isOpen) return null;

    // Use window.location.href and the URL object for the most robust link.
    // This preserves the full path (like /index.html) which is required by the server.
    const url = new URL(window.location.href);
    url.search = ''; // Clear existing query params

    // Include the user's UID in the URL so visitors can see their specific profile.
    // We add it to the hash to maintain compatibility with the SPA routing.
    url.hash = `#public?uid=${user?.uid || ''}`;
    const publicUrl = url.toString();

    const firstName = profile.name.split(' ')[0];
    const shareText = `Check out ${firstName}'s professional portfolio: ${publicUrl}`;

    const handleCopy = () => {
        navigator.clipboard.writeText(publicUrl).then(() => {
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        });
    };

    const mailToLink = `mailto:${recipientEmail}?subject=${encodeURIComponent(firstName + "'s Professional Portfolio")}&body=${encodeURIComponent(shareText)}`;
    const whatsappLink = getWhatsAppShareLink(shareText);

    return (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4" onClick={onClose}>
            <div
                className="bg-black/80 backdrop-blur-md rounded-2xl p-8 border border-sky-800/50 glow-border w-full max-w-lg"
                onClick={e => e.stopPropagation()}
            >
                <h2 className="text-2xl font-bold text-white mb-2">Share Your Public Portfolio</h2>
                <p className="text-gray-400 mb-6 text-sm">A view-only link will be shared, hiding your sensitive documents and financial data.</p>

                <div className="flex items-center bg-gray-900/50 border border-sky-800/50 rounded-lg p-1">
                    <input type="text" readOnly value={publicUrl} className="w-full bg-transparent text-gray-300 px-3 py-2 focus:outline-none" />
                    <button onClick={handleCopy} className={`flex items-center justify-center gap-2 px-4 py-2 rounded-md text-sm font-semibold transition-all duration-200 ${copied ? 'bg-green-500/20 text-green-300' : 'bg-sky-500/20 text-sky-300 hover:bg-sky-500/30'}`}>
                        {copied ? <CheckIcon /> : <CopyIcon />}
                        {copied ? 'Copied!' : 'Copy'}
                    </button>
                </div>

                <div className="mt-6">
                    <label htmlFor="recipientEmail" className="block text-sm font-medium text-gray-300 mb-1">
                        Recipient's Email (Optional)
                    </label>
                    <input
                        type="email"
                        id="recipientEmail"
                        placeholder="Enter email to pre-fill"
                        value={recipientEmail}
                        onChange={(e) => setRecipientEmail(e.target.value)}
                        className="w-full bg-gray-800/50 border border-sky-800/50 text-white px-3 py-2.5 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500"
                    />
                </div>

                <div className="flex flex-col sm:flex-row gap-4 mt-4">
                    <a href={mailToLink} className="w-full flex justify-center items-center gap-3 bg-gray-800/80 text-white font-semibold px-6 py-3 rounded-lg hover:bg-gray-700 transition-all duration-300">
                        <MailIcon /> Share via Email
                    </a>
                    <a href={whatsappLink} target="_blank" rel="noopener noreferrer" className="w-full flex justify-center items-center gap-3 bg-green-600/90 text-white font-semibold px-6 py-3 rounded-lg hover:bg-green-700 transition-all duration-300">
                        <WhatsAppIcon /> Share on WhatsApp
                    </a>
                </div>
            </div>
        </div>
    );
};

export default ShareModal;
