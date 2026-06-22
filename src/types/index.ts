export interface SpeechRecognitionState {
  isRecording: boolean;
  isPaused: boolean;
  isSupported: boolean;
  error: string | null;
  transcript: string;
}

export interface EditorState {
  content: string;
  wordCount: number;
  charCount: number;
  lastSaved: Date | null;
}

export interface PdfSettings {
  includePageNumbers: boolean;
  includeDateTime: boolean;
  fontSize: number;
  lineHeight: number;
}

export type LanguageOption = {
  code: string;
  name: string;
  flag: string;
};

export const LANGUAGES: LanguageOption[] = [
  { code: 'en-US', name: 'English', flag: '🇺🇸' },
  { code: 'hi-IN', name: 'हिंदी (Hindi)', flag: '🇮🇳' },
  { code: 'mr-IN', name: 'मराठी (Marathi)', flag: '🇮🇳' },
];
