import React, { useState } from 'react';
import { firestore } from '../services/firebase';

/**
 * Simple tool to discover what collection names actually exist in your Firebase
 * Enter collection names manually to test if they exist and have data
 */
const FirebaseCollectionFinder: React.FC = () => {
    const [collectionName, setCollectionName] = useState('');
    const [results, setResults] = useState<Array<{
        collection: string;
        status: 'success' | 'error' | 'empty';
        message: string;
        data?: any[];
    }>>([]);
    const [loading, setLoading] = useState(false);

    const testCollection = async (name: string) => {
        if (!name.trim()) return;

        setLoading(true);
        try {
            const snapshot = await firestore.collection(name).limit(5).get();

            if (snapshot.empty) {
                setResults(prev => [...prev, {
                    collection: name,
                    status: 'empty',
                    message: 'Collection exists but is empty, or you don\'t have permission to read it'
                }]);
            } else {
                const docs = snapshot.docs.map(doc => ({
                    id: doc.id,
                    ...doc.data()
                }));

                setResults(prev => [...prev, {
                    collection: name,
                    status: 'success',
                    message: `Found ${snapshot.size} documents (showing first 5)`,
                    data: docs
                }]);
            }
        } catch (error: any) {
            setResults(prev => [...prev, {
                collection: name,
                status: 'error',
                message: error.message || 'Error accessing collection'
            }]);
        }
        setLoading(false);
        setCollectionName('');
    };

    const quickTestAll = async () => {
        const commonNames = [
            'users', 'projects', 'portfolio', 'skills', 'experience',
            'education', 'certifications', 'achievements', 'contact',
            'messages', 'blog', 'posts', 'tasks', 'goals', 'notes',
            'documents', 'photos', 'images', 'files', 'settings', 'profile'
        ];

        setResults([]);
        setLoading(true);

        for (const name of commonNames) {
            try {
                const snapshot = await firestore.collection(name).limit(1).get();

                if (!snapshot.empty) {
                    const fullSnapshot = await firestore.collection(name).limit(5).get();
                    const docs = fullSnapshot.docs.map(doc => ({
                        id: doc.id,
                        ...doc.data()
                    }));

                    setResults(prev => [...prev, {
                        collection: name,
                        status: 'success',
                        message: `Found ${fullSnapshot.size}+ documents`,
                        data: docs
                    }]);
                }
            } catch (error) {
                // Silently skip errors for bulk test
            }
        }

        setLoading(false);
    };

    return (
        <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 p-4">
            <div className="max-w-4xl mx-auto">
                <div className="bg-white/10 backdrop-blur-lg rounded-2xl p-6 mb-6 border border-white/20">
                    <h1 className="text-3xl font-bold text-white mb-4">🔍 Firebase Collection Finder</h1>
                    <p className="text-gray-300 mb-4">
                        Use this tool to discover what collections exist in your Firebase project.
                    </p>

                    <div className="bg-yellow-500/20 border border-yellow-500/50 rounded-lg p-4 mb-6">
                        <p className="text-yellow-200 text-sm">
                            ⚠️ <strong>If you see permission errors:</strong> You need to update your Firebase security rules.
                            Check the guide for instructions!
                        </p>
                    </div>

                    <div className="flex gap-3 mb-4">
                        <input
                            type="text"
                            value={collectionName}
                            onChange={(e) => setCollectionName(e.target.value)}
                            onKeyPress={(e) => e.key === 'Enter' && testCollection(collectionName)}
                            placeholder="Enter collection name (e.g., 'users', 'projects')"
                            className="flex-1 px-4 py-3 rounded-lg bg-white/10 border border-white/20 text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-500"
                        />
                        <button
                            onClick={() => testCollection(collectionName)}
                            disabled={loading || !collectionName.trim()}
                            className="px-6 py-3 bg-purple-500 hover:bg-purple-600 disabled:bg-gray-600 text-white font-semibold rounded-lg transition-colors"
                        >
                            Test
                        </button>
                    </div>

                    <button
                        onClick={quickTestAll}
                        disabled={loading}
                        className="w-full px-6 py-3 bg-blue-500 hover:bg-blue-600 disabled:bg-gray-600 text-white font-semibold rounded-lg transition-colors"
                    >
                        {loading ? 'Testing...' : '🚀 Quick Test All Common Collections'}
                    </button>
                </div>

                {/* Results */}
                <div className="space-y-4">
                    {results.map((result, idx) => (
                        <div
                            key={idx}
                            className={`bg-white/10 backdrop-blur-lg rounded-lg p-4 border ${result.status === 'success'
                                    ? 'border-green-500/50'
                                    : result.status === 'error'
                                        ? 'border-red-500/50'
                                        : 'border-gray-500/50'
                                }`}
                        >
                            <div className="flex items-center justify-between mb-2">
                                <h3 className="text-xl font-bold text-white">
                                    {result.status === 'success' ? '✅' : result.status === 'error' ? '❌' : '⚪'}{' '}
                                    {result.collection}
                                </h3>
                                <span
                                    className={`px-3 py-1 rounded-full text-sm font-semibold ${result.status === 'success'
                                            ? 'bg-green-500/20 text-green-300'
                                            : result.status === 'error'
                                                ? 'bg-red-500/20 text-red-300'
                                                : 'bg-gray-500/20 text-gray-300'
                                        }`}
                                >
                                    {result.status}
                                </span>
                            </div>
                            <p className="text-gray-300 mb-3">{result.message}</p>

                            {result.data && result.data.length > 0 && (
                                <div className="space-y-2">
                                    {result.data.map((doc, docIdx) => (
                                        <details key={docIdx} className="bg-black/20 rounded p-3">
                                            <summary className="cursor-pointer text-white font-semibold hover:text-purple-300">
                                                Document: {doc.id}
                                            </summary>
                                            <pre className="mt-2 text-sm text-gray-300 overflow-x-auto">
                                                {JSON.stringify(doc, null, 2)}
                                            </pre>
                                        </details>
                                    ))}
                                </div>
                            )}
                        </div>
                    ))}
                </div>

                {results.length === 0 && !loading && (
                    <div className="bg-white/5 backdrop-blur-lg rounded-lg p-8 border border-white/10 text-center">
                        <p className="text-gray-400">
                            No results yet. Enter a collection name or run the quick test.
                        </p>
                    </div>
                )}
            </div>
        </div>
    );
};

export default FirebaseCollectionFinder;
