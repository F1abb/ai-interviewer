import { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router';
import useInterviewStore from '../stores/useInterviewStore';
import useSessionsStore from '../stores/useSessionsStore';
import useSettingsStore from '../stores/useSettingsStore';
import { initGemini, streamInterview, categorizeError } from '../services/gemini';
import { buildSystemPrompt } from '../services/promptBuilder';
import { parseMetadataFromResponse, extractTagsFromText } from '../services/tagger';
import useVoiceInput from '../hooks/useVoiceInput';
import { LANGUAGES, isRtl } from '../utils/constants';
import { t } from '../utils/translations';

/**
 * Dedicated participant page.
 *
 * Flow:
 *  1. Language selection (with brief consent/info screen)
 *  2. Interview chat (clean UI, no researcher controls)
 *
 * Reads session config from the researcher-created session in useSessionsStore
 * or useInterviewStore (same browser — no backend sharing in this build).
 */
export default function ParticipantPage() {
  const { sessionId } = useParams();
  const navigate = useNavigate();

  const sessionsStore = useSessionsStore();
  const activeSession = useInterviewStore((s) => s.session);
  const { apiKey, provider, model, systemPrompt: basePrompt } = useSettingsStore();

  // Find the session — check active first, then completed archive
  const session =
    activeSession?.id === sessionId
      ? activeSession
      : sessionsStore.getSession(sessionId);

  const [step, setStep] = useState('language'); // 'language' | 'consent' | 'interview'
  const [selectedLanguage, setSelectedLanguage] = useState('en');

  // Apply dir to <html> so scrollbars and native widgets follow the writing direction
  useEffect(() => {
    const dir = isRtl(selectedLanguage) ? 'rtl' : 'ltr';
    document.documentElement.dir = dir;
    return () => {
      document.documentElement.dir = 'ltr';
    };
  }, [selectedLanguage]);

  if (!session) {
    return (
      <div dir={isRtl(selectedLanguage) ? 'rtl' : 'ltr'} className="min-h-screen flex items-center justify-center bg-white dark:bg-surface-950 p-6">
        <div className="max-w-md text-center">
          <h1 className="text-xl font-semibold text-surface-900 dark:text-white">
            {t(selectedLanguage, 'notFoundTitle')}
          </h1>
          <p className="mt-2 text-sm text-surface-500 dark:text-surface-400">
            {t(selectedLanguage, 'notFoundBody')}
          </p>
        </div>
      </div>
    );
  }

  if (step === 'language') {
    return (
      <LanguageSelect
        session={session}
        selectedLanguage={selectedLanguage}
        setSelectedLanguage={setSelectedLanguage}
        onContinue={() => setStep('consent')}
      />
    );
  }

  if (step === 'consent') {
    return (
      <ConsentScreen
        language={selectedLanguage}
        onStart={() => setStep('interview')}
        onBack={() => setStep('language')}
      />
    );
  }

  return (
    <InterviewChat
      session={session}
      language={selectedLanguage}
      setLanguage={setSelectedLanguage}
      apiKey={apiKey}
      provider={provider}
      model={model}
      basePrompt={basePrompt}
    />
  );
}

/* ─────────────────────────────────────────── */

function LanguageSelect({ selectedLanguage, setSelectedLanguage, onContinue }) {
  const rtl = isRtl(selectedLanguage);
  return (
    <div dir={rtl ? 'rtl' : 'ltr'} className="min-h-screen flex items-center justify-center bg-white dark:bg-surface-950 p-6">
      <div className="w-full max-w-md">
        <div className="flex items-center justify-center gap-2.5 mb-10" dir="ltr">
          <span className="w-9 h-9 rounded-xl bg-primary-600 flex items-center justify-center">
            <svg className="w-5 h-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
            </svg>
          </span>
          <span className="text-lg font-semibold tracking-tight text-surface-900 dark:text-white">
            Insightful
          </span>
        </div>

        <div className="text-center mb-8">
          <h1 className="text-2xl font-semibold text-surface-900 dark:text-white tracking-tight">
            {t(selectedLanguage, 'chooseLanguage')}
          </h1>
          <p className="mt-2 text-sm text-surface-500 dark:text-surface-400">
            {t(selectedLanguage, 'chooseLanguageSubtitle')}
          </p>
        </div>

        <div className="space-y-2 mb-6">
          {LANGUAGES.map((lang) => (
            <button
              key={lang.code}
              onClick={() => setSelectedLanguage(lang.code)}
              dir={isRtl(lang.code) ? 'rtl' : 'ltr'}
              className={`w-full flex items-center justify-between px-4 py-3 rounded-xl border transition-all text-sm ${
                selectedLanguage === lang.code
                  ? 'border-primary-500 bg-primary-50 text-primary-700 dark:bg-primary-900/15 dark:border-primary-400 dark:text-primary-300 ring-1 ring-primary-500/20'
                  : 'border-surface-200 dark:border-surface-700 text-surface-700 dark:text-surface-300 hover:border-surface-300 dark:hover:border-surface-600'
              }`}
            >
              <span className="font-medium">{lang.native || lang.label}</span>
              <span className="text-[11px] text-surface-400">{lang.label}</span>
            </button>
          ))}
        </div>

        <button
          onClick={onContinue}
          className="w-full py-3 rounded-xl bg-primary-600 hover:bg-primary-700 text-white font-medium text-sm transition-colors"
        >
          {t(selectedLanguage, 'continue')}
        </button>
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────── */

function ConsentScreen({ language, onStart, onBack }) {
  const rtl = isRtl(language);
  const langLabel = LANGUAGES.find((l) => l.code === language)?.label || 'English';

  return (
    <div dir={rtl ? 'rtl' : 'ltr'} className="min-h-screen flex items-center justify-center bg-white dark:bg-surface-950 p-6">
      <div className="w-full max-w-md">
        <div className="flex items-center justify-center gap-2.5 mb-10" dir="ltr">
          <span className="w-9 h-9 rounded-xl bg-primary-600 flex items-center justify-center">
            <svg className="w-5 h-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
            </svg>
          </span>
          <span className="text-lg font-semibold tracking-tight text-surface-900 dark:text-white">
            Insightful
          </span>
        </div>

        <div className="text-center mb-8">
          <h1 className="text-2xl font-semibold text-surface-900 dark:text-white tracking-tight">
            {t(language, 'beforeWeStart')}
          </h1>
          <p className="mt-2 text-sm text-surface-500 dark:text-surface-400">
            {t(language, 'consentSubtitle')}
          </p>
        </div>

        <div className="space-y-4 mb-8">
          <Point
            icon={
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
              </svg>
            }
            title={t(language, 'pointResearchTitle')}
            body={t(language, 'pointResearchBody')}
          />
          <Point
            icon={
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
              </svg>
            }
            title={t(language, 'pointUsersTitle')}
            body={t(language, 'pointUsersBody')}
          />
          <Point
            icon={
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
              </svg>
            }
            title={t(language, 'pointDataTitle')}
            body={t(language, 'pointDataBody')}
          />
        </div>

        <button
          onClick={onStart}
          className="w-full py-3 rounded-xl bg-primary-600 hover:bg-primary-700 text-white font-medium text-sm transition-colors"
        >
          {t(language, 'startInterview')}
        </button>
        <button
          onClick={onBack}
          className="w-full mt-2 py-2.5 text-[13px] text-surface-500 dark:text-surface-400 hover:text-surface-700 dark:hover:text-surface-300 transition-colors"
        >
          {rtl ? '→' : '←'} {t(language, 'changeLanguage')} ({langLabel})
        </button>
      </div>
    </div>
  );
}

function Point({ icon, title, body }) {
  return (
    <div className="flex gap-3">
      <span className="flex-shrink-0 w-7 h-7 rounded-full bg-primary-50 dark:bg-primary-900/20 text-primary-600 dark:text-primary-400 flex items-center justify-center">
        {icon}
      </span>
      <div>
        <p className="text-sm font-medium text-surface-900 dark:text-white">{title}</p>
        <p className="mt-0.5 text-[13px] text-surface-500 dark:text-surface-400">{body}</p>
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────── */

function InterviewChat({ session, language, setLanguage, apiKey, provider, model, basePrompt }) {
  const rtl = isRtl(language);
  const navigate = useNavigate();

  const {
    isStreaming,
    isAnalyzing,
    addMessage,
    removeLastMessage,
    updateLastAiMessage,
    setMessageTags,
    addNote,
    setProgress,
    setStreaming,
    setAnalyzing,
    setStatus,
  } = useInterviewStore();

  const saveSession = useSessionsStore((s) => s.saveSession);
  const initSession = useInterviewStore((s) => s.initSession);

  const [inputText, setInputText] = useState('');
  const [done, setDone] = useState(false);
  const { isListening, isTranscribing, startListening, stopListening, isSupported: voiceSupported, error: voiceError } = useVoiceInput();

  const messagesEndRef = useRef(null);
  const initRef = useRef(false);

  // Make sure the session is the active one in the store so the messaging helpers work
  useEffect(() => {
    if (initRef.current) return;
    initRef.current = true;
    const current = useInterviewStore.getState().session;
    if (!current || current.id !== session.id) {
      // Re-initialize with the archived session's config + language
      initSession({ ...session.config, id: session.id, language });
    }
    if (apiKey) initGemini(apiKey, provider);
  }, [session, language, apiKey, provider, initSession]);

  const liveSession = useInterviewStore((s) => s.session);
  const messages = liveSession?.messages || [];
  const progress = liveSession?.progress || { currentQuestion: 0, totalQuestions: session.config?.estimatedQuestions || 12, completionPercent: 0 };

  // Auto-scroll
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, isStreaming, isAnalyzing]);

  const sendAiMessage = useCallback(async () => {
    const current = useInterviewStore.getState().session;
    if (!current) return;

    // Strip any previous error
    const prevMsgs = current.messages || [];
    const prevLast = prevMsgs[prevMsgs.length - 1];
    if (prevLast && prevLast.role === 'ai' && prevLast.content.startsWith('__ERROR__')) {
      removeLastMessage();
    }

    setStreaming(true);
    addMessage({ role: 'ai', content: '' });

    const fullSystemPrompt = buildSystemPrompt({
      basePrompt,
      interviewType: session.config?.interviewType,
      depth: session.config?.depth,
      researchGoal: session.config?.researchGoal,
      product: session.config?.product,
      competitors: session.config?.competitors,
      persona: session.config?.persona,
      language,
    });

    let accumulated = '';

    try {
      const msgsNow = useInterviewStore.getState().session?.messages || [];
      let messagesToSend = msgsNow.slice(0, -1).filter((m) => m.content.trim() && !m.content.startsWith('__ERROR__'));

      if (messagesToSend.length === 0) {
        messagesToSend = [
          {
            role: 'user',
            content: `Please begin the interview. My research goal is: "${session.config?.researchGoal}".${session.config?.product ? ` The product we're researching is: ${session.config.product}.` : ''}${session.config?.competitors ? ` Key competitors: ${session.config.competitors}.` : ''}${session.config?.persona ? ` The target participant is: ${session.config.persona}.` : ''} Start with a short friendly greeting and your first question.`,
          },
        ];
      }

      for await (const chunk of streamInterview(messagesToSend, fullSystemPrompt, session.config?.model || model)) {
        accumulated += chunk;
        const sepIdx = accumulated.indexOf('---JSON---');
        let displayText;
        if (sepIdx !== -1) {
          displayText = accumulated.substring(0, sepIdx).trimEnd();
        } else {
          displayText = accumulated.replace(/-{1,3}(J(S(O(N(-{1,3})?)?)?)?)?$/, '');
        }
        updateLastAiMessage(displayText);
      }

      setStreaming(false);
      setAnalyzing(true);
      await new Promise((r) => setTimeout(r, 400));

      const { cleanText, metadata } = parseMetadataFromResponse(accumulated);
      updateLastAiMessage(cleanText);

      if (metadata) {
        if (metadata.questionNumber || metadata.completionPercent) {
          setProgress({
            currentQuestion: metadata.questionNumber || progress.currentQuestion + 1,
            completionPercent: metadata.completionPercent || 0,
          });
        }
        const st = useInterviewStore.getState().session;
        if (metadata.tags?.length) {
          const lastUserMsg = [...(st?.messages || [])].reverse().find((m) => m.role === 'user');
          if (lastUserMsg) setMessageTags(lastUserMsg.id, metadata.tags);
        }
        if (metadata.keyQuote) addNote({ type: 'quote', text: metadata.keyQuote });
        if (metadata.observation) addNote({ type: 'observation', text: metadata.observation });
        if (metadata.insight) addNote({ type: 'insight', text: metadata.insight });
      }

      setAnalyzing(false);

      const latestSession = useInterviewStore.getState().session;
      if (latestSession) saveSession(latestSession);
    } catch (error) {
      setStreaming(false);
      setAnalyzing(false);
      const categorized = categorizeError(error);
      updateLastAiMessage(`__ERROR__${categorized.message}`);
    }
  }, [session, language, basePrompt, model, addMessage, removeLastMessage, updateLastAiMessage, setStreaming, setAnalyzing, setProgress, setMessageTags, addNote, saveSession, progress.currentQuestion]);

  // Kick off the opening question
  useEffect(() => {
    const current = useInterviewStore.getState().session;
    if (current && current.messages.length === 0 && apiKey) {
      sendAiMessage();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSend = useCallback(
    (text) => {
      if (!text.trim() || isStreaming || isAnalyzing) return;
      if (isListening) stopListening();

      const current = useInterviewStore.getState().session;
      const last = current?.messages[current.messages.length - 1];
      if (last && last.role === 'ai' && last.content.startsWith('__ERROR__')) {
        removeLastMessage();
      }

      const trimmed = text.trim();
      addMessage({ role: 'user', content: trimmed });
      const localTags = extractTagsFromText(trimmed);
      if (localTags.length) {
        setTimeout(() => {
          const st = useInterviewStore.getState().session;
          const lastUser = [...(st?.messages || [])].reverse().find((m) => m.role === 'user');
          if (lastUser) setMessageTags(lastUser.id, localTags);
        }, 0);
      }
      setInputText('');
      sendAiMessage();
    },
    [isStreaming, isAnalyzing, isListening, stopListening, addMessage, removeLastMessage, setMessageTags, sendAiMessage]
  );

  const handleFinish = useCallback(() => {
    setStatus('completed');
    const latest = useInterviewStore.getState().session;
    if (latest) saveSession(latest);
    setDone(true);
  }, [setStatus, saveSession]);

  if (done) {
    return (
      <div dir={rtl ? 'rtl' : 'ltr'} className="min-h-screen flex items-center justify-center bg-white dark:bg-surface-950 p-6">
        <div className="w-full max-w-md text-center">
          <div className="w-14 h-14 mx-auto mb-5 rounded-full bg-emerald-100 dark:bg-emerald-900/30 flex items-center justify-center">
            <svg className="w-7 h-7 text-emerald-600 dark:text-emerald-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
            </svg>
          </div>
          <h1 className="text-2xl font-semibold text-surface-900 dark:text-white tracking-tight">
            {t(language, 'thankYou')}
          </h1>
          <p className="mt-2 text-sm text-surface-500 dark:text-surface-400">
            {t(language, 'thankYouSubtitle')}
          </p>
        </div>
      </div>
    );
  }

  const hasError = messages.length > 0 && messages[messages.length - 1]?.content?.startsWith('__ERROR__');
  const disabled = isStreaming || isAnalyzing;
  const pct = progress.completionPercent || Math.round((progress.currentQuestion / Math.max(progress.totalQuestions, progress.currentQuestion)) * 100);

  return (
    <div dir={rtl ? 'rtl' : 'ltr'} className="min-h-screen flex flex-col bg-white dark:bg-surface-950">
      {/* Header */}
      <header className="border-b border-surface-100 dark:border-surface-800 px-4 py-3">
        <div className="max-w-2xl mx-auto flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span className="w-6 h-6 rounded-md bg-primary-600 flex items-center justify-center flex-shrink-0">
              <svg className="w-3.5 h-3.5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
              </svg>
            </span>
            <span className="text-sm font-semibold text-surface-900 dark:text-white">{t(language, 'interview')}</span>
          </div>
          <div className="flex items-center gap-3 flex-shrink-0">
            {/* Language switcher */}
            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
              dir="ltr"
              className="text-xs bg-transparent border border-surface-200 dark:border-surface-700 rounded-lg px-2 py-1 text-surface-600 dark:text-surface-300 focus:outline-none focus:border-primary-500 cursor-pointer"
              aria-label="Change language"
            >
              {LANGUAGES.map((lang) => (
                <option key={lang.code} value={lang.code}>
                  {lang.native || lang.label}
                </option>
              ))}
            </select>
            <span className="text-xs text-surface-400 tabular-nums">{pct}%</span>
          </div>
        </div>
        <div className="max-w-2xl mx-auto mt-2 h-1 rounded-full bg-surface-100 dark:bg-surface-800">
          <div
            className="h-1 rounded-full bg-primary-600 transition-all duration-500"
            style={{ width: `${Math.min(pct, 100)}%` }}
          />
        </div>
      </header>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-4 py-6">
        <div className="max-w-2xl mx-auto space-y-3">
          {messages.map((m) => {
            const isUser = m.role === 'user';
            const isError = !isUser && m.content.startsWith('__ERROR__');
            const display = isError ? m.content.replace('__ERROR__', '') : m.content;
            if (isError) {
              return (
                <div key={m.id} className="flex justify-start">
                  <div className="max-w-[85%] rounded-2xl px-4 py-3 bg-red-50 text-red-700 border border-red-200 dark:bg-red-900/20 dark:text-red-300 dark:border-red-800">
                    <p className="text-sm">{display}</p>
                    <button
                      onClick={() => sendAiMessage()}
                      className="mt-2 text-xs font-medium px-3 py-1.5 rounded-lg bg-red-100 hover:bg-red-200 dark:bg-red-900/40 dark:hover:bg-red-900/60"
                    >
                      {t(language, 'retry')}
                    </button>
                  </div>
                </div>
              );
            }
            return (
              <div key={m.id} className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}>
                <div
                  className={`max-w-[85%] rounded-2xl px-4 py-3 ${
                    isUser
                      ? 'bg-primary-600 text-white'
                      : 'bg-surface-50 dark:bg-surface-900 text-surface-900 dark:text-surface-100 border border-surface-100 dark:border-surface-800'
                  }`}
                >
                  <p className="whitespace-pre-wrap text-sm leading-relaxed">{display}</p>
                </div>
              </div>
            );
          })}

          {isStreaming && messages[messages.length - 1]?.content === '' && (
            <div className="flex justify-start">
              <div className="bg-surface-50 dark:bg-surface-900 border border-surface-100 dark:border-surface-800 rounded-2xl px-4 py-3">
                <div className="flex gap-1">
                  <span className="h-2 w-2 rounded-full bg-surface-400 animate-bounce" style={{ animationDelay: '0ms' }} />
                  <span className="h-2 w-2 rounded-full bg-surface-400 animate-bounce" style={{ animationDelay: '150ms' }} />
                  <span className="h-2 w-2 rounded-full bg-surface-400 animate-bounce" style={{ animationDelay: '300ms' }} />
                </div>
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>
      </div>

      {/* Input */}
      <div className="border-t border-surface-100 dark:border-surface-800 px-4 py-3">
        <div className="max-w-2xl mx-auto">
          {voiceError && (
            <div className="mb-2 px-3 py-1.5 text-[12px] text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
              {voiceError}
            </div>
          )}
          <div className="flex items-end gap-2">
            <div className="flex-1 relative">
              <input
                type="text"
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    handleSend(inputText);
                  }
                }}
                placeholder={
                  disabled
                    ? t(language, 'pleaseWait')
                    : hasError
                    ? t(language, 'clickRetry')
                    : isListening
                    ? t(language, 'recording')
                    : isTranscribing
                    ? t(language, 'transcribing')
                    : t(language, 'typeAnswer')
                }
                disabled={disabled || hasError || isListening || isTranscribing}
                className={`w-full rounded-xl border bg-surface-50 dark:bg-surface-900 py-3 text-sm text-surface-900 dark:text-white placeholder-surface-400 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent disabled:opacity-60 transition-colors ${
                  rtl ? 'pr-4 pl-12 text-right' : 'pl-4 pr-12 text-left'
                } ${
                  isListening
                    ? 'border-red-400 ring-2 ring-red-200 dark:ring-red-900/40'
                    : isTranscribing
                    ? 'border-blue-400 ring-2 ring-blue-200 dark:ring-blue-900/40'
                    : 'border-surface-200 dark:border-surface-700'
                }`}
              />
              {voiceSupported && (
                <button
                  onClick={() => {
                    if (isListening) stopListening();
                    else startListening((text) => setInputText(text), inputText);
                  }}
                  disabled={disabled || hasError || isTranscribing}
                  className={`absolute ${rtl ? 'left-3' : 'right-3'} top-1/2 -translate-y-1/2 disabled:opacity-30 ${
                    isListening ? 'text-red-500' : isTranscribing ? 'text-blue-500' : 'text-surface-400 hover:text-surface-600'
                  }`}
                  title={isListening ? t(language, 'stopRecording') : t(language, 'startVoice')}
                  type="button"
                >
                  {isListening ? (
                    <span className="relative flex h-5 w-5 items-center justify-center">
                      <span className="absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75 animate-ping" />
                      <svg className="relative w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                        <path d="M12 14a3 3 0 003-3V5a3 3 0 10-6 0v6a3 3 0 003 3z" />
                        <path d="M19 11a1 1 0 10-2 0 5 5 0 01-10 0 1 1 0 10-2 0 7 7 0 006 6.93V20H8a1 1 0 100 2h8a1 1 0 100-2h-3v-2.07A7 7 0 0019 11z" />
                      </svg>
                    </span>
                  ) : isTranscribing ? (
                    <svg className="w-5 h-5 animate-spin" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                    </svg>
                  ) : (
                    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M12 14a3 3 0 003-3V5a3 3 0 10-6 0v6a3 3 0 003 3z" />
                      <path strokeLinecap="round" strokeLinejoin="round" d="M19 11a7 7 0 01-14 0M12 18v4m-4 0h8" />
                    </svg>
                  )}
                </button>
              )}
            </div>
            <button
              onClick={() => handleSend(inputText)}
              disabled={disabled || hasError || !inputText.trim()}
              className="rounded-xl px-4 py-3 bg-primary-600 hover:bg-primary-700 text-white disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
              </svg>
            </button>
          </div>
          {messages.length >= 2 && !hasError && (
            <div className="flex justify-center mt-2">
              <button
                onClick={handleFinish}
                disabled={disabled}
                className="text-[12px] text-surface-400 hover:text-surface-700 dark:hover:text-surface-300 disabled:opacity-40 transition-colors"
              >
                {t(language, 'finishInterview')}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
