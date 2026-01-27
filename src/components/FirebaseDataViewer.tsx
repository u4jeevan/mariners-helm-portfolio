import React, { useState, useEffect } from 'react';
import { auth, firestore } from '../services/firebase';
import firebase from 'firebase/compat/app';

interface CollectionData {
    name: string;
    documents: any[];
    loading: boolean;
    error: string | null;
}

interface StorageFile {
    name: string;
    fullPath: string;
    downloadURL: string;
    size: number;
    contentType: string;
}

const FirebaseDataViewer: React.FC = () => {
    const [user, setUser] = useState<firebase.User | null>(null);
    const [collections, setCollections] = useState<CollectionData[]>([]);
    const [storageFiles, setStorageFiles] = useState<StorageFile[]>([]);
    const [loading, setLoading] = useState(false);
    const [activeTab, setActiveTab] = useState<'firestore' | 'storage'>('firestore');

    // Common collection names to check
    const collectionNames = [
        'users',
        'projects',
        'portfolio',
        'skills',
        'experience',
        'education',
        'certifications',
        'achievements',
        'contact',
        'messages',
        'blog',
        'posts',
        'tasks',
        'goals',
        'notes',
        'documents',
        'photos',
        'images',
        'files',
        'settings',
        'profile'
    ];

    useEffect(() => {
        const unsubscribe = auth.onAuthStateChanged((user) => {
            setUser(user);
            if (user) {
                loadFirestoreData();
                loadStorageFiles();
            }
        });

        return () => unsubscribe();
    }, []);

    const handleGoogleSignIn = async () => {
        try {
            const provider = new firebase.auth.GoogleAuthProvider();
            await auth.signInWithPopup(provider);
        } catch (error: any) {
            console.error('Sign in error:', error);
            alert('Failed to sign in: ' + error.message);
        }
    };

    const loadFirestoreData = async () => {
        setLoading(true);
        const collectionData: CollectionData[] = [];

        for (const collectionName of collectionNames) {
            try {
                const snapshot = await firestore.collection(collectionName).get();

                if (!snapshot.empty) {
                    const documents = snapshot.docs.map(doc => ({
                        id: doc.id,
                        ...doc.data()
                    }));

                    collectionData.push({
                        name: collectionName,
                        documents,
                        loading: false,
                        error: null
                    });
                }
            } catch (error: any) {
                console.error(`Error loading ${collectionName}:`, error);
                // Only add if there's a meaningful error (not just "not found")
                if (error.code !== 'permission-denied') {
                    collectionData.push({
                        name: collectionName,
                        documents: [],
                        loading: false,
                        error: error.message
                    });
                }
            }
        }

        setCollections(collectionData);
        setLoading(false);
    };

    const loadStorageFiles = async () => {
        try {
            const storage = firebase.storage();
            const storageRef = storage.ref();

            const listAllFiles = async (ref: firebase.storage.Reference): Promise<StorageFile[]> => {
                const result = await ref.listAll();
                const files: StorageFile[] = [];

                for (const fileRef of result.items) {
                    try {
                        const url = await fileRef.getDownloadURL();
                        const metadata = await fileRef.getMetadata();

                        files.push({
                            name: fileRef.name,
                            fullPath: fileRef.fullPath,
                            downloadURL: url,
                            size: metadata.size,
                            contentType: metadata.contentType || 'unknown'
                        });
                    } catch (error) {
                        console.error(`Error getting file ${fileRef.name}:`, error);
                    }
                }

                // Recursively get files from subdirectories
                for (const folderRef of result.prefixes) {
                    const subFiles = await listAllFiles(folderRef);
                    files.push(...subFiles);
                }

                return files;
            };

            const files = await listAllFiles(storageRef);
            setStorageFiles(files);
        } catch (error: any) {
            console.error('Error loading storage files:', error);
        }
    };

    const downloadAsJSON = () => {
        const data = {
            exportedAt: new Date().toISOString(),
            user: {
                uid: user?.uid,
                email: user?.email,
                displayName: user?.displayName
            },
            collections: collections.reduce((acc, col) => {
                acc[col.name] = col.documents;
                return acc;
            }, {} as Record<string, any[]>),
            storage: storageFiles
        };

        const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `firebase-backup-${new Date().toISOString().split('T')[0]}.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    };

    if (!user) {
        return (
            <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 flex items-center justify-center p-4">
                <div className="bg-white/10 backdrop-blur-lg rounded-2xl p-8 max-w-md w-full border border-white/20">
                    <h1 className="text-3xl font-bold text-white mb-4">Firebase Data Viewer</h1>
                    <p className="text-gray-300 mb-6">
                        Sign in with Google to view and export your Firebase data
                    </p>
                    <button
                        onClick={handleGoogleSignIn}
                        className="w-full bg-white text-gray-900 font-semibold py-3 px-6 rounded-lg hover:bg-gray-100 transition-colors flex items-center justify-center gap-3"
                    >
                        <svg className="w-5 h-5" viewBox="0 0 24 24">
                            <path fill="currentColor" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                            <path fill="currentColor" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                            <path fill="currentColor" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
                            <path fill="currentColor" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
                        </svg>
                        Sign in with Google
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 p-4">
            <div className="max-w-7xl mx-auto">
                {/* Header */}
                <div className="bg-white/10 backdrop-blur-lg rounded-2xl p-6 mb-6 border border-white/20">
                    <div className="flex items-center justify-between">
                        <div>
                            <h1 className="text-3xl font-bold text-white mb-2">Firebase Data Viewer</h1>
                            <p className="text-gray-300">
                                Signed in as: <span className="font-semibold">{user.email}</span>
                            </p>
                        </div>
                        <div className="flex gap-3">
                            <button
                                onClick={downloadAsJSON}
                                className="bg-green-500 hover:bg-green-600 text-white font-semibold py-2 px-6 rounded-lg transition-colors"
                            >
                                📥 Download JSON
                            </button>
                            <button
                                onClick={() => auth.signOut()}
                                className="bg-red-500 hover:bg-red-600 text-white font-semibold py-2 px-6 rounded-lg transition-colors"
                            >
                                Sign Out
                            </button>
                        </div>
                    </div>
                </div>

                {/* Tabs */}
                <div className="bg-white/10 backdrop-blur-lg rounded-2xl border border-white/20 overflow-hidden">
                    <div className="flex border-b border-white/20">
                        <button
                            onClick={() => setActiveTab('firestore')}
                            className={`flex-1 py-4 px-6 font-semibold transition-colors ${activeTab === 'firestore'
                                    ? 'bg-white/20 text-white'
                                    : 'text-gray-400 hover:text-white hover:bg-white/5'
                                }`}
                        >
                            📚 Firestore Collections ({collections.length})
                        </button>
                        <button
                            onClick={() => setActiveTab('storage')}
                            className={`flex-1 py-4 px-6 font-semibold transition-colors ${activeTab === 'storage'
                                    ? 'bg-white/20 text-white'
                                    : 'text-gray-400 hover:text-white hover:bg-white/5'
                                }`}
                        >
                            📸 Storage Files ({storageFiles.length})
                        </button>
                    </div>

                    <div className="p-6">
                        {loading ? (
                            <div className="text-center py-12">
                                <div className="inline-block animate-spin rounded-full h-12 w-12 border-4 border-white/20 border-t-white"></div>
                                <p className="text-white mt-4">Loading data...</p>
                            </div>
                        ) : activeTab === 'firestore' ? (
                            <div className="space-y-4">
                                {collections.length === 0 ? (
                                    <p className="text-gray-400 text-center py-8">No collections found</p>
                                ) : (
                                    collections.map((collection) => (
                                        <div key={collection.name} className="bg-white/5 rounded-lg p-4 border border-white/10">
                                            <h3 className="text-xl font-bold text-white mb-3">
                                                {collection.name} ({collection.documents.length} documents)
                                            </h3>
                                            <div className="space-y-2 max-h-96 overflow-y-auto">
                                                {collection.documents.map((doc, idx) => (
                                                    <details key={doc.id} className="bg-black/20 rounded p-3">
                                                        <summary className="cursor-pointer text-white font-semibold hover:text-purple-300">
                                                            Document {idx + 1}: {doc.id}
                                                        </summary>
                                                        <pre className="mt-2 text-sm text-gray-300 overflow-x-auto">
                                                            {JSON.stringify(doc, null, 2)}
                                                        </pre>
                                                    </details>
                                                ))}
                                            </div>
                                        </div>
                                    ))
                                )}
                            </div>
                        ) : (
                            <div className="space-y-4">
                                {storageFiles.length === 0 ? (
                                    <p className="text-gray-400 text-center py-8">No files found in storage</p>
                                ) : (
                                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                                        {storageFiles.map((file) => (
                                            <div key={file.fullPath} className="bg-white/5 rounded-lg p-4 border border-white/10">
                                                <div className="mb-3">
                                                    {file.contentType.startsWith('image/') ? (
                                                        <img
                                                            src={file.downloadURL}
                                                            alt={file.name}
                                                            className="w-full h-48 object-cover rounded"
                                                        />
                                                    ) : (
                                                        <div className="w-full h-48 bg-black/20 rounded flex items-center justify-center">
                                                            <span className="text-6xl">📄</span>
                                                        </div>
                                                    )}
                                                </div>
                                                <h4 className="text-white font-semibold mb-1 truncate">{file.name}</h4>
                                                <p className="text-gray-400 text-sm mb-1">{file.contentType}</p>
                                                <p className="text-gray-400 text-sm mb-3">
                                                    {(file.size / 1024).toFixed(2)} KB
                                                </p>
                                                <a
                                                    href={file.downloadURL}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="block text-center bg-purple-500 hover:bg-purple-600 text-white py-2 px-4 rounded transition-colors"
                                                >
                                                    Download
                                                </a>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default FirebaseDataViewer;
