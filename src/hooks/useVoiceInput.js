import { useState, useRef, useCallback, useEffect } from 'react';
import { transcribeAudio } from '../services/gemini';

/**
 * Voice input hook using MediaRecorder + AI transcription.
 *
 * Replaces the unreliable Web Speech API (which depends on Google's
 * remote service) with local recording + transcription via the user's
 * chosen AI provider (Gemini audio input or OpenAI Whisper).
 *
 * Flow:
 *   startListening() → request mic → start recording (MediaRecorder)
 *   stopListening()  → stop recording → send audio blob to AI → get text
 *                    → call onTranscript(baseText + ' ' + transcribed)
 */
export default function useVoiceInput() {
  const [isListening, setIsListening] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [error, setError] = useState(null);

  const mediaRecorderRef = useRef(null);
  const streamRef = useRef(null);
  const chunksRef = useRef([]);
  const onTranscriptRef = useRef(null);
  const baseTextRef = useRef('');

  const isSupported =
    typeof window !== 'undefined' &&
    typeof window.MediaRecorder !== 'undefined' &&
    !!navigator.mediaDevices?.getUserMedia;

  const cleanup = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    mediaRecorderRef.current = null;
    chunksRef.current = [];
  }, []);

  const stopListening = useCallback(async () => {
    const recorder = mediaRecorderRef.current;
    if (!recorder || recorder.state === 'inactive') {
      setIsListening(false);
      cleanup();
      return;
    }

    // Wait for the recorder to fully stop and emit its last chunk
    await new Promise((resolve) => {
      recorder.addEventListener('stop', resolve, { once: true });
      try {
        recorder.stop();
      } catch {
        resolve();
      }
    });

    setIsListening(false);

    // Assemble the audio blob
    const blob = new Blob(chunksRef.current, { type: recorder.mimeType || 'audio/webm' });
    cleanup();

    if (blob.size < 500) {
      // No meaningful audio recorded
      return;
    }

    setIsTranscribing(true);
    try {
      const text = await transcribeAudio(blob);
      const combined = (baseTextRef.current ? baseTextRef.current + ' ' : '') + (text || '');
      const trimmed = combined.replace(/\s+/g, ' ').trim();
      if (onTranscriptRef.current) {
        onTranscriptRef.current(trimmed);
      }
    } catch (e) {
      setError('Transcription failed: ' + (e.message || 'unknown error'));
    } finally {
      setIsTranscribing(false);
    }
  }, [cleanup]);

  const startListening = useCallback(
    async (onTranscript, initialText = '') => {
      if (!isSupported) {
        setError('Audio recording is not supported in this browser. Try Chrome, Edge, or Safari.');
        return;
      }

      setError(null);
      onTranscriptRef.current = onTranscript || null;
      baseTextRef.current = (initialText || '').replace(/\s+/g, ' ').trim();
      chunksRef.current = [];

      let stream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      } catch (e) {
        if (e.name === 'NotAllowedError' || e.name === 'PermissionDeniedError') {
          setError('Microphone permission denied. Click the mic icon in your browser address bar to allow access.');
        } else if (e.name === 'NotFoundError') {
          setError('No microphone found. Please connect one.');
        } else {
          setError('Microphone error: ' + (e.message || e.name));
        }
        return;
      }

      streamRef.current = stream;

      // Pick a widely-supported mime type
      let mimeType = '';
      const candidates = ['audio/webm;codecs=opus', 'audio/webm', 'audio/ogg;codecs=opus', 'audio/mp4'];
      for (const c of candidates) {
        if (window.MediaRecorder.isTypeSupported?.(c)) {
          mimeType = c;
          break;
        }
      }

      let recorder;
      try {
        recorder = mimeType
          ? new MediaRecorder(stream, { mimeType })
          : new MediaRecorder(stream);
      } catch (e) {
        setError('Failed to start recorder: ' + e.message);
        cleanup();
        return;
      }

      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) chunksRef.current.push(e.data);
      };
      recorder.onerror = (e) => {
        setError('Recording error: ' + (e.error?.message || 'unknown'));
        setIsListening(false);
        cleanup();
      };

      try {
        recorder.start();
        setIsListening(true);
      } catch (e) {
        setError('Failed to start recording: ' + e.message);
        cleanup();
      }
    },
    [isSupported, cleanup]
  );

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      const recorder = mediaRecorderRef.current;
      if (recorder && recorder.state !== 'inactive') {
        try { recorder.stop(); } catch {}
      }
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      }
      mediaRecorderRef.current = null;
      chunksRef.current = [];
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return {
    isListening,
    isTranscribing,
    error,
    startListening,
    stopListening,
    isSupported,
  };
}
