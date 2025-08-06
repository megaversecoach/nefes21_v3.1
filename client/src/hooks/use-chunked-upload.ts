import { useState, useCallback, useRef, useEffect } from 'react';
import { apiRequest } from '@/lib/queryClient';

interface ChunkUploadProgress {
  projectId: number;
  sessionId: string;
  uploadedChunks: number;
  totalChunks: number;
  progress: number;
  isCompleted: boolean;
  isPaused: boolean;
  error?: string;
}

interface UploadOptions {
  folderName?: string;
  onProgress?: (progress: ChunkUploadProgress) => void;
  onComplete?: (projectId: number) => void;
  onError?: (error: string) => void;
  chunkSize?: number;
}

export function useChunkedUpload() {
  const [uploadState, setUploadState] = useState<ChunkUploadProgress | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const isPausedRef = useRef(false);
  const retryCountRef = useRef(0);
  const maxRetries = 3;

  // Check for incomplete uploads on component mount
  useEffect(() => {
    const checkIncompleteUploads = async () => {
      try {
        const response = await fetch('/api/projects/incomplete-uploads');
        if (response.ok) {
          const incompleteUploads = await response.json();
          if (incompleteUploads.length > 0) {
            console.log('Found incomplete uploads:', incompleteUploads);
            // You can set a state here to show incomplete uploads to the user
          }
        }
      } catch (error) {
        console.error('Failed to check incomplete uploads:', error);
      }
    };

    checkIncompleteUploads();
  }, []);

  const uploadFile = useCallback(async (
    file: File,
    projectType: 'web' | 'mobile' | 'backend',
    options: UploadOptions = {}
  ) => {
    const { folderName, onProgress, onComplete, onError, chunkSize = 5 * 1024 * 1024 } = options;

    try {
      // Calculate total chunks
      const totalChunks = Math.ceil(file.size / chunkSize);

      // Initialize upload session
      const initResponse = await fetch(`/api/projects/upload/${projectType}/init`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          filename: file.name,
          fileSize: file.size,
          totalChunks,
          folderName,
        }),
      });

      if (!initResponse.ok) {
        throw new Error('Failed to initialize upload');
      }

      const { projectId, sessionId, chunkSize: serverChunkSize } = await initResponse.json();

      // Update state
      const initialState: ChunkUploadProgress = {
        projectId,
        sessionId,
        uploadedChunks: 0,
        totalChunks,
        progress: 0,
        isCompleted: false,
        isPaused: false,
      };

      setUploadState(initialState);
      onProgress?.(initialState);

      // Create abort controller for this upload session
      abortControllerRef.current = new AbortController();

      // Upload chunks
      for (let chunkIndex = 0; chunkIndex < totalChunks; chunkIndex++) {
        // Check if paused
        if (isPausedRef.current) {
          break;
        }

        // Check if aborted
        if (abortControllerRef.current?.signal.aborted) {
          break;
        }

        const start = chunkIndex * serverChunkSize;
        const end = Math.min(start + serverChunkSize, file.size);
        const chunk = file.slice(start, end);

        // Create form data for chunk
        const formData = new FormData();
        formData.append('chunk', chunk);
        formData.append('sessionId', sessionId);
        formData.append('chunkIndex', chunkIndex.toString());
        formData.append('projectId', projectId.toString());

        let chunkUploadSuccess = false;
        let retryCount = 0;

        // Retry logic for each chunk
        while (!chunkUploadSuccess && retryCount <= maxRetries) {
          try {
            const chunkResponse = await fetch(`/api/projects/upload/${projectType}/chunk`, {
              method: 'POST',
              body: formData,
              signal: abortControllerRef.current.signal,
            });

            if (!chunkResponse.ok) {
              throw new Error(`Chunk ${chunkIndex} upload failed with status ${chunkResponse.status}`);
            }

            const result = await chunkResponse.json();
            chunkUploadSuccess = true;
            retryCount = 0; // Reset retry count on success

            // Update progress
            const updatedState: ChunkUploadProgress = {
              ...initialState,
              uploadedChunks: chunkIndex + 1,
              progress: result.progress,
              isCompleted: result.isCompleted,
            };

            setUploadState(updatedState);
            onProgress?.(updatedState);

            if (result.isCompleted) {
              onComplete?.(projectId);
              break;
            }
          } catch (error) {
            if (error instanceof Error && error.name === 'AbortError') {
              // Upload was cancelled
              return;
            }
            
            retryCount++;
            if (retryCount > maxRetries) {
              const errorMessage = `Failed to upload chunk ${chunkIndex} after ${maxRetries} retries: ${error}`;
              const errorState = { ...initialState, error: errorMessage };
              setUploadState(errorState);
              onError?.(errorMessage);
              return;
            }

            // Wait before retry (exponential backoff)
            await new Promise(resolve => setTimeout(resolve, Math.pow(2, retryCount) * 1000));
          }
        }
      }
    } catch (error) {
      const errorMessage = `Upload initialization failed: ${error}`;
      setUploadState(prev => prev ? { ...prev, error: errorMessage } : null);
      onError?.(errorMessage);
    }
  }, []);

  const pauseUpload = useCallback(async () => {
    if (uploadState) {
      isPausedRef.current = true;
      
      try {
        const response = await fetch(`/api/projects/${uploadState.projectId}/pause`, {
          method: 'POST',
        });

        if (response.ok) {
          setUploadState(prev => prev ? { ...prev, isPaused: true } : null);
        }
      } catch (error) {
        console.error('Failed to pause upload:', error);
      }
    }
  }, [uploadState]);

  const resumeUpload = useCallback(async (
    file: File,
    projectType: 'web' | 'mobile' | 'backend',
    options: UploadOptions = {}
  ) => {
    if (!uploadState) return;

    try {
      // Get resume information
      const resumeResponse = await fetch(`/api/projects/${uploadState.projectId}/resume`);
      if (!resumeResponse.ok) {
        throw new Error('Failed to get resume information');
      }
      const { incompleteChunks, currentProgress } = await resumeResponse.json();

      isPausedRef.current = false;
      abortControllerRef.current = new AbortController();

      // Update state
      const resumedState: ChunkUploadProgress = {
        ...uploadState,
        progress: currentProgress,
        isPaused: false,
        error: undefined,
      };

      setUploadState(resumedState);
      options.onProgress?.(resumedState);

      // Resume uploading incomplete chunks
      const chunkSize = 5 * 1024 * 1024; // Should match server
      
      for (const chunk of incompleteChunks) {
        if (isPausedRef.current || abortControllerRef.current?.signal.aborted) {
          break;
        }

        const start = chunk.chunkIndex * chunkSize;
        const end = Math.min(start + chunk.chunkSize, file.size);
        const chunkData = file.slice(start, end);

        const formData = new FormData();
        formData.append('chunk', chunkData);
        formData.append('sessionId', uploadState.sessionId);
        formData.append('chunkIndex', chunk.chunkIndex.toString());
        formData.append('projectId', uploadState.projectId.toString());

        try {
          const chunkResponse = await fetch(`/api/projects/upload/${projectType}/chunk`, {
            method: 'POST',
            body: formData,
            signal: abortControllerRef.current.signal,
          });

          if (!chunkResponse.ok) {
            throw new Error(`Chunk ${chunk.chunkIndex} upload failed`);
          }

          const result = await chunkResponse.json();

          const updatedState: ChunkUploadProgress = {
            ...resumedState,
            progress: result.progress,
            isCompleted: result.isCompleted,
          };

          setUploadState(updatedState);
          options.onProgress?.(updatedState);

          if (result.isCompleted) {
            options.onComplete?.(uploadState.projectId);
            break;
          }
        } catch (error) {
          if (error instanceof Error && error.name === 'AbortError') {
            return;
          }
          
          const errorMessage = `Failed to resume chunk ${chunk.chunkIndex}: ${error}`;
          setUploadState(prev => prev ? { ...prev, error: errorMessage } : null);
          options.onError?.(errorMessage);
          return;
        }
      }
    } catch (error) {
      const errorMessage = `Resume failed: ${error}`;
      setUploadState(prev => prev ? { ...prev, error: errorMessage } : null);
      options.onError?.(errorMessage);
    }
  }, [uploadState]);

  const cancelUpload = useCallback(async () => {
    if (uploadState) {
      abortControllerRef.current?.abort();
      
      try {
        await fetch(`/api/projects/${uploadState.projectId}/cancel`, {
          method: 'POST',
        });
      } catch (error) {
        console.error('Failed to cancel upload:', error);
      }

      setUploadState(null);
      isPausedRef.current = false;
    }
  }, [uploadState]);

  const resetUpload = useCallback(() => {
    abortControllerRef.current?.abort();
    setUploadState(null);
    isPausedRef.current = false;
  }, []);

  return {
    uploadState,
    uploadFile,
    pauseUpload,
    resumeUpload,
    cancelUpload,
    resetUpload,
  };
}