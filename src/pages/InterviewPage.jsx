import { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router';
import useInterviewStore from '../stores/useInterviewStore';
import useSessionsStore from '../stores/useSessionsStore';
import useSettingsStore from '../stores/useSettingsStore';
import { initGemini, streamInterview, categorizeError } from '../services/gemini';
import { buildSystemPrompt } from '../services/promptBuilder';
import { parseMetadataFromResponse, extractTagsFromText } from '../services/tagger';
import Card from '../components/ui/Card';
import Badge from '../components/ui/Badge';
import Button from '../components/ui/Button';
import Spinner from '../components/ui/Spinner';
import useVoiceInput from '../hooks/useVoiceInput';

function TypingIndicator() {
  return (
    <div className="flex items-center gap-1 px-4 py-2">
      <div className="flex gap-1">
        <span className="h-2 w-2 rounded-full bg-gray-400 animate-bounce dark:bg-gray-500" style={{ animationDelay: '0ms' }} />
        <span className="h-2 w-2 rounded-full bg-gray-400 animate-bounce dark:bg-gray-500" style={{ animationDelay: '150ms' }} />
        <span className="h-2 w-2 rounded-full bg-gray-400 animate-bounce dark:bg-gray-500" style={{ animationDelay: '300ms' }} />
      </div>
    </div>
  );
}

function AnalyzingIndicator() {
  return (
    <div className="flex items-center gap-2 px-4 py-2 text-sm text-gray-500 dark:text-gray-400">
      <Spinner size="sm" />
      <span className="animate-pulse">Analyzing your response...</span>
    </div>
  );
}

function MessageBubble({ message, onRetry, onGoBack }) {
  const isUser = message.role === 'user';
  const isError = !isUser && message.content.startsWith('__ERROR__');
  const displayContent = isError ? message.content.replace('__ERROR__', '') : message.content;

  if (isError) {
    const isRateLimit = displayContent.toLowerCase().includes('rate limit');
    const isInvalidKey = displayContent.toLowerCase().includes('api key');
    return (
      <div className="flex justify-start mb-3 animate-fade-in">
        <div className="max-w-[85%] rounded-2xl px-5 py-4 bg-red-50 text-red-700 border border-red-200 dark:bg-red-900/20 dark:text-red-300 dark:border-red-800">
          <div className="flex items-center gap-2 mb-2">
            <svg className="w-5 h-5 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L4.082 16.5c-.77.833.192 2.5 1.732 2.5z" />
            </svg>
            <p className="text-sm font-semibold">
              {isRateLimit ? 'Rate Limit Reached' : isInvalidKey ? 'Invalid API Key' : 'Connection Error'}
            </p>
          </div>
          <p className="text-sm leading-relaxed mb-3">{displayContent}</p>
          {isRateLimit && (
            <p className="text-xs text-red-500 dark:text-red-400 mb-3">
              Wait 30-60 seconds before retrying. Free-tier Gemini API has strict rate limits.
            </p>
          )}
          <div className="flex gap-2 flex-wrap">
            {onRetry && (
              <button
                onClick={onRetry}
                className="text-xs font-medium px-3 py-1.5 rounded-lg bg-red-100 hover:bg-red-200 dark:bg-red-900/40 dark:hover:bg-red-900/60 transition-colors"
              >
                Retry
              </button>
            )}
            {onGoBack && (
              <button
                onClick={onGoBack}
                className="text-xs font-medium px-3 py-1.5 rounded-lg bg-gray-100 text-gray-700 hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700 transition-colors"
              >
                Back to Setup
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={`flex ${isUser ? 'justify-end' : 'justify-start'} mb-3`}>
      <div
        className={`max-w-[80%] rounded-2xl px-4 py-3 ${
          isUser
            ? 'bg-blue-600 text-white dark:bg-blue-500'
            : 'bg-white text-gray-900 shadow-sm border border-gray-100 dark:bg-gray-800 dark:text-gray-100 dark:border-gray-700'
        }`}
      >
        <p className="whitespace-pre-wrap text-sm leading-relaxed">{displayContent}</p>
      </div>
    </div>
  );
}

function ProgressBar({ progress }) {
  const { currentQuestion, totalQuestions, completionPercent } = progress;
  const adjustedTotal = Math.max(totalQuestions, currentQuestion);
  const pct = completionPercent || Math.round((currentQuestion / adjustedTotal) * 100);

  return (
    <div className="px-4 py-3 border-b border-gray-200 dark:border-gray-700 bg-white/80 dark:bg-gray-900/80 backdrop-blur-sm">
      <div className="flex items-center justify-between mb-1.5">
        <span className="text-xs font-medium text-gray-600 dark:text-gray-400">
          Question {currentQuestion} of {adjustedTotal}
        </span>
        <span className="text-xs font-medium text-gray-600 dark:text-gray-400">{pct}%</span>
      </div>
      <div className="h-1.5 w-full rounded-full bg-gray-200 dark:bg-gray-700">
        <div
          className="h-1.5 rounded-full bg-blue-600 dark:bg-blue-500 transition-all duration-500"
          style={{ width: `${Math.min(pct, 100)}%` }}
        />
      </div>
    </div>
  );
}


export default function InterviewPage() {
  const { sessionId } = useParams();
  const navigate = useNavigate();

  const {
    session,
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
  const { apiKey, provider, model, systemPrompt: basePrompt } = useSettingsStore();

  const [inputText, setInputText] = useState('');
  const [showWrapUp, setShowWrapUp] = useState(false);
  const { isListening, isTranscribing, startListening, stopListening, isSupported: voiceSupported, error: voiceError } = useVoiceInput();

  const messagesEndRef = useRef(null);
  const chatContainerRef = useRef(null);
  const initRef = useRef(false);
  const streamAbortRef = useRef(false);

  // Auto-scroll to bottom
  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [session?.messages?.length, isStreaming, isAnalyzing, scrollToBottom]);

  // Also scroll during streaming content updates
  useEffect(() => {
    if (isStreaming) {
      scrollToBottom();
    }
  }, [session?.messages, isStreaming, scrollToBottom]);

  // Redirect if no matching session
  useEffect(() => {
    if (!session || session.id !== sessionId) {
      navigate('/', { replace: true });
    }
  }, [session, sessionId, navigate]);

  const sendAiMessage = useCallback(async () => {
    if (!session) return;

    // Remove previous error message if retrying
    const currentMsgs = useInterviewStore.getState().session?.messages || [];
    const lastMsg = currentMsgs[currentMsgs.length - 1];
    if (lastMsg && lastMsg.role === 'ai' && lastMsg.content.startsWith('__ERROR__')) {
      removeLastMessage();
    }

    setStreaming(true);
    setShowWrapUp(false);

    // Add placeholder AI message
    addMessage({ role: 'ai', content: '' });

    const fullSystemPrompt = buildSystemPrompt({
      basePrompt,
      interviewType: session.config.interviewType,
      depth: session.config.depth,
      researchGoal: session.config.researchGoal,
      product: session.config.product,
      competitors: session.config.competitors,
      persona: session.config.persona,
      language: session.config.language,
    });

    let accumulated = '';

    try {
      const currentMessages = useInterviewStore.getState().session?.messages || [];
      // Pass all messages except the empty placeholder
      let messagesToSend = currentMessages.slice(0, -1).filter((m) => m.content.trim() && !m.content.startsWith('__ERROR__'));

      // For the opening question, send a starter prompt so Gemini has context
      if (messagesToSend.length === 0) {
        messagesToSend = [
          {
            role: 'user',
            content: `Please begin the interview. My research goal is: "${session.config.researchGoal}".${session.config.product ? ` The product we're researching is: ${session.config.product}.` : ''}${session.config.competitors ? ` Key competitors include: ${session.config.competitors}.` : ''}${session.config.persona ? ` The target participant is: ${session.config.persona}.` : ''} Start with a warm, friendly opening and your first question.`,
          },
        ];
      }

      for await (const chunk of streamInterview(messagesToSend, fullSystemPrompt, session.config.model || model)) {
        if (streamAbortRef.current) break;
        accumulated += chunk;
        // Only show content up to (but not including) the ---JSON--- separator during streaming.
        // Also trim any trailing partial separator like "-", "--", "---J", etc.
        const sepIdx = accumulated.indexOf('---JSON---');
        let displayText;
        if (sepIdx !== -1) {
          displayText = accumulated.substring(0, sepIdx).trimEnd();
        } else {
          // Strip any trailing partial match of "---JSON---"
          displayText = accumulated.replace(/-{1,3}(J(S(O(N(-{1,3})?)?)?)?)?$/, '');
        }
        updateLastAiMessage(displayText);
      }

      setStreaming(false);
      setAnalyzing(true);

      // Brief analyzing pause
      await new Promise((r) => setTimeout(r, 500));

      const { cleanText, metadata } = parseMetadataFromResponse(accumulated);

      // Update message to cleaned version (without JSON block)
      updateLastAiMessage(cleanText);

      if (metadata) {
        // Update progress
        if (metadata.questionNumber || metadata.completionPercent) {
          setProgress({
            currentQuestion: metadata.questionNumber || session.progress.currentQuestion + 1,
            completionPercent: metadata.completionPercent || 0,
          });
        }

        // Tags describe the user's previous answer — apply them to the last user message
        const currentState = useInterviewStore.getState().session;
        if (metadata.tags && metadata.tags.length > 0) {
          const lastUserMsg = [...(currentState?.messages || [])].reverse().find((m) => m.role === 'user');
          if (lastUserMsg) {
            setMessageTags(lastUserMsg.id, metadata.tags);
          }
        }

        // Auto-add notes (attached to session, not to a specific message)
        if (metadata.keyQuote) {
          addNote({ type: 'quote', text: metadata.keyQuote });
        }
        if (metadata.observation) {
          addNote({ type: 'observation', text: metadata.observation });
        }
        if (metadata.insight) {
          addNote({ type: 'insight', text: metadata.insight });
        }

        // Check if AI suggests wrapping up
        if (metadata.suggestWrapUp) {
          setShowWrapUp(true);
        }
      }

      setAnalyzing(false);

      // Auto-save session periodically
      const latestSession = useInterviewStore.getState().session;
      if (latestSession) {
        saveSession(latestSession);
      }
    } catch (error) {
      setStreaming(false);
      setAnalyzing(false);

      const categorized = categorizeError(error);
      updateLastAiMessage(`__ERROR__${categorized.message}`);
    }
  }, [session, basePrompt, addMessage, removeLastMessage, updateLastAiMessage, setStreaming, setAnalyzing, setProgress, setMessageTags, addNote, saveSession]);

  // Initialize on mount
  useEffect(() => {
    if (initRef.current || !session || session.id !== sessionId) return;
    initRef.current = true;

    if (!apiKey) {
      navigate('/', { replace: true });
      return;
    }

    initGemini(apiKey, provider);

    // If no messages yet, kick off the opening message
    if (session.messages.length === 0) {
      sendAiMessage();
    }
  }, [session, sessionId, apiKey, navigate, sendAiMessage]);

  const handleSendMessage = useCallback(
    (text) => {
      if (!text.trim() || isStreaming || isAnalyzing) return;

      // Stop voice input if still listening
      if (isListening) stopListening();

      // Remove any trailing error message before adding user message
      const currentMsgs = useInterviewStore.getState().session?.messages || [];
      const lastMsg = currentMsgs[currentMsgs.length - 1];
      if (lastMsg && lastMsg.role === 'ai' && lastMsg.content.startsWith('__ERROR__')) {
        removeLastMessage();
      }

      const trimmed = text.trim();
      addMessage({ role: 'user', content: trimmed });

      // Extract tags from user text
      const localTags = extractTagsFromText(trimmed);
      if (localTags.length > 0) {
        // We need to wait briefly for the message to be added, then tag it
        setTimeout(() => {
          const currentState = useInterviewStore.getState().session;
          if (currentState) {
            const lastUserMsg = [...currentState.messages].reverse().find((m) => m.role === 'user');
            if (lastUserMsg) {
              setMessageTags(lastUserMsg.id, localTags);
            }
          }
        }, 0);
      }

      setInputText('');
      sendAiMessage();
    },
    [isStreaming, isAnalyzing, isListening, stopListening, addMessage, removeLastMessage, setMessageTags, sendAiMessage]
  );

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage(inputText);
    }
  };

  const handleWrapUp = useCallback(() => {
    setStatus('completed');
    const latestSession = useInterviewStore.getState().session;
    if (latestSession) {
      saveSession(latestSession);
    }
    navigate(`/summary/${sessionId}`);
  }, [setStatus, saveSession, sessionId, navigate]);

  // Don't render if redirecting
  if (!session || session.id !== sessionId) {
    return null;
  }

  const messages = session.messages || [];
  const progress = session.progress || { currentQuestion: 0, totalQuestions: 12, completionPercent: 0 };
  const hasError = messages.length > 0 && messages[messages.length - 1]?.content?.startsWith('__ERROR__');
  const disabled = isStreaming || isAnalyzing;

  return (
    <div className="flex flex-1 min-h-0 bg-gray-50 dark:bg-gray-950">
      {/* Chat Area */}
      <div className="flex flex-1 flex-col min-h-0 min-w-0">
        {/* Progress Bar */}
        <ProgressBar progress={progress} />

        {/* Wrap-up prompt from AI */}
        {showWrapUp && !isStreaming && (
          <div className="flex items-center justify-between gap-3 px-4 py-2 bg-amber-50 dark:bg-amber-900/20 border-b border-amber-100 dark:border-amber-900/30">
            <span className="text-[13px] text-amber-700 dark:text-amber-300">
              The AI suggests wrapping up.
            </span>
            <div className="flex gap-2 flex-shrink-0">
              <button onClick={() => setShowWrapUp(false)} className="text-xs text-amber-600 dark:text-amber-400 hover:underline">
                Continue
              </button>
              <button onClick={handleWrapUp} className="text-xs font-medium text-white bg-amber-600 hover:bg-amber-700 px-3 py-1 rounded-lg transition-colors">
                End &amp; View Summary
              </button>
            </div>
          </div>
        )}

        {/* Messages */}
        <div ref={chatContainerRef} className="flex-1 overflow-y-auto px-4 py-4">
          <div className="max-w-3xl mx-auto space-y-1">
            {messages.map((msg) => (
              <MessageBubble
                key={msg.id}
                message={msg}
                onRetry={msg.content.startsWith('__ERROR__') ? () => sendAiMessage() : undefined}
                onGoBack={msg.content.startsWith('__ERROR__') ? () => navigate('/') : undefined}
              />
            ))}

            {isStreaming && messages[messages.length - 1]?.content === '' && (
              <div className="flex justify-start mb-3">
                <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700">
                  <TypingIndicator />
                </div>
              </div>
            )}

            {isAnalyzing && <AnalyzingIndicator />}

            <div ref={messagesEndRef} />
          </div>
        </div>

        {/* Input Area */}
        <div className="border-t border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 px-4 py-3">
          <div className="max-w-3xl mx-auto">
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
                  onKeyDown={handleKeyDown}
                  placeholder={
                    disabled
                      ? 'Waiting for response...'
                      : hasError
                      ? 'Click Retry or Back to Setup above'
                      : isListening
                      ? 'Recording... click mic to stop'
                      : isTranscribing
                      ? 'Transcribing audio...'
                      : 'Type your response...'
                  }
                  disabled={disabled || hasError || isListening || isTranscribing}
                  className={`w-full rounded-xl border bg-gray-50 dark:bg-gray-800 px-4 py-3 pr-12 text-sm text-gray-900 dark:text-gray-100 placeholder-gray-400 dark:placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent disabled:opacity-50 disabled:cursor-not-allowed transition-colors ${
                    isListening
                      ? 'border-red-400 ring-2 ring-red-200 dark:ring-red-900/40'
                      : isTranscribing
                      ? 'border-blue-400 ring-2 ring-blue-200 dark:ring-blue-900/40'
                      : 'border-gray-300 dark:border-gray-600'
                  }`}
                />
                {voiceSupported && (
                  <button
                    className={`absolute right-3 top-1/2 -translate-y-1/2 disabled:opacity-30 transition-colors ${
                      isListening
                        ? 'text-red-500'
                        : isTranscribing
                        ? 'text-blue-500'
                        : 'text-gray-400 hover:text-gray-600 dark:hover:text-gray-300'
                    }`}
                    disabled={disabled || hasError || isTranscribing}
                    title={isListening ? 'Stop recording' : isTranscribing ? 'Transcribing...' : 'Start voice input'}
                    type="button"
                    onClick={() => {
                      if (isListening) {
                        stopListening();
                      } else {
                        startListening((text) => setInputText(text), inputText);
                      }
                    }}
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
                onClick={() => handleSendMessage(inputText)}
                disabled={disabled || hasError || !inputText.trim()}
                className="rounded-xl px-4 py-3 bg-primary-600 hover:bg-primary-700 text-white disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              >
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
                </svg>
              </button>
            </div>
            {/* Always-visible End Interview */}
            {messages.length >= 2 && !hasError && (
              <div className="flex justify-center mt-2">
                <button
                  onClick={handleWrapUp}
                  disabled={disabled}
                  className="text-[12px] text-surface-400 dark:text-surface-500 hover:text-red-500 dark:hover:text-red-400 disabled:opacity-40 transition-colors"
                >
                  End interview
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

    </div>
  );
}
