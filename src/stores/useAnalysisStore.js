import { create } from 'zustand';

const useAnalysisStore = create((set) => ({
  selectedSessionIds: [],
  themes: [],
  insights: [],
  outliers: [],
  gaps: [],
  recommendations: [],
  persona: null,
  journeySnippets: [],
  questionBank: [],
  followUpQuestions: [],
  isProcessing: false,

  setSelectedSessions: (ids) => set({ selectedSessionIds: ids }),
  setThemes: (themes) => set({ themes }),
  setInsights: (insights) => set({ insights }),
  setOutliers: (outliers) => set({ outliers }),
  setGaps: (gaps) => set({ gaps }),
  setRecommendations: (recommendations) => set({ recommendations }),
  setPersona: (persona) => set({ persona }),
  setJourneySnippets: (journeySnippets) => set({ journeySnippets }),
  setQuestionBank: (questionBank) => set({ questionBank }),
  setFollowUpQuestions: (followUpQuestions) => set({ followUpQuestions }),
  setProcessing: (isProcessing) => set({ isProcessing }),

  setAnalysisResults: (results) => set({ ...results, isProcessing: false }),

  clearAnalysis: () =>
    set({
      themes: [],
      insights: [],
      outliers: [],
      gaps: [],
      recommendations: [],
      persona: null,
      journeySnippets: [],
      questionBank: [],
      followUpQuestions: [],
      isProcessing: false,
    }),
}));

export default useAnalysisStore;
