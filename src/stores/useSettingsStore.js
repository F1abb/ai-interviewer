import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { DEFAULT_SYSTEM_PROMPT } from '../utils/constants';

const useSettingsStore = create(
  persist(
    (set) => ({
      apiKey: '',
      provider: 'gemini',
      model: 'gemini-2.5-flash',
      theme: 'light',
      systemPrompt: DEFAULT_SYSTEM_PROMPT,
      language: 'en',
      privacyMode: false,

      setApiKey: (apiKey) => set({ apiKey }),
      setProvider: (provider) => set({ provider }),
      setModel: (model) => set({ model }),
      toggleTheme: () =>
        set((state) => ({ theme: state.theme === 'light' ? 'dark' : 'light' })),
      setTheme: (theme) => set({ theme }),
      setSystemPrompt: (systemPrompt) => set({ systemPrompt }),
      resetSystemPrompt: () => set({ systemPrompt: DEFAULT_SYSTEM_PROMPT }),
      setLanguage: (language) => set({ language }),
      togglePrivacy: () => set((state) => ({ privacyMode: !state.privacyMode })),
    }),
    { name: 'ux-settings-v1' }
  )
);

export default useSettingsStore;
