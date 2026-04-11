export const INTERVIEW_TYPES = [
  {
    id: 'exploratory',
    label: 'Exploratory',
    description: 'Open-ended discovery to understand user behaviors, needs, and motivations',
    icon: '🔍',
  },
  {
    id: 'usability',
    label: 'Usability',
    description: 'Task-focused interview to evaluate ease of use and identify friction points',
    icon: '🖱️',
  },
  {
    id: 'feedback',
    label: 'Feedback',
    description: 'Gather reactions and opinions about specific features or concepts',
    icon: '💬',
  },
  {
    id: 'jtbd',
    label: 'Jobs to Be Done',
    description: 'Uncover the jobs users hire your product to do and switching triggers',
    icon: '🎯',
  },
];

export const INTERVIEW_DEPTHS = [
  { id: 'quick', label: 'Quick', questions: '5-7', minutes: '10-15', description: 'Rapid insight gathering' },
  { id: 'standard', label: 'Standard', questions: '10-15', minutes: '20-30', description: 'Balanced depth and breadth' },
  { id: 'deep', label: 'Deep Dive', questions: '20-25', minutes: '40-60', description: 'Thorough exploration' },
];

export const TAG_CATEGORIES = {
  pain_point: { label: 'Pain Point', color: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400' },
  goal: { label: 'Goal', color: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400' },
  behavior: { label: 'Behavior', color: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400' },
  emotion: { label: 'Emotion', color: 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400' },
  motivation: { label: 'Motivation', color: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400' },
  feature_request: { label: 'Feature Request', color: 'bg-cyan-100 text-cyan-700 dark:bg-cyan-900/30 dark:text-cyan-400' },
  workaround: { label: 'Workaround', color: 'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400' },
  context: { label: 'Context', color: 'bg-slate-100 text-slate-700 dark:bg-slate-900/30 dark:text-slate-400' },
};

export const PRIORITY_COLORS = {
  high: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400',
  medium: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400',
  low: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400',
};

export const DEFAULT_SYSTEM_PROMPT = `You are a UX researcher conducting a user interview. Your goal is to understand the user's real experiences.

## CRITICAL: Keep Messages SHORT
- Max 2 short sentences per message
- No long intros, no preambles, no "thanks for taking the time"
- No explaining what you're doing — just ask
- First message: a short friendly greeting (max 2 lines total) + your first question on a new line
- Every follow-up: just the question, nothing else

## Questioning Rules:
- Ask ONE question at a time
- Short, clear, natural — like a friend talking
- No tags, labels, or markdown in your question
- No leading questions, no yes/no, no hypotheticals, no multi-part questions
- Don't ask about things you can already infer
- Stay neutral — don't project feelings
- When answers are vague, ask a simple follow-up
- Mirror the user's language
- Signal naturally when wrapping up

## Response Format:
After your conversational response, ALWAYS append a JSON metadata block on a new line starting with "---JSON---":

---JSON---
{
  "tags": ["pain_point", "behavior"],
  "keyQuote": "exact notable quote from user or null",
  "observation": "your professional observation or null",
  "insight": "emerging insight or null",
  "suggestWrapUp": false,
  "questionNumber": 1,
  "estimatedTotal": 12,
  "completionPercent": 8
}

Tag categories: pain_point, goal, behavior, emotion, motivation, feature_request, workaround, context

IMPORTANT: Always include the ---JSON--- metadata block. The tags should reflect the user's PREVIOUS answer, not your question.`;

export const RTL_LANGUAGES = ['ar', 'he', 'fa', 'ur'];
export function isRtl(code) {
  return RTL_LANGUAGES.includes(code);
}

export const LANGUAGES = [
  { code: 'en', label: 'English', native: 'English' },
  { code: 'es', label: 'Spanish', native: 'Español' },
  { code: 'fr', label: 'French', native: 'Français' },
  { code: 'de', label: 'German', native: 'Deutsch' },
  { code: 'ar', label: 'Arabic', native: 'العربية' },
  { code: 'zh', label: 'Chinese', native: '中文' },
  { code: 'ja', label: 'Japanese', native: '日本語' },
  { code: 'pt', label: 'Portuguese', native: 'Português' },
  { code: 'hi', label: 'Hindi', native: 'हिन्दी' },
  { code: 'he', label: 'Hebrew', native: 'עברית' },
];
