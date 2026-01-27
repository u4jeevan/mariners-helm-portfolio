import { firestore } from './firebase';
import firebase from 'firebase/compat/app';

export interface Suggestions {
    bankNames: string[];
    vehicleNames: string[];
    issuingAuthorities: string[];
    policyProviders: string[];
    policyNames: string[];
    schoolNames: string[];
}

const suggestionsRef = firestore.collection('suggestions').doc('commonNames');

export const getSuggestions = async (): Promise<Suggestions> => {
    try {
        const doc = await suggestionsRef.get();
        const defaultSuggestions: Suggestions = {
            bankNames: [],
            vehicleNames: [],
            issuingAuthorities: [],
            policyProviders: [],
            policyNames: [],
            schoolNames: [],
        };
        if (doc.exists) {
            // Merge fetched data with defaults to ensure all keys exist
            return { ...defaultSuggestions, ...doc.data() };
        }
        return defaultSuggestions;
    } catch (error) {
        console.error("Error fetching suggestions:", error);
        // Return default on error to prevent app crash
        return {
            bankNames: [],
            vehicleNames: [],
            issuingAuthorities: [],
            policyProviders: [],
            policyNames: [],
            schoolNames: [],
        };
    }
};

export const updateSuggestions = async (newSuggestions: Partial<Suggestions>): Promise<void> => {
    try {
        const updateData: { [key: string]: any } = {};

        // Use arrayUnion to add new, unique values
        if (newSuggestions.bankNames && newSuggestions.bankNames.length > 0) {
            updateData.bankNames = firebase.firestore.FieldValue.arrayUnion(...newSuggestions.bankNames);
        }
        if (newSuggestions.vehicleNames && newSuggestions.vehicleNames.length > 0) {
            updateData.vehicleNames = firebase.firestore.FieldValue.arrayUnion(...newSuggestions.vehicleNames);
        }
        if (newSuggestions.issuingAuthorities && newSuggestions.issuingAuthorities.length > 0) {
            updateData.issuingAuthorities = firebase.firestore.FieldValue.arrayUnion(...newSuggestions.issuingAuthorities);
        }
        if (newSuggestions.policyProviders && newSuggestions.policyProviders.length > 0) {
            updateData.policyProviders = firebase.firestore.FieldValue.arrayUnion(...newSuggestions.policyProviders);
        }
        if (newSuggestions.policyNames && newSuggestions.policyNames.length > 0) {
            updateData.policyNames = firebase.firestore.FieldValue.arrayUnion(...newSuggestions.policyNames);
        }
        if (newSuggestions.schoolNames && newSuggestions.schoolNames.length > 0) {
            updateData.schoolNames = firebase.firestore.FieldValue.arrayUnion(...newSuggestions.schoolNames);
        }

        if (Object.keys(updateData).length > 0) {
             // Use set with merge: true to create the document if it doesn't exist
             // and update it if it does. This is more robust than just update().
            await suggestionsRef.set(updateData, { merge: true });
        }
    } catch (error) {
        console.error("Error updating suggestions:", error);
        // We don't throw here as this is a non-critical background task
    }
};