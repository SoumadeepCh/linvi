'use client';

import { useState, useEffect, createRef, useRef, useCallback } from 'react';
import { Document, Page, pdfjs } from 'react-pdf';
import 'react-pdf/dist/Page/AnnotationLayer.css';
import 'react-pdf/dist/Page/TextLayer.css';
import LoadingSpinner from './LoadingSpinner';
import SpoilerCensor from './SpoilerCensor';
import SpoilerSettings from './SpoilerSettings';
import { useSpoilerSettings } from '../hooks/useSpoilerSettings';
import { useReadingProgress } from '../hooks/useReadingProgress';

pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";

interface PdfViewerProps {
  file: ArrayBuffer;
  fileName?: string;
  fileId?: string;
  onClose?: () => void;
}

export default function PdfViewer({ file, fileId, onClose }: PdfViewerProps) {
  const [numPages, setNumPages] = useState<number | null>(null);
  const [pageNumber, setPageNumber] = useState(1);
  const [pageInput, setPageInput] = useState("1");
  const [isInverted, setIsInverted] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [pageRefs, setPageRefs] = useState<React.RefObject<HTMLDivElement | null>[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [minTimePassed, setMinTimePassed] = useState(false);
  const [progress, setProgress] = useState(0);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isSelectionMode, setIsSelectionMode] = useState(false);
  const [isReadingMode, setIsReadingMode] = useState(false);
  const [scale, setScale] = useState(1.2);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchMatches, setSearchMatches] = useState<HTMLElement[]>([]);
  const [currentMatchIndex, setCurrentMatchIndex] = useState(0);
  const viewerRef = useRef<HTMLDivElement>(null);
  
  // Spoiler settings hook
  const { settings: spoilerSettings, updateSettings: updateSpoilerSettings, isLoaded } = useSpoilerSettings();

  // Reading progress & bookmarks
  const { 
    session, isLoaded: progressLoaded, updatePage, updateTotalPages, 
    toggleBookmark, isBookmarked, getProgress, getReadingTimeFormatted
  } = useReadingProgress(fileId);

  // Persist last page when page changes
  useEffect(() => {
    if (progressLoaded && session && pageNumber !== session.currentPage) {
      updatePage(pageNumber);
    }
  }, [pageNumber, progressLoaded, session, updatePage]);

  useEffect(() => {
    if (numPages) {
      setPageRefs(Array.from({ length: numPages }, () => createRef<HTMLDivElement>()));
    }
  }, [numPages]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setMinTimePassed(true);
    }, 3000);
    return () => clearTimeout(timer);
  }, []);

  function onDocumentLoadSuccess({ numPages }: { numPages: number }) {
    setNumPages(numPages);
    updateTotalPages(numPages);
    
    // Restore last page from reading progress or default to 1
    const lastPage = session?.currentPage || 1;
    const validLastPage = Math.min(lastPage, numPages);
    setPageNumber(validLastPage);
    setPageInput(validLastPage.toString());
    
    setIsLoading(false);
  }

  function onDocumentLoadProgress({ loaded, total }: { loaded: number, total: number }) {
    setProgress((loaded / total) * 100);
  }

  function goToPrevPage() {
    setPageNumber(prevPageNumber => Math.max(prevPageNumber - 1, 1));
  }

  const goToNextPage = useCallback(() => {
    setPageNumber(prevPageNumber => Math.min(prevPageNumber + 1, numPages || 1));
  }, [numPages]);

  function onPageInputChange(e: React.ChangeEvent<HTMLInputElement>) {
	setPageInput(e.target.value);
  }

  function handlePageInputJump() {
	const page = parseInt(pageInput, 10);
	if (page && page > 0 && page <= (numPages || 1)) {
		setPageNumber(page);
	}
  }

  function toggleInvert() {
    setIsInverted(!isInverted);
  }

  function toggleFullscreen() {
    if (!document.fullscreenElement) {
      viewerRef.current?.requestFullscreen();
      setIsFullscreen(true);
    } else {
      document.exitFullscreen();
      setIsFullscreen(false);
    }
  }

  // Zoom functions
  function zoomIn() {
    setScale(prev => Math.min(prev + 0.25, 3));
  }

  function zoomOut() {
    setScale(prev => Math.max(prev - 0.25, 0.5));
  }

  function resetZoom() {
    setScale(1.2);
  }

  // Search functions
  function performSearch(query: string) {
    if (!viewerRef.current || !query.trim()) {
      clearSearch();
      return;
    }

    const textElements = viewerRef.current.querySelectorAll('.textLayer span');
    const matches: HTMLElement[] = [];
    
    textElements.forEach((element) => {
      const el = element as HTMLElement;
      const text = el.textContent?.toLowerCase() || '';
      if (text.includes(query.toLowerCase())) {
        matches.push(el);
        el.style.backgroundColor = '#ffeb3b';
        el.style.color = '#000';
      } else {
        el.style.backgroundColor = '';
        el.style.color = '';
      }
    });

    setSearchMatches(matches);
    setCurrentMatchIndex(0);
    
    if (matches.length > 0) {
      matches[0].scrollIntoView({ behavior: 'smooth', block: 'center' });
      matches[0].style.backgroundColor = '#ff5722';
    }
  }

  function clearSearch() {
    setSearchMatches([]);
    setCurrentMatchIndex(0);
    if (viewerRef.current) {
      const textElements = viewerRef.current.querySelectorAll('.textLayer span');
      textElements.forEach((el) => {
        const element = el as HTMLElement;
        element.style.backgroundColor = '';
        element.style.color = '';
      });
    }
  }

  function nextMatch() {
    if (searchMatches.length === 0) return;
    
    // Reset previous highlight
    searchMatches[currentMatchIndex].style.backgroundColor = '#ffeb3b';
    
    const nextIndex = (currentMatchIndex + 1) % searchMatches.length;
    setCurrentMatchIndex(nextIndex);
    
    // Highlight current match
    searchMatches[nextIndex].style.backgroundColor = '#ff5722';
    searchMatches[nextIndex].scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  function prevMatch() {
    if (searchMatches.length === 0) return;
    
    // Reset previous highlight
    searchMatches[currentMatchIndex].style.backgroundColor = '#ffeb3b';
    
    const prevIndex = currentMatchIndex === 0 ? searchMatches.length - 1 : currentMatchIndex - 1;
    setCurrentMatchIndex(prevIndex);
    
    // Highlight current match
    searchMatches[prevIndex].style.backgroundColor = '#ff5722';
    searchMatches[prevIndex].scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  useEffect(() => {
    function onFullscreenChange() {
      setIsFullscreen(!!document.fullscreenElement);
    }
    document.addEventListener('fullscreenchange', onFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', onFullscreenChange);
  }, []);

  // Keyboard shortcuts
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      // Don't interfere when typing in input fields
      if (e.target && (e.target as HTMLElement).tagName === 'INPUT') {
        return;
      }

      switch (e.key) {
        case 'ArrowLeft':
        case 'ArrowUp':
          e.preventDefault();
          goToPrevPage();
          break;
        case 'ArrowRight':
        case 'ArrowDown':
        case ' ': // Spacebar
          e.preventDefault();
          goToNextPage();
          break;
        case 'Home':
          e.preventDefault();
          setPageNumber(1);
          break;
        case 'End':
          e.preventDefault();
          setPageNumber(numPages || 1);
          break;
        case 'f':
        case 'F':
          if (!e.ctrlKey && !e.metaKey) {
            e.preventDefault();
            toggleFullscreen();
          }
          break;
        case 'b':
        case 'B':
          if (!e.ctrlKey && !e.metaKey) {
            e.preventDefault();
            toggleBookmark(pageNumber);
          }
          break;
        case 'r':
        case 'R':
          if (!e.ctrlKey && !e.metaKey) {
            e.preventDefault();
            setIsReadingMode(!isReadingMode);
          }
          break;
        case '+':
        case '=':
          e.preventDefault();
          zoomIn();
          break;
        case '-':
          e.preventDefault();
          zoomOut();
          break;
        case '0':
          e.preventDefault();
          resetZoom();
          break;
        case 'Escape':
          e.preventDefault();
          clearSearch();
          setIsReadingMode(false);
          if (isFullscreen) {
            document.exitFullscreen();
          }
          break;
      }

      // Ctrl/Cmd shortcuts
      if (e.ctrlKey || e.metaKey) {
        switch (e.key) {
          case 'f':
            // Let default browser search work, but could implement custom search here
            break;
          case '=':
          case '+':
            e.preventDefault();
            zoomIn();
            break;
          case '-':
            e.preventDefault();
            zoomOut();
            break;
          case '0':
            e.preventDefault();
            resetZoom();
            break;
        }
      }
    }

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [pageNumber, numPages, isFullscreen, isReadingMode, goToNextPage, toggleBookmark]);

  useEffect(() => {
	setPageInput(pageNumber.toString());
    const currentPageRef = pageRefs[pageNumber - 1];
    if (currentPageRef && currentPageRef.current) {
      currentPageRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [pageNumber, pageRefs]);

  const showLoader = isLoading || !minTimePassed;

  return (
    <div ref={viewerRef} className={`flex flex-col items-center gap-6 ${isFullscreen ? 'bg-slate-900 min-h-screen' : ''}`}>
	  {numPages && !showLoader && !isReadingMode && (
        <div className={`${isFullscreen ? 'fixed top-4 z-50 left-4 right-4' : ''}`}>
          {/* Main Control Bar */}
          <div className="bg-slate-800/95 backdrop-blur-lg border border-white/10 rounded-2xl p-4 shadow-2xl">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              
              {/* Left: Navigation */}
              <div className="flex items-center gap-3">
                <div className="flex items-center bg-slate-700/50 rounded-xl p-1">
                  <button onClick={goToPrevPage} disabled={pageNumber <= 1} className="px-3 py-2 bg-cyan-500 hover:bg-cyan-600 disabled:bg-slate-600 disabled:opacity-50 rounded-lg text-white text-sm font-medium transition-all">
                    ←
                  </button>
                  <div className="flex items-center gap-2 px-3">
                    <input 
                      type="text" 
                      value={pageInput} 
                      onChange={onPageInputChange} 
                      onBlur={handlePageInputJump} 
                      className="w-12 text-center bg-slate-600/50 border border-slate-500/50 rounded-lg text-white text-sm py-1"
                    />
                    <span className="text-white/70 text-sm">/ {numPages}</span>
                  </div>
                  <button onClick={goToNextPage} disabled={pageNumber >= numPages} className="px-3 py-2 bg-cyan-500 hover:bg-cyan-600 disabled:bg-slate-600 disabled:opacity-50 rounded-lg text-white text-sm font-medium transition-all">
                    →
                  </button>
                </div>
                
                {/* Progress Info */}
                {progressLoaded && (
                  <div className="hidden md:flex items-center gap-2 text-xs text-white/60">
                    <div className="bg-slate-700/50 rounded-lg px-3 py-2">
                      {getProgress()}% • {getReadingTimeFormatted()}
                    </div>
                  </div>
                )}
              </div>

              {/* Center: Main Controls */}
              <div className="flex items-center justify-center gap-2">
                <div className="flex items-center bg-slate-700/50 rounded-xl p-1 gap-1">
                  <button onClick={zoomOut} className="p-2 hover:bg-slate-600 rounded-lg text-white transition-all" title="Zoom out (-)">
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 12H4" /></svg>
                  </button>
                  <div className="px-3 text-white/70 text-sm font-medium">{Math.round(scale * 100)}%</div>
                  <button onClick={zoomIn} className="p-2 hover:bg-slate-600 rounded-lg text-white transition-all" title="Zoom in (+)">
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" /></svg>
                  </button>
                  <button onClick={resetZoom} className="px-2 py-2 hover:bg-slate-600 rounded-lg text-white/70 text-xs transition-all">Reset</button>
                </div>

                <button onClick={() => setIsReadingMode(!isReadingMode)} className="px-4 py-2 bg-blue-600 hover:bg-blue-700 rounded-xl text-white text-sm font-medium transition-all" title="Reading mode (R)">
                  📖
                </button>
                
                <button onClick={toggleFullscreen} className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 rounded-xl text-white text-sm font-medium transition-all" title="Fullscreen (F)">
                  {isFullscreen ? '🗗' : '⛶'}
                </button>
              </div>

              {/* Right: Bookmarks & Advanced */}
              <div className="flex items-center justify-end gap-2">
                {progressLoaded && (
                  <button onClick={() => toggleBookmark(pageNumber)} className={`px-3 py-2 rounded-xl font-medium text-sm transition-all ${
                    isBookmarked(pageNumber) ? 'bg-emerald-600 hover:bg-emerald-700 text-white' : 'bg-slate-700 hover:bg-slate-600 text-white/70'
                  }`} title="Bookmark page (B)">
                    {isBookmarked(pageNumber) ? '★' : '☆'}
                  </button>
                )}
                
                <button onClick={toggleInvert} className="px-3 py-2 bg-slate-700 hover:bg-slate-600 rounded-xl text-white/70 text-sm font-medium transition-all">
                  🌗
                </button>

                {onClose && (
                  <button onClick={onClose} className="px-3 py-2 bg-red-500/20 hover:bg-red-500/30 border border-red-500/30 rounded-xl text-red-300 hover:text-red-200 text-sm font-medium transition-all" title="Close PDF">
                    ✕
                  </button>
                )}
              </div>
            </div>

            {/* Second Row: Search & Spoiler Controls */}
            <div className="flex items-center justify-between mt-3 pt-3 border-t border-slate-700/50">
              {/* Search Bar */}
              <div className="flex items-center gap-2">
                <div className="flex items-center bg-slate-700/50 rounded-xl overflow-hidden">
                  <input
                    type="text"
                    placeholder="Search in document..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    onKeyDown={(e) => { if (e.key === 'Enter') performSearch(searchQuery); }}
                    className="px-3 py-2 bg-transparent text-white text-sm placeholder-white/50 focus:outline-none w-48"
                  />
                  <button onClick={() => performSearch(searchQuery)} className="px-3 py-2 bg-cyan-600 hover:bg-cyan-700 text-white text-sm transition-all">
                    🔍
                  </button>
                </div>
                {searchMatches.length > 0 && (
                  <div className="flex items-center gap-1">
                    <button onClick={prevMatch} className="p-2 hover:bg-slate-700 rounded-lg text-white/70 transition-all">
                      ↑
                    </button>
                    <span className="text-xs text-white/50">{currentMatchIndex + 1}/{searchMatches.length}</span>
                    <button onClick={nextMatch} className="p-2 hover:bg-slate-700 rounded-lg text-white/70 transition-all">
                      ↓
                    </button>
                    <button onClick={clearSearch} className="p-2 hover:bg-slate-700 rounded-lg text-white/70 transition-all">
                      ✕
                    </button>
                  </div>
                )}
              </div>

              {/* Spoiler Controls */}
              {isLoaded && (
                <div className="flex items-center gap-2">
                  <button 
                    onClick={() => updateSpoilerSettings({ ...spoilerSettings, enabled: !spoilerSettings.enabled })}
                    className={`px-3 py-2 rounded-xl text-sm font-medium transition-all ${
                      spoilerSettings.enabled 
                        ? 'bg-green-600 hover:bg-green-700 text-white' 
                        : 'bg-slate-700 hover:bg-slate-600 text-white/70'
                    }`}
                    title={spoilerSettings.enabled ? 'Spoiler protection ON' : 'Spoiler protection OFF'}
                  >
                    🙈 {spoilerSettings.enabled ? 'ON' : 'OFF'}
                  </button>
                  
                  <button 
                    onClick={() => setIsSelectionMode(!isSelectionMode)}
                    className={`px-3 py-2 rounded-xl text-sm font-medium transition-all ${
                      isSelectionMode 
                        ? 'bg-yellow-600 hover:bg-yellow-700 text-white' 
                        : 'bg-slate-700 hover:bg-slate-600 text-white/70'
                    }`}
                    title={isSelectionMode ? 'Exit selection mode' : 'Enter selection mode'}
                  >
                    ✂️
                  </button>
                  
                  <button 
                    onClick={() => setIsSettingsOpen(true)}
                    className="px-3 py-2 bg-slate-700 hover:bg-slate-600 rounded-xl text-white/70 text-sm font-medium transition-all"
                    title="Spoiler settings"
                  >
                    ⚙️
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
      <div className={`rounded-2xl shadow-2xl overflow-y-auto ${isFullscreen ? 'h-screen' : 'h-[80vh]'} ${isInverted ? 'inverted' : ''} ${isReadingMode ? 'border-0 bg-white' : 'border border-white/10 bg-slate-800/20'}`}>
        {showLoader && (
          <div className="flex flex-col items-center justify-center h-full text-white">
            <LoadingSpinner progress={progress} />
            <p className="mt-2">Loading PDF... {Math.round(progress)}%</p>
          </div>
        )}
        <div style={{ display: showLoader ? 'none' : 'block' }}>
          {isLoaded ? (
            <SpoilerCensor 
              pageNumber={pageNumber}
              settings={spoilerSettings}
              onSettingsChange={updateSpoilerSettings}
              isSelectionMode={isSelectionMode}
            >
              <Document file={file} onLoadSuccess={onDocumentLoadSuccess} onLoadProgress={onDocumentLoadProgress}>
                {Array.from(new Array(numPages), (el, index) => (
                  <div key={`page_${index + 1}`} ref={pageRefs[index]} style={{ transform: `scale(${scale})`, transformOrigin: 'top center', margin: '0 auto', display: isReadingMode && index + 1 !== pageNumber ? 'none' : 'block' }}>
                    <Page pageNumber={index + 1} />
                  </div>
                ))}
              </Document>
            </SpoilerCensor>
          ) : (
            <Document file={file} onLoadSuccess={onDocumentLoadSuccess} onLoadProgress={onDocumentLoadProgress}>
              {Array.from(new Array(numPages), (el, index) => (
                <div key={`page_${index + 1}`} ref={pageRefs[index]} style={{ transform: `scale(${scale})`, transformOrigin: 'top center', margin: '0 auto', display: isReadingMode && index + 1 !== pageNumber ? 'none' : 'block' }}>
                  <Page pageNumber={index + 1} />
                </div>
              ))}
            </Document>
          )}
        </div>
      </div>
      <style jsx>{`
        .inverted {
          filter: invert(1);
        }
      `}</style>
      
      {/* Spoiler Settings Modal */}
      {isLoaded && (
        <SpoilerSettings 
          settings={spoilerSettings}
          onSettingsChange={updateSpoilerSettings}
          isOpen={isSettingsOpen}
          onClose={() => setIsSettingsOpen(false)}
          currentPage={pageNumber}
        />
      )}
    </div>
  );
}
