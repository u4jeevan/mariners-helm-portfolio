import { storage } from './firebase';

export interface UploadedFile {
    name: string;
    url: string;
    fullPath: string;
    type: string;
}

/**
 * Uploads a file to Firebase Storage.
 * @param file The file object to upload.
 * @param path The path in storage (e.g., 'users/{uid}/documents/{category}').
 * @returns The download URL and metadata.
 */
export const uploadFile = async (file: File, path: string): Promise<UploadedFile> => {
    try {
        const storageRef = storage.ref();
        const fileRef = storageRef.child(`${path}/${Date.now()}_${file.name}`);

        const snapshot = await fileRef.put(file);
        const downloadURL = await snapshot.ref.getDownloadURL();

        return {
            name: file.name,
            url: downloadURL,
            fullPath: fileRef.fullPath,
            type: file.type
        };
    } catch (error) {
        console.error("Error uploading file:", error);
        throw error;
    }
};

/**
 * Deletes a file from Firebase Storage.
 * @param fullPath The full path of the file in storage.
 */
export const deleteFile = async (fullPath: string): Promise<void> => {
    try {
        const storageRef = storage.ref();
        const fileRef = storageRef.child(fullPath);
        await fileRef.delete();
    } catch (error) {
        console.error("Error deleting file:", error);
        throw error;
    }
};
