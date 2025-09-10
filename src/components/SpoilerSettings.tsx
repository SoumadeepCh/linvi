'use client';

import { useState } from 'react';
import { SpoilerSettings as SpoilerSettingsType } from './SpoilerCensor';

interface SpoilerSettingsProps {
  settings: SpoilerSettingsType;
  onSettingsChange: (settings: SpoilerSettingsType) => void;
  isOpen: boolean;
  onClose: () => void;
  currentPage: number;
}

export default function SpoilerSettings({ 
  settings, 
  onSettingsChange, 
  isOpen, 
  onClose,
  currentPage 
}: SpoilerSettingsProps) {
  const [newKeyword, setNewKeyword] = useState('');

  const handleToggleEnabled = () => {
    onSettingsChange({ ...settings, enabled: !settings.enabled });
  };

  const handleToggleImages = () => {
    onSettingsChange({ ...settings, hideImages: !settings.hideImages });
  };

  const handleToggleText = () => {
    onSettingsChange({ ...settings, hideText: !settings.hideText });
  };

  const handleBlurLevelChange = (level: number) => {
    onSettingsChange({ ...settings, blurLevel: level });
  };

  const handleAddKeyword = () => {
    if (newKeyword.trim() && !settings.spoilerKeywords.includes(newKeyword.trim().toLowerCase())) {
      onSettingsChange({
        ...settings,
        spoilerKeywords: [...settings.spoilerKeywords, newKeyword.trim().toLowerCase()]
      });
      setNewKeyword('');
    }
  };

  const handleRemoveKeyword = (keyword: string) => {
    onSettingsChange({
      ...settings,
      spoilerKeywords: settings.spoilerKeywords.filter(k => k !== keyword)
    });
  };

  const handleRemoveSelection = (selectionId: string) => {
    onSettingsChange({
      ...settings,
      manualSelections: settings.manualSelections.filter(s => s.id !== selectionId)
    });
  };

  const handleClearAllSelections = () => {
    onSettingsChange({
      ...settings,
      manualSelections: []
    });
  };

  if (!isOpen) return null;

  const currentPageSelections = settings.manualSelections.filter(s => s.pageNumber === currentPage);

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-slate-800 rounded-2xl border border-white/10 shadow-2xl max-w-md w-full max-h-[80vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-white/10">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-gradient-to-r from-purple-500 to-pink-500 rounded-lg flex items-center justify-center">
              🙈
            </div>
            <div>
              <h2 className="text-xl font-bold text-white">Spoiler Protection</h2>
              <p className="text-white/60 text-sm">Configure content censoring</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-white/10 transition-colors text-white/60 hover:text-white"
          >
            ✕
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-6">
          {/* Master Toggle */}
          <div className="flex items-center justify-between p-4 bg-white/5 rounded-xl border border-white/10">
            <div>
              <h3 className="text-white font-semibold">Enable Protection</h3>
              <p className="text-white/60 text-sm">Turn spoiler censoring on/off</p>
            </div>
            <button
              onClick={handleToggleEnabled}
              className={`relative w-12 h-6 rounded-full transition-colors ${
                settings.enabled ? 'bg-purple-500' : 'bg-white/20'
              }`}
            >
              <div
                className={`absolute w-5 h-5 bg-white rounded-full transition-transform top-0.5 ${
                  settings.enabled ? 'translate-x-6' : 'translate-x-0.5'
                }`}
              />
            </button>
          </div>

          {settings.enabled && (
            <>
              {/* Content Type Toggles */}
              <div className="space-y-4">
                <h3 className="text-white font-semibold">Content Types</h3>
                
                <div className="flex items-center justify-between p-3 bg-white/5 rounded-lg">
                  <div>
                    <span className="text-white">Hide Text</span>
                    <p className="text-white/60 text-xs">Censor text containing spoiler keywords</p>
                  </div>
                  <button
                    onClick={handleToggleText}
                    className={`relative w-10 h-5 rounded-full transition-colors ${
                      settings.hideText ? 'bg-purple-500' : 'bg-white/20'
                    }`}
                  >
                    <div
                      className={`absolute w-4 h-4 bg-white rounded-full transition-transform top-0.5 ${
                        settings.hideText ? 'translate-x-5' : 'translate-x-0.5'
                      }`}
                    />
                  </button>
                </div>

                <div className="flex items-center justify-between p-3 bg-white/5 rounded-lg">
                  <div>
                    <span className="text-white">Hide Images</span>
                    <p className="text-white/60 text-xs">Blur all images to prevent visual spoilers</p>
                  </div>
                  <button
                    onClick={handleToggleImages}
                    className={`relative w-10 h-5 rounded-full transition-colors ${
                      settings.hideImages ? 'bg-purple-500' : 'bg-white/20'
                    }`}
                  >
                    <div
                      className={`absolute w-4 h-4 bg-white rounded-full transition-transform top-0.5 ${
                        settings.hideImages ? 'translate-x-5' : 'translate-x-0.5'
                      }`}
                    />
                  </button>
                </div>
              </div>

              {/* Blur Level */}
              <div className="space-y-3">
                <h3 className="text-white font-semibold">Blur Intensity</h3>
                <div className="px-3">
                  <div className="flex items-center justify-between text-white/60 text-xs mb-2">
                    <span>Light</span>
                    <span>Heavy</span>
                  </div>
                  <input
                    type="range"
                    min="1"
                    max="10"
                    value={settings.blurLevel}
                    onChange={(e) => handleBlurLevelChange(parseInt(e.target.value))}
                    className="w-full h-2 bg-white/20 rounded-lg appearance-none cursor-pointer"
                    style={{
                      background: `linear-gradient(to right, #8b5cf6 0%, #8b5cf6 ${settings.blurLevel * 10}%, rgba(255,255,255,0.2) ${settings.blurLevel * 10}%, rgba(255,255,255,0.2) 100%)`
                    }}
                  />
                  <div className="text-center text-white/60 text-sm mt-1">
                    Level {settings.blurLevel}
                  </div>
                </div>
              </div>

              {/* Custom Keywords */}
              <div className="space-y-3">
                <h3 className="text-white font-semibold">Custom Keywords</h3>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newKeyword}
                    onChange={(e) => setNewKeyword(e.target.value)}
                    placeholder="Add spoiler keyword..."
                    className="flex-1 px-3 py-2 bg-white/10 border border-white/20 rounded-lg text-white placeholder-white/50 text-sm focus:outline-none focus:border-purple-500"
                    onKeyPress={(e) => e.key === 'Enter' && handleAddKeyword()}
                  />
                  <button
                    onClick={handleAddKeyword}
                    className="px-4 py-2 bg-purple-600 hover:bg-purple-700 rounded-lg text-white text-sm font-medium transition-colors"
                  >
                    Add
                  </button>
                </div>
                
                {settings.spoilerKeywords.length > 0 && (
                  <div className="flex flex-wrap gap-2 max-h-20 overflow-y-auto">
                    {settings.spoilerKeywords.map((keyword) => (
                      <div
                        key={keyword}
                        className="flex items-center gap-1 px-2 py-1 bg-purple-600/20 border border-purple-500/30 rounded-md text-white text-xs"
                      >
                        <span>{keyword}</span>
                        <button
                          onClick={() => handleRemoveKeyword(keyword)}
                          className="text-purple-300 hover:text-white ml-1"
                        >
                          ×
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Manual Selections */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-white font-semibold">Manual Selections</h3>
                  {settings.manualSelections.length > 0 && (
                    <button
                      onClick={handleClearAllSelections}
                      className="text-xs text-red-400 hover:text-red-300 transition-colors"
                    >
                      Clear All
                    </button>
                  )}
                </div>
                
                <div className="text-white/60 text-sm">
                  Current page: {currentPageSelections.length} selections
                </div>
                
                {currentPageSelections.length > 0 && (
                  <div className="space-y-2 max-h-24 overflow-y-auto">
                    {currentPageSelections.map((selection, index) => (
                      <div
                        key={selection.id}
                        className="flex items-center justify-between p-2 bg-white/5 rounded-lg text-sm"
                      >
                        <div className="text-white">
                          Selection #{index + 1}
                          <div className="text-white/60 text-xs">
                            {Math.round(selection.bounds.width)} × {Math.round(selection.bounds.height)}px
                          </div>
                        </div>
                        <button
                          onClick={() => handleRemoveSelection(selection.id)}
                          className="text-red-400 hover:text-red-300 transition-colors"
                        >
                          Remove
                        </button>
                      </div>
                    ))}
                  </div>
                )}
                
                <div className="text-white/60 text-xs">
                  Total selections across all pages: {settings.manualSelections.length}
                </div>
              </div>
            </>
          )}
        </div>

        {/* Footer */}
        <div className="p-6 border-t border-white/10 bg-white/5">
          <div className="text-white/60 text-xs text-center">
            💡 Click on censored content to temporarily reveal it
          </div>
        </div>
      </div>
    </div>
  );
}
