import { useState, useRef, useCallback, useEffect } from 'react';
import toast, { Toaster } from 'react-hot-toast';
import {
  Mic,
  Square,
  Play,
  Printer,
  Download,
  Moon,
  Sun,
  Trash2,
  Copy,
  Search,
  Undo2,
  Redo2,
  Maximize2,
  Minimize2,
  Save,
  Languages,
  X,
  Check,
  AlertCircle,
  Shield,
} from 'lucide-react';
import { useSpeechRecognition } from './hooks/useSpeechRecognition';
import { useDocument } from './hooks/useDocument';
import { useDarkMode } from './hooks/useDarkMode';
import { LANGUAGES } from './types';
import { processSpokenWords, cleanSpacing } from './utils/smartFormatting';
import { exportToPdf, exportToTxt, exportToDocx, printDocument } from './utils/exportUtils';
import { cn } from './utils/cn';

function App() {
  const [selectedLanguage, setSelectedLanguage] = useState('en-US');
  const [showSearch, setShowSearch] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [replaceTerm, setReplaceTerm] = useState('');
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showLanguageDropdown, setShowLanguageDropdown] = useState(false);
  const editorRef = useRef<HTMLTextAreaElement>(null);
  const languageDropdownRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef('');
  const pendingCursorRef = useRef<number | null>(null);
  const baseContentRef = useRef('');
  const interimRef = useRef('');
  const wasNearBottomRef = useRef(true);

  const { isDark, toggle: toggleDarkMode } = useDarkMode();
  const {
    editorState,
    isDirty,
    setContent,
    clearDocument,
    saveDraft,
    undo,
    redo,
    copyText,
  } = useDocument();

  const handleInterim = useCallback(
    (interim: string) => {
      interimRef.current = interim;
      setContent(baseContentRef.current + interim);
    },
    [setContent]
  );

  const handleTranscript = useCallback(
    (transcript: string) => {
      const ta = editorRef.current;
      const base = baseContentRef.current;

      let selStart = base.length;
      let selEnd = base.length;
      if (ta && document.activeElement === ta) {
        selStart = ta.selectionStart ?? base.length;
        selEnd = ta.selectionEnd ?? base.length;
      }

      const before = base.slice(0, selStart);
      const after = base.slice(selEnd);

      const chunk = processSpokenWords(transcript, selectedLanguage);
      if (chunk.replace(/\s/g, '') === '' && !chunk.includes('\n')) return;

      const needsSpace =
        before.length > 0 &&
        !/\s$/.test(before) &&
        !/^[.,;:?!)\n]/.test(chunk);
      const insert = (needsSpace ? ' ' : '') + chunk;

      const cleanedBefore = cleanSpacing(before + insert, selectedLanguage);
      const full = cleanSpacing(before + insert + after, selectedLanguage);

      interimRef.current = '';
      baseContentRef.current = full;
      pendingCursorRef.current = cleanedBefore.length;
      setContent(full);
    },
    [selectedLanguage, setContent]
  );

  const {
    isRecording,
    isPaused,
    isSupported,
    error,
    startRecording,
    stopRecording,
    pauseRecording,
    resumeRecording,
    clearError,
  } = useSpeechRecognition({
    language: selectedLanguage,
    onTranscript: handleTranscript,
    onInterim: handleInterim,
    continuous: true,
  });

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        languageDropdownRef.current &&
        !languageDropdownRef.current.contains(event.target as Node)
      ) {
        setShowLanguageDropdown(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    function handleFullscreenChange() {
      setIsFullscreen(!!document.fullscreenElement);
    }
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () =>
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
  }, []);

  useEffect(() => {
    contentRef.current = editorState.content;
    if (!interimRef.current) {
      baseContentRef.current = editorState.content;
    }
  }, [editorState.content]);

  useEffect(() => {
    const ta = editorRef.current;
    if (!ta) return;

    const handleScroll = () => {
      const distanceFromBottom = ta.scrollHeight - ta.scrollTop - ta.clientHeight;
      wasNearBottomRef.current = distanceFromBottom < 100;
    };

    ta.addEventListener('scroll', handleScroll, { passive: true });
    return () => ta.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    const ta = editorRef.current;
    if (!ta) return;

    ta.style.height = 'auto';
    ta.style.height = `${Math.max(ta.scrollHeight, 1123)}px`;

    if (pendingCursorRef.current !== null) {
      const pos = pendingCursorRef.current;
      pendingCursorRef.current = null;
      ta.focus();
      ta.setSelectionRange(pos, pos);
      if (wasNearBottomRef.current) {
        ta.scrollTop = ta.scrollHeight;
      }
    }
  }, [editorState.content]);

  const handleStartRecording = () => {
    if (!isSupported) {
      toast.error('Speech recognition is not supported in this browser');
      return;
    }
    startRecording();
    toast.success('Recording started');
  };

  const handleStopRecording = () => {
    stopRecording();
    interimRef.current = '';
    baseContentRef.current = contentRef.current;
    toast.success('Recording stopped');
  };

  const handlePauseRecording = () => {
    pauseRecording();
    toast('Recording paused');
  };

  const handleResumeRecording = () => {
    resumeRecording();
    toast('Recording resumed');
  };

  const handleSearchAndReplace = () => {
    if (!searchTerm) return;
    const newContent = editorState.content.split(searchTerm).join(replaceTerm);
    setContent(newContent);
    toast.success(`Replaced all occurrences of "${searchTerm}"`);
    setShowSearch(false);
    setSearchTerm('');
    setReplaceTerm('');
  };

  const handleExportPdf = async () => {
    if (!editorState.content.trim()) {
      toast.error('Document is empty');
      return;
    }
    try {
      await exportToPdf(editorState.content, {
        title: 'Police_Document',
        includePageNumbers: true,
        includeDateTime: true,
      });
      toast.success('PDF exported successfully');
    } catch {
      toast.error('Failed to export PDF');
    }
  };

  const handleExportTxt = () => {
    if (!editorState.content.trim()) {
      toast.error('Document is empty');
      return;
    }
    exportToTxt(editorState.content, 'Police_Document');
    toast.success('TXT file downloaded');
  };

  const handleExportDocx = () => {
    if (!editorState.content.trim()) {
      toast.error('Document is empty');
      return;
    }
    exportToDocx(editorState.content, 'Police_Document');
    toast.success('DOC file downloaded');
  };

  const handlePrint = () => {
    if (!editorState.content.trim()) {
      toast.error('Document is empty');
      return;
    }
    printDocument(editorState.content, 'Police Document');
  };

  const handleCopy = () => {
    copyText();
    toast.success('Text copied to clipboard');
  };

  const handleClear = () => {
    if (editorState.content.trim()) {
      if (window.confirm('Are you sure you want to clear the document?')) {
        clearDocument();
        toast.success('Document cleared');
      }
    }
  };

  const handleSave = () => {
    const success = saveDraft();
    if (success) {
      toast.success('Document saved');
    } else {
      toast.error('Failed to save document');
    }
  };

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen();
    } else {
      document.exitFullscreen();
    }
  };

  const currentLanguage = LANGUAGES.find((l) => l.code === selectedLanguage);

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#e8f0f8] via-white to-[#e8f0f8] dark:from-[#0a1628] dark:via-[#111d35] dark:to-[#0a1628] transition-colors duration-300">
      <Toaster
        position="top-right"
        toastOptions={{
          duration: 3000,
          style: {
            background: isDark ? '#1a2d4d' : '#ffffff',
            color: isDark ? '#e8f0f8' : '#0a1628',
            border: `1px solid ${isDark ? '#2a4a72' : '#c0d4e8'}`,
            fontFamily: 'Inter, system-ui, sans-serif',
          },
        }}
      />

      {/* Header */}
      <header className="sticky top-0 z-50 bg-[#111d35] dark:bg-[#0a1628] border-b-2 border-[#c5a550] shadow-lg">
        <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16 sm:h-18">
            {/* Logo & Title */}
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 sm:w-12 sm:h-12 bg-[#1e3a5f] rounded-lg flex items-center justify-center border-2 border-[#c5a550] shadow-md flex-shrink-0">
                <Shield className="w-6 h-6 sm:w-7 sm:h-7 text-[#c5a550]" />
              </div>
              <div className="min-w-0">
                <h1 className="text-sm sm:text-lg font-bold text-white tracking-wide uppercase">
                  Police Voice Writer
                </h1>
                <p className="text-[10px] sm:text-[11px] text-[#8aa8cc] tracking-wider uppercase hidden sm:block">
                  Rajarampuri Police Station
                </p>
              </div>
            </div>

            {/* Right Actions */}
            <div className="flex items-center gap-2">
              {/* Language Selector */}
              <div className="relative" ref={languageDropdownRef}>
                <button
                  onClick={() => setShowLanguageDropdown(!showLanguageDropdown)}
                  className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#1a2d4d] hover:bg-[#2a4a72] border border-[#2a4a72] transition-colors"
                >
                  <Languages className="w-4 h-4 text-[#8aa8cc]" />
                  <span className="text-xs font-medium text-[#c0d4e8] hidden sm:inline">
                    {currentLanguage?.flag} {currentLanguage?.name.split(' ')[0]}
                  </span>
                  <span className="text-sm sm:hidden">{currentLanguage?.flag}</span>
                </button>

                {showLanguageDropdown && (
                  <div className="absolute right-0 mt-2 w-52 bg-white dark:bg-[#1a2d4d] rounded-lg shadow-2xl border border-[#c0d4e8] dark:border-[#2a4a72] py-1 z-50">
                    {LANGUAGES.map((lang) => (
                      <button
                        key={lang.code}
                        onClick={() => {
                          setSelectedLanguage(lang.code);
                          setShowLanguageDropdown(false);
                          toast.success(`Language changed to ${lang.name}`);
                        }}
                        className={cn(
                          'w-full px-4 py-2.5 text-left flex items-center gap-3 transition-colors',
                          selectedLanguage === lang.code
                            ? 'bg-[#e8f0f8] dark:bg-[#1e3a5f] text-[#1e3a5f] dark:text-[#c0d4e8]'
                            : 'hover:bg-[#e8f0f8] dark:hover:bg-[#1a2d4d] text-[#111d35] dark:text-[#c0d4e8]'
                        )}
                      >
                        <span className="text-lg">{lang.flag}</span>
                        <span className="text-sm font-medium">{lang.name}</span>
                        {selectedLanguage === lang.code && (
                          <Check className="w-4 h-4 ml-auto text-[#1e3a5f] dark:text-[#c5a550]" />
                        )}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Dark Mode Toggle */}
              <button
                onClick={toggleDarkMode}
                className="p-2 rounded-lg bg-[#1a2d4d] hover:bg-[#2a4a72] border border-[#2a4a72] transition-colors"
                title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
              >
                {isDark ? (
                  <Sun className="w-5 h-5 text-[#c5a550]" />
                ) : (
                  <Moon className="w-5 h-5 text-[#8aa8cc]" />
                )}
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-6">
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-4 sm:gap-6">
          {/* Left Sidebar */}
          <div className="lg:col-span-1 space-y-4">
            {/* Recording Controls */}
            <div className="bg-white dark:bg-[#111d35] rounded-xl shadow-lg border border-[#c0d4e8] dark:border-[#1e3a5f] p-5">
              <h2 className="text-sm font-bold text-[#111d35] dark:text-[#c0d4e8] mb-4 flex items-center gap-2 uppercase tracking-wider">
                <Mic className="w-4 h-4 text-[#1e3a5f] dark:text-[#c5a550]" />
                Voice Controls
              </h2>

              {/* Microphone Button */}
              <div className="flex justify-center mb-5">
                <button
                  onClick={
                    isRecording
                      ? isPaused
                        ? handleResumeRecording
                        : handlePauseRecording
                      : handleStartRecording
                  }
                  disabled={!isSupported}
                  className={cn(
                    'relative w-24 h-24 rounded-full flex items-center justify-center transition-all duration-300 border-4',
                    isRecording && !isPaused
                      ? 'bg-[#b91c1c] hover:bg-[#991b1b] border-[#ef4444] mic-recording'
                      : 'bg-[#1e3a5f] hover:bg-[#2a4a72] border-[#c5a550]',
                    !isSupported && 'bg-[#94a3b8] border-[#cbd5e1] cursor-not-allowed'
                  )}
                >
                  {isRecording && !isPaused && (
                    <>
                      <span className="absolute inset-0 rounded-full bg-[#b91c1c] animate-ping opacity-75" />
                      <span className="absolute inset-0 rounded-full bg-[#b91c1c] animate-pulse opacity-50" />
                    </>
                  )}
                  {isRecording ? (
                    isPaused ? (
                      <Play className="w-10 h-10 text-white relative z-10" />
                    ) : (
                      <Square className="w-10 h-10 text-white relative z-10" />
                    )
                  ) : (
                    <Mic className="w-10 h-10 text-white" />
                  )}
                </button>
              </div>

              {/* Recording Status */}
              <div className="text-center mb-4">
                {isRecording ? (
                  <div className="flex items-center justify-center gap-2">
                    <span className={cn(
                      'w-2.5 h-2.5 rounded-full',
                      isPaused ? 'bg-amber-500' : 'bg-[#b91c1c] animate-pulse'
                    )} />
                    <span className="text-sm font-semibold text-[#b91c1c] dark:text-[#ef4444] uppercase tracking-wide">
                      {isPaused ? 'Paused' : 'Recording'}
                    </span>
                  </div>
                ) : (
                  <p className="text-xs text-[#5a80b0] dark:text-[#5a80b0] uppercase tracking-wider font-medium">
                    {isSupported ? 'Ready to record' : 'Not supported'}
                  </p>
                )}
              </div>

              {/* Error */}
              {error && (
                <div className="bg-red-50 dark:bg-red-900/20 border border-red-300 dark:border-red-800 rounded-lg p-3 mb-4">
                  <div className="flex items-start gap-2">
                    <AlertCircle className="w-5 h-5 text-[#b91c1c] flex-shrink-0 mt-0.5" />
                    <p className="text-sm text-[#b91c1c] dark:text-red-400">{error}</p>
                  </div>
                  <button
                    onClick={clearError}
                    className="mt-2 text-xs text-[#b91c1c] hover:underline font-medium"
                  >
                    Dismiss
                  </button>
                </div>
              )}

              {/* Control Buttons */}
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={handleStartRecording}
                  disabled={isRecording || !isSupported}
                  className="flex items-center justify-center gap-2 px-3 py-2.5 bg-[#1e3a5f] hover:bg-[#2a4a72] disabled:bg-[#94a3b8] text-white rounded-lg text-xs font-bold uppercase tracking-wider transition-colors border border-[#2a4a72]"
                >
                  <Play className="w-3.5 h-3.5" />
                  Start
                </button>
                <button
                  onClick={handleStopRecording}
                  disabled={!isRecording || !isSupported}
                  className="flex items-center justify-center gap-2 px-3 py-2.5 bg-[#b91c1c] hover:bg-[#991b1b] disabled:bg-[#94a3b8] text-white rounded-lg text-xs font-bold uppercase tracking-wider transition-colors border border-[#dc2626]"
                >
                  <Square className="w-3.5 h-3.5" />
                  Stop
                </button>
              </div>
            </div>

            {/* Document Info */}
            <div className="bg-white dark:bg-[#111d35] rounded-xl shadow-lg border border-[#c0d4e8] dark:border-[#1e3a5f] p-5">
              <h2 className="text-sm font-bold text-[#111d35] dark:text-[#c0d4e8] mb-4 flex items-center gap-2 uppercase tracking-wider">
                <Save className="w-4 h-4 text-[#1e3a5f] dark:text-[#c5a550]" />
                Document Info
              </h2>
              <div className="space-y-3">
                <div className="flex justify-between items-center py-1.5 border-b border-[#e8f0f8] dark:border-[#1e3a5f]">
                  <span className="text-xs text-[#5a80b0] dark:text-[#5a80b0] uppercase tracking-wider font-medium">
                    Words
                  </span>
                  <span className="text-base font-bold text-[#111d35] dark:text-[#c0d4e8]">
                    {editorState.wordCount}
                  </span>
                </div>
                <div className="flex justify-between items-center py-1.5 border-b border-[#e8f0f8] dark:border-[#1e3a5f]">
                  <span className="text-xs text-[#5a80b0] dark:text-[#5a80b0] uppercase tracking-wider font-medium">
                    Characters
                  </span>
                  <span className="text-base font-bold text-[#111d35] dark:text-[#c0d4e8]">
                    {editorState.charCount}
                  </span>
                </div>
                <div className="flex justify-between items-center py-1.5">
                  <span className="text-xs text-[#5a80b0] dark:text-[#5a80b0] uppercase tracking-wider font-medium">
                    Last Saved
                  </span>
                  <span className="text-xs text-[#111d35] dark:text-[#8aa8cc] font-medium">
                    {editorState.lastSaved
                      ? editorState.lastSaved.toLocaleTimeString()
                      : 'Not saved'}
                  </span>
                </div>
                {isDirty && (
                  <div className="flex items-center gap-2 text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-900/20 rounded-lg px-3 py-2">
                    <Save className="w-3.5 h-3.5" />
                    <span className="text-xs font-semibold uppercase tracking-wider">Unsaved changes</span>
                  </div>
                )}
              </div>
            </div>

            {/* Keyboard Shortcuts */}
            <div className="bg-white dark:bg-[#111d35] rounded-xl shadow-lg border border-[#c0d4e8] dark:border-[#1e3a5f] p-5">
              <h2 className="text-sm font-bold text-[#111d35] dark:text-[#c0d4e8] mb-3 flex items-center gap-2 uppercase tracking-wider">
                <span className="text-[#c5a550] text-lg">&#x2328;</span>
                Voice Commands
              </h2>
              <div className="space-y-2 text-xs">
                {[
                  { cmd: 'New line / नई लाइन', desc: 'Line break' },
                  { cmd: 'New paragraph', desc: 'Paragraph break' },
                  { cmd: 'Full stop / पूर्ण विराम', desc: 'Period (.)' },
                  { cmd: 'Question mark', desc: 'Question (?)' },
                  { cmd: 'Comma / अल्पविराम', desc: 'Comma (,)' },
                ].map(({ cmd, desc }) => (
                  <div key={cmd} className="flex justify-between items-center py-1 border-b border-[#e8f0f8] dark:border-[#1e3a5f] last:border-0">
                    <code className="text-[#1e3a5f] dark:text-[#c5a550] font-mono font-semibold">
                      {cmd}
                    </code>
                    <span className="text-[#5a80b0] dark:text-[#5a80b0]">{desc}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Main Editor Area */}
          <div className="lg:col-span-3">
            {/* Editor Toolbar */}
            <div className="bg-white dark:bg-[#111d35] rounded-t-xl shadow-lg border border-[#c0d4e8] dark:border-[#1e3a5f] border-b-2 border-b-[#c5a550] px-3 py-2 flex flex-wrap items-center gap-1 sm:gap-1.5">
              {/* Undo/Redo */}
              <button onClick={undo} className="p-2 hover:bg-[#e8f0f8] dark:hover:bg-[#1a2d4d] rounded-lg transition-colors" title="Undo">
                <Undo2 className="w-4 h-4 text-[#1e3a5f] dark:text-[#8aa8cc]" />
              </button>
              <button onClick={redo} className="p-2 hover:bg-[#e8f0f8] dark:hover:bg-[#1a2d4d] rounded-lg transition-colors" title="Redo">
                <Redo2 className="w-4 h-4 text-[#1e3a5f] dark:text-[#8aa8cc]" />
              </button>

              <div className="w-px h-5 bg-[#c0d4e8] dark:bg-[#1e3a5f]" />

              <button onClick={handleCopy} className="p-2 hover:bg-[#e8f0f8] dark:hover:bg-[#1a2d4d] rounded-lg transition-colors" title="Copy">
                <Copy className="w-4 h-4 text-[#1e3a5f] dark:text-[#8aa8cc]" />
              </button>
              <button onClick={handleClear} className="p-2 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors" title="Clear">
                <Trash2 className="w-4 h-4 text-[#b91c1c]" />
              </button>

              <div className="w-px h-5 bg-[#c0d4e8] dark:bg-[#1e3a5f]" />

              <button
                onClick={() => setShowSearch(!showSearch)}
                className={cn(
                  'p-2 rounded-lg transition-colors',
                  showSearch
                    ? 'bg-[#e8f0f8] dark:bg-[#1e3a5f]'
                    : 'hover:bg-[#e8f0f8] dark:hover:bg-[#1a2d4d]'
                )}
                title="Search & Replace"
              >
                <Search className="w-4 h-4 text-[#1e3a5f] dark:text-[#8aa8cc]" />
              </button>
              <button onClick={handleSave} className="p-2 hover:bg-[#e8f0f8] dark:hover:bg-[#1a2d4d] rounded-lg transition-colors" title="Save">
                <Save className="w-4 h-4 text-[#1e3a5f] dark:text-[#8aa8cc]" />
              </button>
              <button onClick={toggleFullscreen} className="p-2 hover:bg-[#e8f0f8] dark:hover:bg-[#1a2d4d] rounded-lg transition-colors" title={isFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}>
                {isFullscreen ? (
                  <Minimize2 className="w-4 h-4 text-[#1e3a5f] dark:text-[#8aa8cc]" />
                ) : (
                  <Maximize2 className="w-4 h-4 text-[#1e3a5f] dark:text-[#8aa8cc]" />
                )}
              </button>

              <div className="flex-1" />

              {/* Export Buttons */}
              <button onClick={handlePrint} className="flex items-center gap-1.5 px-3 py-2 hover:bg-[#e8f0f8] dark:hover:bg-[#1a2d4d] rounded-lg transition-colors" title="Print">
                <Printer className="w-4 h-4 text-[#1e3a5f] dark:text-[#8aa8cc]" />
                <span className="text-xs font-semibold hidden md:inline text-[#111d35] dark:text-[#c0d4e8]">Print</span>
              </button>
              <button onClick={handleExportPdf} className="flex items-center gap-1.5 px-3 py-2 bg-[#b91c1c] hover:bg-[#991b1b] text-white rounded-lg transition-colors" title="Export PDF">
                <Download className="w-4 h-4" />
                <span className="text-xs font-semibold hidden md:inline">PDF</span>
              </button>
              <button onClick={handleExportTxt} className="flex items-center gap-1.5 px-3 py-2 bg-[#1e3a5f] hover:bg-[#2a4a72] text-white rounded-lg transition-colors" title="Export TXT">
                <Download className="w-4 h-4" />
                <span className="text-xs font-semibold hidden md:inline">TXT</span>
              </button>
              <button onClick={handleExportDocx} className="flex items-center gap-1.5 px-3 py-2 bg-[#111d35] hover:bg-[#1a2d4d] dark:bg-[#1e3a5f] dark:hover:bg-[#2a4a72] text-white rounded-lg transition-colors" title="Export DOCX">
                <Download className="w-4 h-4" />
                <span className="text-xs font-semibold hidden md:inline">DOC</span>
              </button>
            </div>

            {/* Search & Replace */}
            {showSearch && (
              <div className="bg-[#f0f5fa] dark:bg-[#1a2d4d] border-x border-[#c0d4e8] dark:border-[#1e3a5f] px-4 py-3">
                <div className="flex items-center gap-2 sm:gap-3 flex-col sm:flex-row">
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="Search for..."
                    className="w-full sm:flex-1 px-3 py-2 bg-white dark:bg-[#111d35] border border-[#c0d4e8] dark:border-[#1e3a5f] rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#1e3a5f] dark:focus:ring-[#c5a550] text-[#111d35] dark:text-[#c0d4e8]"
                  />
                  <input
                    type="text"
                    value={replaceTerm}
                    onChange={(e) => setReplaceTerm(e.target.value)}
                    placeholder="Replace with..."
                    className="w-full sm:flex-1 px-3 py-2 bg-white dark:bg-[#111d35] border border-[#c0d4e8] dark:border-[#1e3a5f] rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#1e3a5f] dark:focus:ring-[#c5a550] text-[#111d35] dark:text-[#c0d4e8]"
                  />
                  <div className="flex items-center gap-2 w-full sm:w-auto">
                    <button onClick={handleSearchAndReplace} className="flex-1 sm:flex-none px-4 py-2 bg-[#1e3a5f] hover:bg-[#2a4a72] text-white rounded-lg text-sm font-semibold transition-colors">
                      Replace All
                    </button>
                    <button onClick={() => { setShowSearch(false); setSearchTerm(''); setReplaceTerm(''); }} className="p-2 hover:bg-[#c0d4e8] dark:hover:bg-[#2a4a72] rounded-lg transition-colors">
                      <X className="w-5 h-5 text-[#111d35] dark:text-[#c0d4e8]" />
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Editor */}
            <div className="bg-white dark:bg-[#111d35] rounded-b-xl shadow-lg border border-[#c0d4e8] dark:border-[#1e3a5f] border-t-0 p-4 sm:p-6 overflow-auto">
              <textarea
                ref={editorRef}
                value={editorState.content}
                onChange={(e) => {
                  pendingCursorRef.current = null;
                  interimRef.current = '';
                  baseContentRef.current = e.currentTarget.value;
                  setContent(e.currentTarget.value);
                }}
                spellCheck={false}
                className={cn(
                  'block w-full mx-auto min-h-[600px] sm:min-h-[800px] lg:min-h-[1123px] bg-white text-[#111d35]',
                  'p-4 sm:p-6 lg:p-[40px]',
                  'shadow-inner resize-none overflow-hidden',
                  'focus:outline-none focus:ring-2 focus:ring-[#c5a550]/30',
                  'border border-[#c0d4e8]'
                )}
                style={{
                  fontFamily: "'Mukta', 'Times New Roman', Times, serif",
                  fontSize: 'clamp(10pt, 2.5vw, 12pt)',
                  lineHeight: '1.5',
                  maxWidth: 'min(794px, 100%)',
                }}
                placeholder="Start typing or click the microphone to begin dictation..."
              />
            </div>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="mt-8 bg-[#111d35] dark:bg-[#0a1628] border-t-2 border-[#c5a550]">
        <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 py-5">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Shield className="w-4 h-4 text-[#c5a550]" />
              <p className="text-xs font-semibold text-[#8aa8cc] uppercase tracking-wider">
                Police Voice Writer
              </p>
            </div>
            <p className="text-[11px] text-[#5a80b0]">
              Professional Document System for Law Enforcement & Government Offices
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default App;
