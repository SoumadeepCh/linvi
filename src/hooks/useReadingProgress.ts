'use client';

import { useState, useEffect, useRef } from 'react';

export interface ReadingSession {
  fileId: string;
  currentPage: number;
  totalPages: number;
  startTime: number;
  lastReadTime: number;
  totalReadingTime: number; // in milliseconds
  bookmarks: number[];
}

const STORAGE_KEY_PREFIX = 'lnview-reading-';

export function useReadingProgress(fileId?: string) {
  const [session, setSession] = useState<ReadingSession | null>(null);
  const [isLoaded, setIsLoaded] = useState(false);
  const startTimeRef = useRef<number | null>(null);

  // Load session data when fileId changes
  useEffect(() => {
    if (!fileId) {
      setSession(null);
      setIsLoaded(false);
      return;
    }

    try {
      const stored = localStorage.getItem(`${STORAGE_KEY_PREFIX}${fileId}`);
      if (stored) {
        const data = JSON.parse(stored) as ReadingSession;
        setSession(data);
      } else {
        // Create new session
        setSession({
          fileId,
          currentPage: 1,
          totalPages: 0,
          startTime: Date.now(),
          lastReadTime: Date.now(),
          totalReadingTime: 0,
          bookmarks: []
        });
      }
    } catch (error) {
      console.warn('Failed to load reading progress:', error);
      setSession({
        fileId,
        currentPage: 1,
        totalPages: 0,
        startTime: Date.now(),
        lastReadTime: Date.now(),
        totalReadingTime: 0,
        bookmarks: []
      });
    } finally {
      setIsLoaded(true);
    }
  }, [fileId]);

  // Save session data whenever it changes
  useEffect(() => {
    if (!session || !isLoaded) return;

    try {
      localStorage.setItem(`${STORAGE_KEY_PREFIX}${session.fileId}`, JSON.stringify(session));
    } catch (error) {
      console.warn('Failed to save reading progress:', error);
    }
  }, [session, isLoaded]);

  // Track reading time
  useEffect(() => {
    if (!session) return;

    startTimeRef.current = Date.now();
    
    const interval = setInterval(() => {
      if (startTimeRef.current) {
        const timeSpent = Date.now() - startTimeRef.current;
        setSession(prev => prev ? {
          ...prev,
          totalReadingTime: prev.totalReadingTime + timeSpent,
          lastReadTime: Date.now()
        } : null);
        startTimeRef.current = Date.now();
      }
    }, 30000); // Update every 30 seconds

    return () => {
      clearInterval(interval);
      // Add final time update when component unmounts
      if (startTimeRef.current) {
        const timeSpent = Date.now() - startTimeRef.current;
        setSession(prev => prev ? {
          ...prev,
          totalReadingTime: prev.totalReadingTime + timeSpent,
          lastReadTime: Date.now()
        } : null);
      }
    };
  }, [session]);

  const updatePage = (pageNumber: number) => {
    setSession(prev => prev ? { ...prev, currentPage: pageNumber } : null);
  };

  const updateTotalPages = (totalPages: number) => {
    setSession(prev => prev ? { ...prev, totalPages } : null);
  };

  const addBookmark = (pageNumber: number) => {
    setSession(prev => {
      if (!prev) return null;
      if (prev.bookmarks.includes(pageNumber)) return prev;
      return {
        ...prev,
        bookmarks: [...prev.bookmarks, pageNumber].sort((a, b) => a - b)
      };
    });
  };

  const removeBookmark = (pageNumber: number) => {
    setSession(prev => prev ? {
      ...prev,
      bookmarks: prev.bookmarks.filter(p => p !== pageNumber)
    } : null);
  };

  const toggleBookmark = (pageNumber: number) => {
    if (session?.bookmarks.includes(pageNumber)) {
      removeBookmark(pageNumber);
    } else {
      addBookmark(pageNumber);
    }
  };

  const getProgress = () => {
    if (!session || session.totalPages === 0) return 0;
    return Math.round((session.currentPage / session.totalPages) * 100);
  };

  const getReadingTimeFormatted = () => {
    if (!session) return '0m';
    const minutes = Math.floor(session.totalReadingTime / 60000);
    const hours = Math.floor(minutes / 60);
    
    if (hours > 0) {
      return `${hours}h ${minutes % 60}m`;
    }
    return `${minutes}m`;
  };

  const getEstimatedTimeLeft = () => {
    if (!session || session.currentPage <= 1) return null;
    
    const avgTimePerPage = session.totalReadingTime / session.currentPage;
    const pagesLeft = session.totalPages - session.currentPage;
    const estimatedMs = avgTimePerPage * pagesLeft;
    
    const minutes = Math.floor(estimatedMs / 60000);
    const hours = Math.floor(minutes / 60);
    
    if (hours > 0) {
      return `~${hours}h ${minutes % 60}m left`;
    }
    return `~${minutes}m left`;
  };

  return {
    session,
    isLoaded,
    updatePage,
    updateTotalPages,
    addBookmark,
    removeBookmark,
    toggleBookmark,
    getProgress,
    getReadingTimeFormatted,
    getEstimatedTimeLeft,
    currentPage: session?.currentPage || 1,
    totalPages: session?.totalPages || 0,
    bookmarks: session?.bookmarks || [],
    isBookmarked: (pageNumber: number) => session?.bookmarks.includes(pageNumber) || false
  };
}
