import { create } from 'zustand';
import { persist } from 'zustand/middleware';

/**
 * Lightweight local-only auth for the researcher.
 * No backend — this just gates the dashboard/setup UI.
 * For production, replace with real authentication.
 */
const useAuthStore = create(
  persist(
    (set) => ({
      isAuthenticated: false,
      user: null, // { name, email }

      login: (email, name = '') => {
        set({
          isAuthenticated: true,
          user: {
            email: email.trim(),
            name: name.trim() || email.split('@')[0] || 'Researcher',
          },
        });
      },

      logout: () => set({ isAuthenticated: false, user: null }),
    }),
    { name: 'ux-auth-v1' }
  )
);

export default useAuthStore;
