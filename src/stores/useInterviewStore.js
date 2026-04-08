import { create } from 'zustand';
import { persist } from 'zustand/middleware';

const useInterviewStore = create(
  persist(
    (set, get) => ({
      session: null,
      isStreaming: false,
      isAnalyzing: false,

      initSession: (config) =>
        set({
          session: {
            id: config.id,
            config,
            messages: [],
            notes: [],
            tags: [],
            progress: { currentQuestion: 0, totalQuestions: config.estimatedQuestions || 12, completionPercent: 0 },
            status: 'active',
            startedAt: new Date().toISOString(),
            completedAt: null,
          },
          isStreaming: false,
          isAnalyzing: false,
        }),

      addMessage: (message) =>
        set((state) => {
          if (!state.session) return state;
          return {
            session: {
              ...state.session,
              messages: [...state.session.messages, { ...message, id: crypto.randomUUID(), timestamp: new Date().toISOString() }],
            },
          };
        }),

      removeLastMessage: () =>
        set((state) => {
          if (!state.session) return state;
          return {
            session: {
              ...state.session,
              messages: state.session.messages.slice(0, -1),
            },
          };
        }),

      updateLastAiMessage: (content) =>
        set((state) => {
          if (!state.session) return state;
          const msgs = [...state.session.messages];
          const lastIdx = msgs.length - 1;
          if (lastIdx >= 0 && msgs[lastIdx].role === 'ai') {
            msgs[lastIdx] = { ...msgs[lastIdx], content };
          }
          return { session: { ...state.session, messages: msgs } };
        }),

      setMessageTags: (messageId, tags) =>
        set((state) => {
          if (!state.session) return state;
          const msgs = state.session.messages.map((m) =>
            m.id === messageId ? { ...m, tags } : m
          );
          return { session: { ...state.session, messages: msgs } };
        }),

      addNote: (note) =>
        set((state) => {
          if (!state.session) return state;
          return {
            session: {
              ...state.session,
              notes: [...state.session.notes, { ...note, id: crypto.randomUUID() }],
            },
          };
        }),

      editNote: (id, text) =>
        set((state) => {
          if (!state.session) return state;
          const notes = state.session.notes.map((n) => (n.id === id ? { ...n, text } : n));
          return { session: { ...state.session, notes } };
        }),

      deleteNote: (id) =>
        set((state) => {
          if (!state.session) return state;
          return {
            session: { ...state.session, notes: state.session.notes.filter((n) => n.id !== id) },
          };
        }),

      setProgress: (progress) =>
        set((state) => {
          if (!state.session) return state;
          return { session: { ...state.session, progress: { ...state.session.progress, ...progress } } };
        }),

      setStreaming: (isStreaming) => set({ isStreaming }),
      setAnalyzing: (isAnalyzing) => set({ isAnalyzing }),

      setStatus: (status) =>
        set((state) => {
          if (!state.session) return state;
          return {
            session: {
              ...state.session,
              status,
              ...(status === 'completed' ? { completedAt: new Date().toISOString() } : {}),
            },
          };
        }),

      getSession: () => get().session,

      reset: () => set({ session: null, isStreaming: false, isAnalyzing: false }),
    }),
    { name: 'ux-active-interview-v1' }
  )
);

export default useInterviewStore;
