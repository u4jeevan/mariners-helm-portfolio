// Script to retrieve all existing data from Firebase
// This will fetch all collections and documents from your Firestore database

import firebase from 'firebase/compat/app';
import 'firebase/compat/firestore';
import 'firebase/compat/storage';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';

// ES module equivalents for __dirname
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load environment variables
dotenv.config();

// Firebase configuration from .env
const firebaseConfig = {
    apiKey: process.env.VITE_FIREBASE_API_KEY,
    authDomain: process.env.VITE_FIREBASE_AUTH_DOMAIN,
    projectId: process.env.VITE_FIREBASE_PROJECT_ID,
    storageBucket: process.env.VITE_FIREBASE_STORAGE_BUCKET,
    messagingSenderId: process.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
    appId: process.env.VITE_FIREBASE_APP_ID,
    measurementId: process.env.VITE_FIREBASE_MEASUREMENT_ID
};

// Initialize Firebase
if (!firebase.apps.length) {
    firebase.initializeApp(firebaseConfig);
}

const db = firebase.firestore();
const storage = firebase.storage();

// Output directory for retrieved data
const outputDir = path.join(__dirname, '..', 'firebase-backup');
if (!fs.existsSync(outputDir)) {
    fs.mkdirSync(outputDir, { recursive: true });
}

// Common collection names to check (you can add more if needed)
const commonCollections = [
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

async function getAllCollections() {
    console.log('🔍 Scanning for collections in Firestore...\n');
    const collections = [];

    // Try to get root collections
    try {
        const rootCollections = await db.listCollections();
        rootCollections.forEach(collection => {
            collections.push(collection.id);
        });
    } catch (error) {
        console.log('⚠️  Unable to list collections directly (may need admin SDK)');
        console.log('📋 Will check common collection names instead...\n');
    }

    return collections;
}

async function getCollectionData(collectionName) {
    try {
        const snapshot = await db.collection(collectionName).get();

        if (snapshot.empty) {
            return null;
        }

        const data = [];
        snapshot.forEach(doc => {
            data.push({
                id: doc.id,
                ...doc.data()
            });
        });

        return data;
    } catch (error) {
        console.error(`❌ Error fetching ${collectionName}:`, error.message);
        return null;
    }
}

async function listStorageFiles(folderPath = '') {
    try {
        const storageRef = storage.ref(folderPath);
        const result = await storageRef.listAll();

        const files = [];

        // Get all files in current folder
        for (const fileRef of result.items) {
            const url = await fileRef.getDownloadURL();
            const metadata = await fileRef.getMetadata();

            files.push({
                name: fileRef.name,
                fullPath: fileRef.fullPath,
                downloadURL: url,
                size: metadata.size,
                contentType: metadata.contentType,
                timeCreated: metadata.timeCreated,
                updated: metadata.updated
            });
        }

        // Recursively get files from subfolders
        for (const folderRef of result.prefixes) {
            const subFiles = await listStorageFiles(folderRef.fullPath);
            files.push(...subFiles);
        }

        return files;
    } catch (error) {
        console.error('❌ Error listing storage files:', error.message);
        return [];
    }
}

async function retrieveAllData() {
    console.log('🚀 Starting Firebase data retrieval...\n');
    console.log('📦 Project ID:', firebaseConfig.projectId);
    console.log('🗄️  Storage Bucket:', firebaseConfig.storageBucket);
    console.log('─'.repeat(60) + '\n');

    const allData = {
        metadata: {
            retrievedAt: new Date().toISOString(),
            projectId: firebaseConfig.projectId,
            storageBucket: firebaseConfig.storageBucket
        },
        collections: {},
        storage: {
            files: []
        }
    };

    // Get collections
    let collectionsToCheck = await getAllCollections();

    // If we couldn't list collections, use common names
    if (collectionsToCheck.length === 0) {
        collectionsToCheck = commonCollections;
    }

    console.log('📚 Checking collections...\n');

    for (const collectionName of collectionsToCheck) {
        process.stdout.write(`   Checking '${collectionName}'... `);
        const data = await getCollectionData(collectionName);

        if (data && data.length > 0) {
            allData.collections[collectionName] = data;
            console.log(`✅ Found ${data.length} document(s)`);
        } else {
            console.log('⚪ Empty or not found');
        }
    }

    console.log('\n' + '─'.repeat(60) + '\n');

    // Get storage files
    console.log('📸 Retrieving storage files...\n');
    const storageFiles = await listStorageFiles();
    allData.storage.files = storageFiles;

    if (storageFiles.length > 0) {
        console.log(`✅ Found ${storageFiles.length} file(s) in storage\n`);

        // Group files by type
        const filesByType = {};
        storageFiles.forEach(file => {
            const type = file.contentType || 'unknown';
            if (!filesByType[type]) {
                filesByType[type] = [];
            }
            filesByType[type].push(file);
        });

        console.log('📊 Files by type:');
        Object.entries(filesByType).forEach(([type, files]) => {
            console.log(`   ${type}: ${files.length} file(s)`);
        });
    } else {
        console.log('⚪ No files found in storage');
    }

    console.log('\n' + '─'.repeat(60) + '\n');

    // Save to JSON file
    const outputFile = path.join(outputDir, 'firebase-data-backup.json');
    fs.writeFileSync(outputFile, JSON.stringify(allData, null, 2));
    console.log('💾 Data saved to:', outputFile);

    // Create a summary file
    const summary = {
        retrievedAt: allData.metadata.retrievedAt,
        projectId: allData.metadata.projectId,
        totalCollections: Object.keys(allData.collections).length,
        totalDocuments: Object.values(allData.collections).reduce((sum, docs) => sum + docs.length, 0),
        totalStorageFiles: storageFiles.length,
        collections: Object.entries(allData.collections).map(([name, docs]) => ({
            name,
            documentCount: docs.length
        })),
        storageFiles: storageFiles.map(f => ({
            name: f.name,
            path: f.fullPath,
            url: f.downloadURL,
            type: f.contentType,
            size: `${(f.size / 1024).toFixed(2)} KB`
        }))
    };

    const summaryFile = path.join(outputDir, 'SUMMARY.json');
    fs.writeFileSync(summaryFile, JSON.stringify(summary, null, 2));
    console.log('📋 Summary saved to:', summaryFile);

    // Create a readable markdown summary
    let markdown = '# Firebase Data Retrieval Summary\n\n';
    markdown += `**Retrieved:** ${new Date(allData.metadata.retrievedAt).toLocaleString()}\n\n`;
    markdown += `**Project ID:** ${allData.metadata.projectId}\n\n`;
    markdown += '---\n\n';

    markdown += '## 📚 Firestore Collections\n\n';
    if (Object.keys(allData.collections).length > 0) {
        Object.entries(allData.collections).forEach(([name, docs]) => {
            markdown += `### ${name} (${docs.length} documents)\n\n`;
            docs.forEach((doc, idx) => {
                markdown += `#### Document ${idx + 1}: \`${doc.id}\`\n\n`;
                markdown += '```json\n';
                markdown += JSON.stringify(doc, null, 2);
                markdown += '\n```\n\n';
            });
        });
    } else {
        markdown += '*No collections found*\n\n';
    }

    markdown += '---\n\n';
    markdown += '## 📸 Storage Files\n\n';

    if (storageFiles.length > 0) {
        markdown += '| File Name | Path | Type | Size | Download URL |\n';
        markdown += '|-----------|------|------|------|-------------|\n';
        storageFiles.forEach(file => {
            const sizeKB = (file.size / 1024).toFixed(2);
            markdown += `| ${file.name} | ${file.fullPath} | ${file.contentType} | ${sizeKB} KB | [Download](${file.downloadURL}) |\n`;
        });
    } else {
        markdown += '*No files found in storage*\n';
    }

    const markdownFile = path.join(outputDir, 'SUMMARY.md');
    fs.writeFileSync(markdownFile, markdown);
    console.log('📄 Markdown summary saved to:', markdownFile);

    console.log('\n' + '='.repeat(60));
    console.log('✨ Data retrieval complete!');
    console.log('='.repeat(60) + '\n');

    console.log('📊 Summary:');
    console.log(`   Collections found: ${Object.keys(allData.collections).length}`);
    console.log(`   Total documents: ${Object.values(allData.collections).reduce((sum, docs) => sum + docs.length, 0)}`);
    console.log(`   Storage files: ${storageFiles.length}`);
    console.log('\n📁 All data has been saved to:', outputDir);

    process.exit(0);
}

// Run the retrieval
retrieveAllData().catch(error => {
    console.error('❌ Fatal error:', error);
    process.exit(1);
});
