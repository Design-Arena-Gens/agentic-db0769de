'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

type RecognitionStatus = 'idle' | 'listening' | 'thinking' | 'error';

type SpeechAgentOptions = {
  onTranscript?: (text: string) => void;
};

type SpeechAgent = {
  status: RecognitionStatus;
  transcript: string;
  isSupported: boolean;
  error: string | null;
  startListening: () => void;
  stopListening: () => void;
  resetTranscript: () => void;
  speak: (text: string) => void;
};

type RecognitionChunk = {
  isFinal: boolean;
  0: { transcript: string };
};

type RecognitionEvent = {
  resultIndex: number;
  results: RecognitionChunk[];
};

type RecognitionInstance = {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  start: () => void;
  stop: () => void;
  onstart: (() => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  onresult: ((event: RecognitionEvent) => void) | null;
};

type RecognitionConstructor = new () => RecognitionInstance;

declare global {
  interface Window {
    webkitSpeechRecognition?: RecognitionConstructor;
    SpeechRecognition?: RecognitionConstructor;
  }
}

const getRecognition = () => {
  if (typeof window === 'undefined') return null;
  const SpeechRecognitionCtor = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SpeechRecognitionCtor) return null;
  try {
    return new SpeechRecognitionCtor();
  } catch (error) {
    console.error('Failed to init recognition', error);
    return null;
  }
};

export const useSpeechAgent = ({ onTranscript }: SpeechAgentOptions = {}): SpeechAgent => {
  const [status, setStatus] = useState<RecognitionStatus>('idle');
  const [transcript, setTranscript] = useState('');
  const [error, setError] = useState<string | null>(null);
  const recognitionRef = useRef<RecognitionInstance | null>(null);
  const isSupported = useMemo(() => {
    if (typeof window === 'undefined') return false;
    return Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);
  }, []);

  useEffect(() => {
    if (!isSupported) return;
    recognitionRef.current = getRecognition();
    const recognition = recognitionRef.current;
    if (!recognition) return;

    recognition.lang = 'en-IN';
    recognition.interimResults = true;
    recognition.continuous = false;

    recognition.onstart = () => {
      setStatus('listening');
      setTranscript('');
      setError(null);
    };

    recognition.onerror = event => {
      console.error('[SpeechRecognition]', event);
      setStatus('error');
      setError(event.error);
    };

    recognition.onend = () => {
      setStatus(prev => (prev === 'error' ? 'error' : 'idle'));
    };

    recognition.onresult = event => {
      const { results, resultIndex } = event;
      const current = results[resultIndex];
      const text = results.map(result => result[0].transcript).join('');
      setTranscript(text);
      if (current.isFinal) {
        onTranscript?.(text.trim());
        setStatus('thinking');
      }
    };

    return () => {
      recognition.onstart = null;
      recognition.onerror = null;
      recognition.onend = null;
      recognition.onresult = null;
      recognition.stop();
      recognitionRef.current = null;
    };
  }, [isSupported, onTranscript]);

  const startListening = useCallback(() => {
    if (!recognitionRef.current) {
      setError('Voice recognition is not available on this device.');
      return;
    }
    setError(null);
    setTranscript('');
    try {
      recognitionRef.current.start();
    } catch (err) {
      console.error('Failed to start recognition', err);
      setError('Unable to start microphone.');
    }
  }, []);

  const stopListening = useCallback(() => {
    recognitionRef.current?.stop();
  }, []);

  const resetTranscript = useCallback(() => {
    setTranscript('');
    setStatus('idle');
    setError(null);
  }, []);

  const speak = useCallback((text: string) => {
    if (typeof window === 'undefined') return;
    const synth = window.speechSynthesis;
    if (!synth) return;
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.pitch = 1.05;
    utterance.rate = 1;
    utterance.voice = synth.getVoices().find(voice => voice.lang.includes('en-IN')) ??
      synth.getVoices().find(voice => voice.name.toLowerCase().includes('zira')) ??
      null;
    synth.speak(utterance);
  }, []);

  return {
    status,
    transcript,
    isSupported,
    error,
    startListening,
    stopListening,
    resetTranscript,
    speak
  };
};
