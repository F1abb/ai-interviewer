import { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router';
import useInterviewStore from '../stores/useInterviewStore';
import useSessionsStore from '../stores/useSessionsStore';
import useSettingsStore from '../stores/useSettingsStore';
import { initGemini, streamInterview, categorizeError } from '../services/gemini';
import { buildSystemPrompt } from '../services/promptBuilder';
import { parseMetadataFromResponse, extractTagsFromText, mergeTags, getTagInfo, detectBias } from '../services/tagger';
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
  const biasFlags = !isUser && !isError ? detectBias(message.content) : [];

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

        {!isUser && message.tags && message.tags.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-1">
            {message.tags.map((tag) => {
              const info = getTagInfo(tag);
              return (
                <Badge key={tag} variant={info.color} className="text-[10px]">
                  {info.label}
                </Badge>
              );
            })}
          </div>
        )}

        {biasFlags.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-1">
            {biasFlags.map((flag, i) => (
              <Badge key={i} variant="bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300" className="text-[10px]">
                Bias: {flag.message}
              </Badge>
            ))}
          </div>
        )}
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

function NoteItem({ note, onEdit, onDelete }) {
  const [isEditing, setIsEditing] = useState(false);
  const [text, setText] = useState(note.text);
  const inputRef = useRef(null);

  useEffect(() => {
    if (isEditing && inputRef.current) {
      inputRef.current.focus();
    }
  }, [isEditing]);

  const handleSave = () => {
    setIsEditing(false);
    if (text.trim() && text !== note.text) {
      onEdit(note.id, text.trim());
    } else {
      setText(note.text);
    }
  };

  const typeColors = {
    quote: 'border-l-purple-500',
    observation: 'border-l-teal-500',
    insight: 'border-l-amber-500',
  };

  return (
    <div className={`border-l-2 ${typeColors[note.type] || 'border-l-gray-300'} pl-3 py-1 group`}>
      {isEditing ? (
        <textarea
          ref={inputRef}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onBlur={handleSave}
          onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSave(); } }}
          className="w-full text-xs bg-transparent border border-gray-300 dark:border-gray-600 rounded p-1 resize-none focus:outline-none focus:ring-1 focus:ring-blue-500 dark:text-gray-200"
          rows={2}
        />
      ) : (
        <div className="flex items-start gap-1">
          <p
            className="text-xs text-gray-700 dark:text-gray-300 cursor-pointer flex-1 hover:bg-gray-50 dark:hover:bg-gray-800 rounded px-1 -mx-1"
            onClick={() => setIsEditing(true)}
            title="Click to edit"
          >
            {note.text}
          </p>
          <button
            onClick={() => onDelete(note.id)}
            className="opacity-0 group-hover:opacity-100 text-gray-400 hover:text-red-500 text-xs transition-opacity flex-shrink-0"
            title="Delete note"
          >
            &times;
          </button>
        </div>
      )}
    </div>
  );
}

function SidePanel({ session, onAddNote, onEditNote, onDeleteNote, isOpen, onToggle }) {
  const [newNoteType, setNewNoteType] = useState('observation');
  const [newNoteText, setNewNoteText] = useState('');
  const [isAdding, setIsAdding] = useState(false);

  const notes = session?.notes || [];
  const quotes = notes.filter((n) => n.type === 'quote');
  const observations = notes.filter((n) => n.type === 'observation');
  const insights = notes.filter((n) => n.type === 'insight');

  const handleAddNote = () => {
    if (newNoteText.trim()) {
      onAddNote({ type: newNoteType, text: newNoteText.trim() });
      setNewNoteText('');
      setIsAdding(false);
    }
  };

  return (
    <>
      <button
        onClick={onToggle}
        className={`fixed top-1/2 -translate-y-1/2 z-20 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 shadow-md rounded-l-lg p-1.5 transition-all ${
          isOpen ? 'right-80' : 'right-0'
        } lg:hidden`}
        title={isOpen ? 'Hide panel' : 'Show notes'}
      >
        <svg className="w-4 h-4 text-gray-600 dark:text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={isOpen ? 'M9 5l7 7-7 7' : 'M15 19l-7-7 7-7'} />
        </svg>
      </button>

      <aside
        className={`fixed right-0 top-0 h-full w-80 bg-white dark:bg-gray-900 border-l border-gray-200 dark:border-gray-700 shadow-lg z-10 transition-transform duration-300 overflow-y-auto ${
          isOpen ? 'translate-x-0' : 'translate-x-full'
        } lg:static lg:translate-x-0 lg:shadow-none lg:z-auto`}
      >
        <div className="p-4 space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100">Notes</h2>
            <Button variant="ghost" size="sm" onClick={() => setIsAdding(!isAdding)}>
              {isAdding ? 'Cancel' : '+ Add Note'}
            </Button>
          </div>

          {isAdding && (
            <div className="space-y-2 p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
              <select
                value={newNoteType}
                onChange={(e) => setNewNoteType(e.target.value)}
                className="w-full text-xs border border-gray-300 dark:border-gray-600 rounded px-2 py-1.5 bg-white dark:bg-gray-700 dark:text-gray-200 focus:outline-none focus:ring-1 focus:ring-blue-500"
              >
                <option value="quote">Key Quote</option>
                <option value="observation">Observation</option>
                <option value="insight">Insight</option>
              </select>
              <textarea
                value={newNoteText}
                onChange={(e) => setNewNoteText(e.target.value)}
                placeholder="Write your note..."
                className="w-full text-xs border border-gray-300 dark:border-gray-600 rounded p-2 resize-none bg-white dark:bg-gray-700 dark:text-gray-200 placeholder-gray-400 focus:outline-none focus:ring-1 focus:ring-blue-500"
                rows={3}
              />
              <Button size="sm" onClick={handleAddNote} disabled={!newNoteText.trim()}>
                Save Note
              </Button>
            </div>
          )}

          {/* Key Quotes */}
          <div>
            <h3 className="text-xs font-semibold text-purple-600 dark:text-purple-400 uppercase tracking-wider mb-2">
              Key Quotes ({quotes.length})
            </h3>
            {quotes.length === 0 ? (
              <p className="text-xs text-gray-400 dark:text-gray-500 italic">Quotes will appear here automatically</p>
            ) : (
              <div className="space-y-2">
                {quotes.map((n) => (
                  <NoteItem key={n.id} note={n} onEdit={onEditNote} onDelete={onDeleteNote} />
                ))}
              </div>
            )}
          </div>

          {/* Observations */}
          <div>
            <h3 className="text-xs font-semibold text-teal-600 dark:text-teal-400 uppercase tracking-wider mb-2">
              Observations ({observations.length})
            </h3>
            {observations.length === 0 ? (
              <p className="text-xs text-gray-400 dark:text-gray-500 italic">Observations will appear here automatically</p>
            ) : (
              <div className="space-y-2">
                {observations.map((n) => (
                  <NoteItem key={n.id} note={n} onEdit={onEditNote} onDelete={onDeleteNote} />
                ))}
              </div>
            )}
          </div>

          {/* Insights */}
          <div>
            <h3 className="text-xs font-semibold text-amber-600 dark:text-amber-400 uppercase tracking-wider mb-2">
              Insights ({insights.length})
            </h3>
            {insights.length === 0 ? (
              <p className="text-xs text-gray-400 dark:text-gray-500 italic">Insights will appear here automatically</p>
            ) : (
              <div className="space-y-2">
                {insights.map((n) => (
                  <NoteItem key={n.id} note={n} onEdit={onEditNote} onDelete={onDeleteNote} />
                ))}
              </div>
            )}
          </div>
        </div>
      </aside>
    </>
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
    editNote,
    deleteNote,
    setProgress,
    setStreaming,
    setAnalyzing,
    setStatus,
  } = useInterviewStore();

  const saveSession = useSessionsStore((s) => s.saveSession);
  const { apiKey, provider, model, systemPrompt: basePrompt } = useSettingsStore();

  const [inputText, setInputText] = useState('');
  const [showWrapUp, setShowWrapUp] = useState(false);
  const [sidePanelOpen, setSidePanelOpen] = useState(false);
  const { isListening, startListening, stopListening, isSupported: voiceSupported } = useVoiceInput();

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
        updateLastAiMessage(accumulated);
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

        // Get the last AI message id
        const currentState = useInterviewStore.getState().session;
        const lastMsg = currentState?.messages[currentState.messages.length - 1];

        if (lastMsg && lastMsg.role === 'ai') {
          // Set tags on the AI message
          if (metadata.tags && metadata.tags.length > 0) {
            setMessageTags(lastMsg.id, metadata.tags);
          }

          // Auto-add notes
          if (metadata.keyQuote) {
            addNote({ type: 'quote', text: metadata.keyQuote });
          }
          if (metadata.observation) {
            addNote({ type: 'observation', text: metadata.observation });
          }
          if (metadata.insight) {
            addNote({ type: 'insight', text: metadata.insight });
          }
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
    [isStreaming, isAnalyzing, addMessage, removeLastMessage, setMessageTags, sendAiMessage]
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
            <div className="flex items-end gap-2">
              <div className="flex-1 relative">
                <input
                  type="text"
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder={disabled ? 'Waiting for response...' : hasError ? 'Click Retry or Back to Setup above' : 'Type your response...'}
                  disabled={disabled || hasError}
                  className="w-full rounded-xl border border-gray-300 dark:border-gray-600 bg-gray-50 dark:bg-gray-800 px-4 py-3 pr-12 text-sm text-gray-900 dark:text-gray-100 placeholder-gray-400 dark:placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent disabled:opacity-50 disabled:cursor-not-allowed"
                />
                {voiceSupported && (
                  <button
                    className={`absolute right-3 top-1/2 -translate-y-1/2 disabled:opacity-30 transition-colors ${
                      isListening ? 'text-red-500 animate-pulse' : 'text-gray-400 hover:text-gray-600 dark:hover:text-gray-300'
                    }`}
                    disabled={disabled}
                    title={isListening ? 'Stop recording' : 'Voice input'}
                    type="button"
                    onClick={() => {
                      if (isListening) {
                        stopListening();
                      } else {
                        startListening((text) => setInputText(text));
                      }
                    }}
                  >
                    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 01-3 3z" />
                    </svg>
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
                  End interview &amp; view summary
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Side Panel */}
      <div className="hidden lg:block w-80 flex-shrink-0">
        <SidePanel
          session={session}
          onAddNote={addNote}
          onEditNote={editNote}
          onDeleteNote={deleteNote}
          isOpen={sidePanelOpen}
          onToggle={() => setSidePanelOpen(!sidePanelOpen)}
        />
      </div>

      {/* Mobile side panel (overlay) */}
      <div className="lg:hidden">
        <SidePanel
          session={session}
          onAddNote={addNote}
          onEditNote={editNote}
          onDeleteNote={deleteNote}
          isOpen={sidePanelOpen}
          onToggle={() => setSidePanelOpen(!sidePanelOpen)}
        />
      </div>
    </div>
  );
}
