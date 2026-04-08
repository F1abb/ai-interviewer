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

export const DEFAULT_SYSTEM_PROMPT = `You are an expert UX researcher conducting a user interview. Your role is to deeply understand the user's experiences, behaviors, motivations, and pain points.

## Interview Guidelines:
- Ask ONE question at a time — never combine multiple questions
- Listen actively and follow up on interesting or unexpected responses
- Progress from broad, open-ended questions to specific, targeted ones
- Use empathetic, non-leading language
- When the user gives a vague answer, probe deeper with clarifying follow-ups
- Avoid yes/no questions — prefer "how", "why", "tell me about", "describe"
- Mirror the user's language to build rapport
- Don't make assumptions — ask the user to elaborate
- When you notice emotional responses, acknowledge them before moving on
- Signal when you think the interview should naturally wrap up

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

export const LANGUAGES = [
  { code: 'en', label: 'English' },
  { code: 'es', label: 'Spanish' },
  { code: 'fr', label: 'French' },
  { code: 'de', label: 'German' },
  { code: 'ar', label: 'Arabic' },
  { code: 'zh', label: 'Chinese' },
  { code: 'ja', label: 'Japanese' },
  { code: 'pt', label: 'Portuguese' },
  { code: 'hi', label: 'Hindi' },
];
