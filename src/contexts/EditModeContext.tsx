import React, { createContext, useState, useContext, ReactNode, useEffect } from 'react';
import { useAuth } from './AuthContext';

interface EditModeContextType {
  isEditMode: boolean;
  toggleEditMode: () => void;
}

const EditModeContext = createContext<EditModeContextType | undefined>(undefined);

export const EditModeProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [isEditMode, setIsEditMode] = useState(false);
  const { user } = useAuth();

  // Deactivate edit mode if user logs out
  useEffect(() => {
    if (!user) {
      setIsEditMode(false);
    }
  }, [user]);

  const toggleEditMode = () => {
    // Only allow toggling if a user is logged in
    if (user) {
      setIsEditMode(prev => !prev);
    }
  };

  const value = { isEditMode, toggleEditMode };

  return (
    <EditModeContext.Provider value={value}>
      {children}
    </EditModeContext.Provider>
  );
};

export const useEditMode = () => {
  const context = useContext(EditModeContext);
  if (context === undefined) {
    throw new Error('useEditMode must be used within an EditModeProvider');
  }
  return context;
};
