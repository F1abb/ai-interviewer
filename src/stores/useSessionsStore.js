import { create } from 'zustand';
import { persist } from 'zustand/middleware';

const useSessionsStore = create(
  persist(
    (set, get) => ({
      sessions: [],

      saveSession: (session) =>
        set((state) => {
          const exists = state.sessions.find((s) => s.id === session.id);
          if (exists) {
            return { sessions: state.sessions.map((s) => (s.id === session.id ? session : s)) };
          }
          return { sessions: [...state.sessions, session] };
        }),

      deleteSession: (id) =>
        set((state) => ({
          sessions: state.sessions.filter((s) => s.id !== id),
        })),

      getSession: (id) => get().sessions.find((s) => s.id === id),

      getAllSessions: () => get().sessions,
    }),
    { name: 'ux-sessions-v1' }
  )
);

export default useSessionsStore;
