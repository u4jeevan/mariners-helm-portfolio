import { Filesystem, Directory } from '@capacitor/filesystem';
import { Capacitor } from '@capacitor/core';
import { Share } from '@capacitor/share';
import { get, set } from 'idb-keyval';
import JSZip from 'jszip';
import { convertGoogleDriveLink } from '../utils';
import type { FamilyMember, Item, LinkedDocument, UserProfile, Certificate } from '../types';
import { firestore } from './firebase';

const PROFILE_KEY = 'user_profile_cache';
const FILE_CACHE_NAME = 'document-cache-v1';

/**
 * Offline Service to handle data persistence and file caching.
 */
export const offlineService = {
    /**
     * Shares documents.
     * On Mobile: Uses native share with file attachments if available.
     * On Web: Opens mail/whatsapp with direct download links.
     */
    async shareFiles(docs: { title: string; url: string; owner: string }[], recipientEmail: string = '') {
        const bodyText = `Here are the documents you requested:\n\n` +
            docs.map(d => `- ${d.title} (${d.owner}): ${convertGoogleDriveLink(d.url)}`).join('\n') +
            `\n\nShared from my personal portfolio.`;

        if (Capacitor.isNativePlatform()) {
            try {
                const filesToShare: string[] = [];

                // Try to get local URIs for files
                for (const doc of docs) {
                    const localUri = await this.getLocalFileUri(`${doc.title.replace(/\s+/g, '_')}_${doc.owner.replace(/\s+/g, '_')}`);
                    if (localUri) {
                        filesToShare.push(localUri);
                    }
                }

                await Share.share({
                    title: 'Documents Shared',
                    text: bodyText,
                    files: filesToShare,
                    dialogTitle: 'Share Documents',
                });
                return null;
            } catch (error) {
                console.error('Native share failed, falling back to message', error);
            }
        }

        // Web fallback
        return {
            mailTo: `mailto:${recipientEmail}?subject=${encodeURIComponent("Documents Shared")}&body=${encodeURIComponent(bodyText)}`,
            whatsapp: `https://wa.me/?text=${encodeURIComponent(bodyText)}`
        };
    },
    async getLocalFileUri(fileName: string): Promise<string | null> {
        try {
            const stat = await Filesystem.stat({
                path: `documents/${fileName}`,
                directory: Directory.Data,
            });
            return stat.uri;
        } catch {
            return null;
        }
    },
    /**
     * Saves the user profile to IndexedDB for offline access.
     */
    async saveProfileLocally(profile: UserProfile): Promise<void> {
        try {
            await set(PROFILE_KEY, profile);
            console.log('Profile saved for offline access.');
        } catch (error) {
            console.error('Failed to save profile locally:', error);
        }
    },

    /**
     * Loads the user profile from local storage.
     */
    async getLocalProfile(): Promise<UserProfile | null> {
        try {
            return await get(PROFILE_KEY);
        } catch (error) {
            console.error('Failed to load local profile:', error);
            return null;
        }
    },

    /**
     * Caches a file for offline access.
     */
    async cacheFile(url: string, fileName: string): Promise<string> {
        if (!url) return '';
        const directUrl = convertGoogleDriveLink(url);

        try {
            if (Capacitor.isNativePlatform()) {
                // Mobile Implementation: Save to local filesystem
                const response = await fetch(directUrl);
                const blob = await response.blob();
                const base64Data = await this.blobToBase64(blob);

                const savedFile = await Filesystem.writeFile({
                    path: `documents/${fileName}`,
                    data: base64Data,
                    directory: Directory.Data,
                    recursive: true,
                });

                return Capacitor.convertFileSrc(savedFile.uri);
            } else {
                // Web Implementation: Use Cache API
                const cache = await caches.open(FILE_CACHE_NAME);
                const response = await fetch(directUrl);
                if (response.ok) {
                    await cache.put(directUrl, response.clone());
                    return directUrl;
                }
            }
        } catch (error) {
            console.error(`Failed to cache file: ${fileName}`, error);
        }
        return directUrl;
    },

    /**
     * Aggregates all documents and creates a ZIP archive.
     */
    async downloadAllAsZip(profile: UserProfile, uid?: string): Promise<void> {
        console.log('Starting ZIP generation');
        const zip = new JSZip();
        const mainFolder = zip.folder("My_Documents");
        let filesAdded = 0;
        let itemsAttempted = 0;

        const categories = ['officialDocuments', 'bankAccounts', 'properties', 'vehicles', 'policies', 'educationRecords'] as const;

        if (!profile.family || profile.family.length === 0) {
            console.warn('No family members found in profile');
        } else {
            for (const member of profile.family) {
                console.log(`Processing member: ${member.name}`);
                const memberFolderName = member.name.replace(/[^\w\s-]/g, '').replace(/\s+/g, '_') || `Member_${Math.random().toString(36).substr(2, 9)}`;
                const memberFolder = mainFolder?.folder(memberFolderName);

                for (const cat of categories) {
                    const items = (member[cat] || []) as any[];
                    for (const item of items) {
                        const itemName = (item.name || item.policyName || item.bankName || "Document").replace(/[^\w\s-]/g, '').replace(/\s+/g, '_');
                        const identity = item.number || item.policyNumber || item.accountNumber || "";
                        const fullBaseName = identity ? `${itemName}_${identity}` : itemName;

                        // Main document URL
                        if (item.url) {
                            itemsAttempted++;
                            const success = await this.addFileToZip(memberFolder, item.url, `${fullBaseName}_main`);
                            if (success) filesAdded++;
                        }

                        // Linked documents (handle both item.documents and item.data.documents)
                        const docList = item.documents || (item.data && item.data.documents);
                        if (docList && Array.isArray(docList)) {
                            for (const doc of docList) {
                                if (doc.url && doc.name) {
                                    itemsAttempted++;
                                    const success = await this.addFileToZip(memberFolder, doc.url, `${fullBaseName}_${doc.name.replace(/[^\w\s-]/g, '').replace(/\s+/g, '_')}`);
                                    if (success) filesAdded++;
                                }
                            }
                        }
                    }
                }
            }
        }

        // Add Certificates from separate collection if uid provided
        if (uid) {
            try {
                const certsFolder = mainFolder?.folder("Certificates");
                const querySnapshot = await firestore.collection(`users/${uid}/certificates`).get();
                const certificates = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Certificate));

                if (certificates.length > 0) {
                    console.log(`Found ${certificates.length} certificates to add`);
                    for (const cert of certificates) {
                        if (cert.documentUrl) {
                            itemsAttempted++;
                            const certName = cert.shortName || cert.name;
                            const fileName = `${certName.replace(/[^\w\s-]/g, '').replace(/\s+/g, '_')}_${cert.number || cert.id}`;
                            const success = await this.addFileToZip(certsFolder, cert.documentUrl, fileName);
                            if (success) filesAdded++;
                        }
                    }
                }
            } catch (error) {
                console.error("Error fetching certificates for ZIP:", error);
            }
        }

        if (filesAdded === 0) {
            if (itemsAttempted > 0) {
                alert(`Found ${itemsAttempted} links, but all failed to download. Check your internet or Google Drive permissions.`);
            } else {
                alert("No documents were found to download.");
            }
            return;
        }

        const content = await zip.generateAsync({ type: "blob" });

        if (Capacitor.isNativePlatform()) {
            // Mobile: Save to temp and Share
            try {
                const fullBase64 = await this.blobToBase64(content);
                // Strip the "data:application/zip;base64," prefix
                const base64Data = fullBase64.split(',')[1] || fullBase64;
                const fileName = `Mariners_Helm_Archive_${new Date().toISOString().split('T')[0]}.zip`;

                const savedFile = await Filesystem.writeFile({
                    path: fileName,
                    data: base64Data,
                    directory: Directory.Cache,
                });

                await Share.share({
                    title: 'My Documents Archive',
                    text: `Your document archive from Mariner's Helm is ready (${filesAdded} files).`,
                    url: savedFile.uri,
                });
            } catch (error) {
                console.error('Failed to share ZIP archive on mobile:', error);
                alert("Failed to share archive. Please check permissions.");
            }
        } else {
            // Web: standard anchor download
            const url = URL.createObjectURL(content);
            const link = document.createElement("a");
            link.href = url;
            link.download = `Mariners_Helm_Archive_${new Date().toISOString().split('T')[0]}.zip`;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            URL.revokeObjectURL(url);
        }
    },

    /**
     * Helper to fetch a file and add it to a JSZip instance.
     */
    async addFileToZip(zipFolder: JSZip | null | undefined, url: string, baseName: string): Promise<boolean> {
        if (!url || !zipFolder) return false;
        try {
            // Helper to convert Google Drive links to direct download links
            const getDirectUrl = (inputUrl: string) => {
                const fileIdMatch = inputUrl.match(/[-\w]{25,}(?!.*[-\w]{25,})/);
                if (fileIdMatch && (inputUrl.includes('drive.google.com') || inputUrl.includes('docs.google.com'))) {
                    return `https://drive.google.com/uc?export=download&id=${fileIdMatch[0]}`;
                }
                return inputUrl;
            };

            const directUrl = getDirectUrl(url);
            console.log(`Fetching: ${baseName} from ${directUrl}`);

            const response = await fetch(directUrl);
            if (!response.ok) {
                console.error(`Fetch failed for ${baseName}: ${response.status} ${response.statusText}`);
                return false;
            }

            const blob = await response.blob();

            // Determine extension
            let extension = "pdf";
            const contentType = blob.type.toLowerCase();
            if (contentType.includes('image/jpeg') || contentType.includes('image/jpg')) extension = "jpg";
            else if (contentType.includes('image/png')) extension = "png";
            else if (contentType.includes('image/webp')) extension = "webp";
            else if (contentType.includes('application/msword') || contentType.includes('officedocument.word')) extension = "doc";
            else if (contentType.includes('text/plain')) extension = "txt";

            // If the URL itself has an extension, try to use that
            const urlExt = url.split(/[#?]/)[0].split('.').pop()?.toLowerCase();
            if (urlExt && ['jpg', 'jpeg', 'png', 'pdf', 'doc', 'docx', 'txt'].includes(urlExt)) {
                extension = urlExt === 'jpeg' ? 'jpg' : urlExt;
            }

            zipFolder.file(`${baseName.replace(/[^\w\s-]/g, '_')}.${extension}`, blob);
            return true;
        } catch (e) {
            console.error(`Failed to add ${baseName} to ZIP`, e);
            return false;
        }
    },

    blobToBase64(blob: Blob): Promise<string> {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onerror = reject;
            reader.onload = () => resolve(reader.result as string);
            reader.readAsDataURL(blob);
        });
    }
};

/**
 * Legacy support for syncAllDocuments (used in older parts of the app).
 * Updates current implementation to use the new offlineService.
 */
export const syncAllDocuments = async (member: FamilyMember): Promise<void> => {
    // This could just trigger cacheFile for all items
    const categories = ['officialDocuments', 'bankAccounts', 'properties', 'vehicles', 'policies', 'educationRecords'] as const;
    for (const cat of categories) {
        const items = (member[cat] || []) as any[];
        for (const item of items) {
            if (item.url) await offlineService.cacheFile(item.url, `${item.id}_main`);
            if (item.documents) {
                for (const doc of item.documents) {
                    if (doc.url) await offlineService.cacheFile(doc.url, `${doc.id}`);
                }
            }
        }
    }
};
