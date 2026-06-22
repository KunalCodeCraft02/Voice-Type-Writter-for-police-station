import { useState, useEffect, useCallback } from 'react';
import { EditorState } from '../types';

const STORAGE_KEY = 'police-voice-writer-draft';
const AUTOSAVE_INTERVAL = 5000; // 5 seconds

export function useDocument() {
  const [editorState, setEditorState] = useState<EditorState>({
    content: '',
    wordCount: 0,
    charCount: 0,
    lastSaved: null,
  });

  const [isDirty, setIsDirty] = useState(false);

  // Load draft from localStorage on mount
  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        setEditorState({
          content: parsed.content || '',
          wordCount: calculateWordCount(parsed.content || ''),
          charCount: (parsed.content || '').length,
          lastSaved: parsed.lastSaved ? new Date(parsed.lastSaved) : null,
        });
      }
    } catch (error) {
      console.error('Failed to load draft:', error);
    }
  }, []);

  // Auto-save every 5 seconds
  useEffect(() => {
    const interval = setInterval(() => {
      if (isDirty) {
        saveDraft();
      }
    }, AUTOSAVE_INTERVAL);

    return () => clearInterval(interval);
  }, [isDirty, editorState.content]);

  const calculateWordCount = (text: string): number => {
    return text.trim() ? text.trim().split(/\s+/).length : 0;
  };

  const saveDraft = useCallback(() => {
    try {
      const data = {
        content: editorState.content,
        lastSaved: new Date().toISOString(),
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
      setEditorState((prev) => ({
        ...prev,
        lastSaved: new Date(),
      }));
      setIsDirty(false);
      return true;
    } catch (error) {
      console.error('Failed to save draft:', error);
      return false;
    }
  }, [editorState.content]);

  const setContent = useCallback((content: string) => {
    setEditorState((prev) => ({
      ...prev,
      content,
      wordCount: calculateWordCount(content),
      charCount: content.length,
    }));
    setIsDirty(true);
  }, []);

  const appendContent = useCallback((text: string) => {
    setEditorState((prev) => {
      const newContent = prev.content + text;
      return {
        ...prev,
        content: newContent,
        wordCount: calculateWordCount(newContent),
        charCount: newContent.length,
      };
    });
    setIsDirty(true);
  }, []);

  const clearDocument = useCallback(() => {
    setEditorState({
      content: '',
      wordCount: 0,
      charCount: 0,
      lastSaved: null,
    });
    setIsDirty(false);
    localStorage.removeItem(STORAGE_KEY);
  }, []);

  const undo = useCallback(() => {
    // Simple undo using document.execCommand would be handled by contentEditable
    // For a more robust solution, we'd need a history stack
    document.execCommand('undo');
  }, []);

  const redo = useCallback(() => {
    document.execCommand('redo');
  }, []);

  const copyText = useCallback(() => {
    navigator.clipboard.writeText(editorState.content);
  }, [editorState.content]);

  return {
    editorState,
    isDirty,
    setContent,
    appendContent,
    clearDocument,
    saveDraft,
    undo,
    redo,
    copyText,
  };
}
