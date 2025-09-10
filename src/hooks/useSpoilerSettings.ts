'use client';

import { useState, useEffect } from 'react';
import { SpoilerSettings } from '../components/SpoilerCensor';

const DEFAULT_SETTINGS: SpoilerSettings = {
  enabled: false,
  hideImages: false,
  hideText: true,
  blurLevel: 5,
  spoilerKeywords: [],
  manualSelections: []
};

const STORAGE_KEY = 'lnview-spoiler-settings';

export function useSpoilerSettings() {
  const [settings, setSettings] = useState<SpoilerSettings>(DEFAULT_SETTINGS);
  const [isLoaded, setIsLoaded] = useState(false);

  // Load settings from localStorage on mount
  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const parsedSettings = JSON.parse(stored);
        // Merge with default settings to ensure all properties exist
        setSettings({
          ...DEFAULT_SETTINGS,
          ...parsedSettings,
          // Ensure arrays exist
          spoilerKeywords: parsedSettings.spoilerKeywords || [],
          manualSelections: parsedSettings.manualSelections || []
        });
      }
    } catch (error) {
      console.warn('Failed to load spoiler settings from localStorage:', error);
      setSettings(DEFAULT_SETTINGS);
    } finally {
      setIsLoaded(true);
    }
  }, []);

  // Save settings to localStorage whenever they change
  useEffect(() => {
    if (!isLoaded) return; // Don't save until initial load is complete
    
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
    } catch (error) {
      console.warn('Failed to save spoiler settings to localStorage:', error);
    }
  }, [settings, isLoaded]);

  const updateSettings = (newSettings: SpoilerSettings) => {
    setSettings(newSettings);
  };

  const resetSettings = () => {
    setSettings(DEFAULT_SETTINGS);
  };

  const toggleEnabled = () => {
    setSettings(prev => ({ ...prev, enabled: !prev.enabled }));
  };

  const addKeyword = (keyword: string) => {
    const normalizedKeyword = keyword.trim().toLowerCase();
    if (normalizedKeyword && !settings.spoilerKeywords.includes(normalizedKeyword)) {
      setSettings(prev => ({
        ...prev,
        spoilerKeywords: [...prev.spoilerKeywords, normalizedKeyword]
      }));
    }
  };

  const removeKeyword = (keyword: string) => {
    setSettings(prev => ({
      ...prev,
      spoilerKeywords: prev.spoilerKeywords.filter(k => k !== keyword)
    }));
  };

  const clearAllSelections = () => {
    setSettings(prev => ({
      ...prev,
      manualSelections: []
    }));
  };

  const removeSelection = (selectionId: string) => {
    setSettings(prev => ({
      ...prev,
      manualSelections: prev.manualSelections.filter(s => s.id !== selectionId)
    }));
  };

  const getSelectionsForPage = (pageNumber: number) => {
    return settings.manualSelections.filter(s => s.pageNumber === pageNumber);
  };

  const getTotalSelectionsCount = () => {
    return settings.manualSelections.length;
  };

  const exportSettings = () => {
    return JSON.stringify(settings, null, 2);
  };

  const importSettings = (settingsJson: string) => {
    try {
      const importedSettings = JSON.parse(settingsJson);
      setSettings({
        ...DEFAULT_SETTINGS,
        ...importedSettings,
        spoilerKeywords: importedSettings.spoilerKeywords || [],
        manualSelections: importedSettings.manualSelections || []
      });
      return true;
    } catch (error) {
      console.error('Failed to import settings:', error);
      return false;
    }
  };

  return {
    settings,
    isLoaded,
    updateSettings,
    resetSettings,
    toggleEnabled,
    addKeyword,
    removeKeyword,
    clearAllSelections,
    removeSelection,
    getSelectionsForPage,
    getTotalSelectionsCount,
    exportSettings,
    importSettings
  };
}
