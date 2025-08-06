import React, { createContext, useContext, useState, useEffect } from 'react';

interface FontSizeContextType {
  fontSize: 'small' | 'medium' | 'large' | 'xlarge';
  increaseFontSize: () => void;
  decreaseFontSize: () => void;
  resetFontSize: () => void;
  getFontSizeClass: () => string;
}

const FontSizeContext = createContext<FontSizeContextType | undefined>(undefined);

export const FontSizeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [fontSize, setFontSize] = useState<'small' | 'medium' | 'large' | 'xlarge'>('medium');

  useEffect(() => {
    // Load saved font size from localStorage
    const savedFontSize = localStorage.getItem('fontSizePreference');
    if (savedFontSize && ['small', 'medium', 'large', 'xlarge'].includes(savedFontSize)) {
      setFontSize(savedFontSize as 'small' | 'medium' | 'large' | 'xlarge');
    }
  }, []);

  useEffect(() => {
    // Save font size to localStorage and apply to document
    localStorage.setItem('fontSizePreference', fontSize);
    document.documentElement.setAttribute('data-font-size', fontSize);
  }, [fontSize]);

  const increaseFontSize = () => {
    setFontSize(current => {
      switch (current) {
        case 'small': return 'medium';
        case 'medium': return 'large';
        case 'large': return 'xlarge';
        case 'xlarge': return 'xlarge';
        default: return 'medium';
      }
    });
  };

  const decreaseFontSize = () => {
    setFontSize(current => {
      switch (current) {
        case 'small': return 'small';
        case 'medium': return 'small';
        case 'large': return 'medium';
        case 'xlarge': return 'large';
        default: return 'medium';
      }
    });
  };

  const resetFontSize = () => {
    setFontSize('medium');
  };

  const getFontSizeClass = () => {
    switch (fontSize) {
      case 'small': return 'font-size-small';
      case 'medium': return 'font-size-medium';
      case 'large': return 'font-size-large';
      case 'xlarge': return 'font-size-xlarge';
      default: return 'font-size-medium';
    }
  };

  return (
    <FontSizeContext.Provider 
      value={{ 
        fontSize, 
        increaseFontSize, 
        decreaseFontSize, 
        resetFontSize, 
        getFontSizeClass 
      }}
    >
      {children}
    </FontSizeContext.Provider>
  );
};

export const useFontSize = () => {
  const context = useContext(FontSizeContext);
  if (context === undefined) {
    throw new Error('useFontSize must be used within a FontSizeProvider');
  }
  return context;
};