import { useState, useCallback, useRef, useEffect } from 'react';
import { SpeechRecognitionState } from '../types';

interface UseSpeechRecognitionProps {
  language: string;
  onTranscript?: (transcript: string) => void;
  onInterim?: (interim: string) => void;
  continuous?: boolean;
}

interface UseSpeechRecognitionReturn extends SpeechRecognitionState {
  startRecording: () => void;
  stopRecording: () => void;
  pauseRecording: () => void;
  resumeRecording: () => void;
  clearError: () => void;
  resetTranscript: () => void;
}

export function useSpeechRecognition({
  language = 'en-US',
  onTranscript,
  onInterim,
  continuous = true,
}: UseSpeechRecognitionProps): UseSpeechRecognitionReturn {
  const [state, setState] = useState<SpeechRecognitionState>({
    isRecording: false,
    isPaused: false,
    isSupported: false,
    error: null,
    transcript: '',
  });

  const recognitionRef = useRef<any>(null);
  const transcriptRef = useRef('');
  const lastProcessedIndexRef = useRef(0);

  useEffect(() => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (SpeechRecognition) {
      const recognition = new SpeechRecognition();
      recognition.continuous = continuous;
      recognition.interimResults = true;
      recognition.lang = language;

      recognition.onstart = () => {
        lastProcessedIndexRef.current = 0;
        setState((prev) => ({ ...prev, isRecording: true, isPaused: false, error: null }));
      };

      recognition.onend = () => {
        setState((prev) => ({ ...prev, isRecording: false, isPaused: false }));
      };

      recognition.onerror = (event: any) => {
        let errorMessage = 'Speech recognition error';
        if (event.error === 'no-speech') {
          errorMessage = 'No speech detected. Please try again.';
        } else if (event.error === 'audio-capture') {
          errorMessage = 'No microphone found. Please check your microphone.';
        } else if (event.error === 'not-allowed') {
          errorMessage = 'Microphone permission denied. Please allow microphone access.';
        } else if (event.error === 'aborted') {
          errorMessage = 'Recording was interrupted.';
        }
        setState((prev) => ({ ...prev, error: errorMessage, isRecording: false }));
      };

      recognition.onresult = (event: any) => {
        let interimTranscript = '';
        let finalTranscript = '';

        const startIdx = lastProcessedIndexRef.current;
        for (let i = startIdx; i < event.results.length; i++) {
          const transcript = event.results[i][0].transcript;
          if (event.results[i].isFinal) {
            finalTranscript += transcript;
            lastProcessedIndexRef.current = i + 1;
          } else {
            interimTranscript += transcript;
          }
        }

        if (interimTranscript && onInterim) {
          onInterim(interimTranscript);
        }

        if (finalTranscript) {
          transcriptRef.current += finalTranscript + ' ';
          setState((prev) => ({ ...prev, transcript: transcriptRef.current }));
          if (onTranscript) {
            onTranscript(finalTranscript);
          }
        }
      };

      recognitionRef.current = recognition;
      setState((prev) => ({ ...prev, isSupported: true }));
    } else {
      setState((prev) => ({
        ...prev,
        isSupported: false,
        error: 'Speech recognition is not supported in this browser.',
      }));
    }

    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }
    };
  }, [language, continuous, onTranscript, onInterim]);

  useEffect(() => {
    if (recognitionRef.current && state.isRecording && !state.isPaused) {
      recognitionRef.current.lang = language;
    }
  }, [language, state.isRecording, state.isPaused]);

  const startRecording = useCallback(() => {
    if (recognitionRef.current && !state.isRecording) {
      transcriptRef.current = '';
      lastProcessedIndexRef.current = 0;
      setState((prev) => ({ ...prev, transcript: '', error: null }));
      recognitionRef.current.start();
    }
  }, [state.isRecording]);

  const stopRecording = useCallback(() => {
    if (recognitionRef.current && state.isRecording) {
      recognitionRef.current.stop();
      setState((prev) => ({ ...prev, isRecording: false, isPaused: false }));
    }
  }, [state.isRecording]);

  const pauseRecording = useCallback(() => {
    if (recognitionRef.current && state.isRecording && !state.isPaused) {
      recognitionRef.current.stop();
      setState((prev) => ({ ...prev, isPaused: true }));
    }
  }, [state.isRecording, state.isPaused]);

  const resumeRecording = useCallback(() => {
    if (recognitionRef.current && state.isRecording && state.isPaused) {
      recognitionRef.current.start();
      setState((prev) => ({ ...prev, isPaused: false }));
    }
  }, [state.isRecording, state.isPaused]);

  const clearError = useCallback(() => {
    setState((prev) => ({ ...prev, error: null }));
  }, []);

  const resetTranscript = useCallback(() => {
    transcriptRef.current = '';
    setState((prev) => ({ ...prev, transcript: '' }));
  }, []);

  return {
    ...state,
    startRecording,
    stopRecording,
    pauseRecording,
    resumeRecording,
    clearError,
    resetTranscript,
  };
}
