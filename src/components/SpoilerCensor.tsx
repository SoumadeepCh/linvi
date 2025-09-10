'use client';

import { useState, useEffect, useRef, useCallback, useMemo } from 'react';

export interface SpoilerSettings {
  enabled: boolean;
  hideImages: boolean;
  hideText: boolean;
  blurLevel: number; // 0-10
  spoilerKeywords: string[];
  manualSelections: SpoilerSelection[];
}

export interface SpoilerSelection {
  id: string;
  pageNumber: number;
  type: 'text' | 'image';
  bounds: {
    x: number;
    y: number;
    width: number;
    height: number;
  };
  content?: string;
}

interface SpoilerCensorProps {
  children: React.ReactNode;
  pageNumber: number;
  settings: SpoilerSettings;
  onSettingsChange: (settings: SpoilerSettings) => void;
  isSelectionMode: boolean;
}

export default function SpoilerCensor({ 
  children, 
  pageNumber, 
  settings, 
  onSettingsChange,
  isSelectionMode 
}: SpoilerCensorProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [isSelecting, setIsSelecting] = useState(false);
  const [selectionStart, setSelectionStart] = useState<{ x: number; y: number } | null>(null);
  const [currentSelection, setCurrentSelection] = useState<{ x: number; y: number; width: number; height: number } | null>(null);

  // Default spoiler keywords that commonly appear in titles/content
  const defaultSpoilerKeywords = useMemo(() => [
    'chapter', 'ending', 'death', 'dies', 'killed', 'final', 'conclusion',
    'spoiler', 'revealed', 'truth', 'secret', 'betrayal', 'twist',
    'volume', 'epilogue', 'finale', 'last', 'end'
  ], []);

  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    if (!isSelectionMode) return;
    
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return;

    setIsSelecting(true);
    setSelectionStart({
      x: e.clientX - rect.left,
      y: e.clientY - rect.top
    });
    setCurrentSelection(null);
  }, [isSelectionMode]);

  const handleMouseMove = useCallback((e: React.MouseEvent) => {
    if (!isSelecting || !selectionStart) return;

    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return;

    const currentX = e.clientX - rect.left;
    const currentY = e.clientY - rect.top;

    setCurrentSelection({
      x: Math.min(selectionStart.x, currentX),
      y: Math.min(selectionStart.y, currentY),
      width: Math.abs(currentX - selectionStart.x),
      height: Math.abs(currentY - selectionStart.y)
    });
  }, [isSelecting, selectionStart]);

  const handleMouseUp = useCallback(() => {
    if (!isSelecting || !currentSelection || !selectionStart) return;

    // Only create selection if it's large enough
    if (currentSelection.width > 10 && currentSelection.height > 10) {
      const newSelection: SpoilerSelection = {
        id: Date.now().toString(),
        pageNumber,
        type: 'text', // Could be enhanced to detect if it's over an image
        bounds: currentSelection,
        content: 'Manual selection'
      };

      onSettingsChange({
        ...settings,
        manualSelections: [...settings.manualSelections, newSelection]
      });
    }

    setIsSelecting(false);
    setSelectionStart(null);
    setCurrentSelection(null);
  }, [isSelecting, currentSelection, selectionStart, pageNumber, settings, onSettingsChange]);

  // Apply text censoring using CSS and DOM manipulation
  useEffect(() => {
    if (!settings.enabled || !containerRef.current) return;

    const container = containerRef.current;
    const textElements = container.querySelectorAll('.textLayer span');
    
    textElements.forEach((element) => {
      const textContent = element.textContent?.toLowerCase() || '';
      const hasKeyword = [...defaultSpoilerKeywords, ...settings.spoilerKeywords]
        .some(keyword => textContent.includes(keyword.toLowerCase()));

      if (settings.hideText && hasKeyword) {
        (element as HTMLElement).style.filter = `blur(${settings.blurLevel}px)`;
        (element as HTMLElement).style.backgroundColor = 'rgba(0, 0, 0, 0.8)';
        (element as HTMLElement).style.color = 'transparent';
        (element as HTMLElement).setAttribute('data-spoiler', 'true');
        (element as HTMLElement).setAttribute('title', 'Spoiler content hidden - click to reveal');
      } else {
        (element as HTMLElement).style.filter = '';
        (element as HTMLElement).style.backgroundColor = '';
        (element as HTMLElement).style.color = '';
        (element as HTMLElement).removeAttribute('data-spoiler');
        (element as HTMLElement).removeAttribute('title');
      }
    });

    // Handle images
    const images = container.querySelectorAll('img, canvas');
    images.forEach((element) => {
      if (settings.hideImages) {
        (element as HTMLElement).style.filter = `blur(${settings.blurLevel}px)`;
        (element as HTMLElement).style.opacity = '0.3';
        (element as HTMLElement).setAttribute('data-spoiler-image', 'true');
      } else {
        (element as HTMLElement).style.filter = '';
        (element as HTMLElement).style.opacity = '';
        (element as HTMLElement).removeAttribute('data-spoiler-image');
      }
    });
  }, [settings, children, defaultSpoilerKeywords]);

  // Apply manual selections
  useEffect(() => {
    if (!settings.enabled || !containerRef.current) return;

    const container = containerRef.current;
    
    // Remove existing manual spoiler overlays
    container.querySelectorAll('.manual-spoiler-overlay').forEach(el => el.remove());

    // Apply manual selections for current page
    const pageSelections = settings.manualSelections.filter(sel => sel.pageNumber === pageNumber);
    
    pageSelections.forEach((selection) => {
      const overlay = document.createElement('div');
      overlay.className = 'manual-spoiler-overlay';
      overlay.style.cssText = `
        position: absolute;
        left: ${selection.bounds.x}px;
        top: ${selection.bounds.y}px;
        width: ${selection.bounds.width}px;
        height: ${selection.bounds.height}px;
        background: rgba(0, 0, 0, 0.9);
        backdrop-filter: blur(${settings.blurLevel}px);
        z-index: 10;
        cursor: pointer;
        border-radius: 4px;
        display: flex;
        align-items: center;
        justify-content: center;
        color: white;
        font-size: 12px;
        text-align: center;
        border: 2px dashed rgba(255, 255, 255, 0.3);
      `;
      overlay.textContent = '🙈 Spoiler Hidden';
      overlay.title = 'Click to reveal spoiler content';
      
      // Click to temporarily reveal
      overlay.addEventListener('click', () => {
        overlay.style.display = 'none';
        setTimeout(() => {
          overlay.style.display = 'flex';
        }, 3000); // Hide again after 3 seconds
      });

      container.appendChild(overlay);
    });
  }, [settings, pageNumber]);

  // Handle click to reveal spoilers temporarily
  useEffect(() => {
    if (!containerRef.current) return;

    const handleSpoilerClick = (e: Event) => {
      const target = e.target as HTMLElement;
      if (target.getAttribute('data-spoiler') === 'true') {
        target.style.filter = '';
        target.style.backgroundColor = '';
        target.style.color = '';
        
        // Hide again after 3 seconds
        setTimeout(() => {
          target.style.filter = `blur(${settings.blurLevel}px)`;
          target.style.backgroundColor = 'rgba(0, 0, 0, 0.8)';
          target.style.color = 'transparent';
        }, 3000);
      }
    };

    const container = containerRef.current;
    container.addEventListener('click', handleSpoilerClick);
    
    return () => {
      container.removeEventListener('click', handleSpoilerClick);
    };
  }, [settings.blurLevel]);

  return (
    <div 
      ref={containerRef}
      className={`relative ${isSelectionMode ? 'cursor-crosshair' : ''}`}
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      style={{ userSelect: isSelectionMode ? 'none' : 'auto' }}
    >
      {children}
      
      {/* Selection overlay */}
      {currentSelection && isSelectionMode && (
        <div
          className="absolute border-2 border-purple-500 bg-purple-500/20 pointer-events-none"
          style={{
            left: currentSelection.x,
            top: currentSelection.y,
            width: currentSelection.width,
            height: currentSelection.height,
          }}
        />
      )}
      
      <style jsx>{`
        [data-spoiler="true"]:hover {
          filter: blur(2px) !important;
          transition: all 0.3s ease;
        }
        
        [data-spoiler-image="true"]:hover {
          filter: blur(2px) !important;
          opacity: 0.6 !important;
          transition: all 0.3s ease;
        }
        
        .manual-spoiler-overlay:hover {
          background: rgba(0, 0, 0, 0.7) !important;
          transform: scale(0.98);
          transition: all 0.2s ease;
        }
      `}</style>
    </div>
  );
}
