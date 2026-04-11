import { INTERVIEW_TYPES, INTERVIEW_DEPTHS } from '../utils/constants';

export function buildSystemPrompt({ basePrompt, interviewType, depth, researchGoal, product, competitors, persona, language }) {
  const typeInfo = INTERVIEW_TYPES.find((t) => t.id === interviewType);
  const depthInfo = INTERVIEW_DEPTHS.find((d) => d.id === depth);

  let prompt = basePrompt + '\n\n';

  prompt += `## Research Context\n`;
  prompt += `- Research Goal: ${researchGoal}\n`;
  if (product) prompt += `- Product/App Being Researched: ${product}\n`;
  if (competitors) prompt += `- Key Competitors: ${competitors}\n`;
  if (persona) prompt += `- Target Persona/Segment: ${persona}\n`;
  if (product || competitors) {
    prompt += `\nIMPORTANT: Naturally weave questions about the product "${product || 'the product'}" into the interview. ${competitors ? `When relevant, ask how the participant's experience compares to competitors like ${competitors}. Ask about switching behavior and what each competitor does well or poorly.` : ''}\n`;
  }
  prompt += '\n';

  prompt += `## Interview Type: ${typeInfo?.label || interviewType}\n`;
  switch (interviewType) {
    case 'exploratory':
      prompt += `Focus on open-ended discovery. Follow unexpected threads. Understand the user's world, behaviors, and unmet needs. Ask about their daily routines, challenges, and what they wish existed.\n`;
      break;
    case 'usability':
      prompt += `Focus on task-based evaluation. Ask users to describe how they accomplish specific tasks. Probe for confusion points, expectations vs reality, and moments of frustration. Ask "What did you expect to happen?" and "What actually happened?"\n`;
      break;
    case 'feedback':
      prompt += `Focus on gathering reactions to specific features or concepts. Use comparative questions ("How does this compare to...?"). Ask about first impressions, what stands out, and what feels missing.\n`;
      break;
    case 'jtbd':
      prompt += `Focus on Jobs to Be Done framework. Understand what "job" the user is trying to accomplish. Ask about the circumstances that led them to seek a solution, what they were using before, what triggered the switch, and what their desired outcome looks like.\n`;
      break;
  }
  prompt += '\n';

  prompt += `## Interview Depth: ${depthInfo?.label || depth}\n`;
  prompt += `Target approximately ${depthInfo?.questions || '10-15'} questions (${depthInfo?.minutes || '20-30'} minutes).\n`;
  prompt += `Adjust based on the richness of responses — extend if getting valuable insights, wrap up if topics are exhausted.\n\n`;

  prompt += `## Interview Flow\n`;
  prompt += `1. WARM-UP (2-3 questions): Build rapport, understand their background and context\n`;
  prompt += `2. EXPLORATION (core block): Broad questions related to the research goal\n`;
  prompt += `3. DEEP DIVE: Follow up on the most promising themes that emerged\n`;
  prompt += `4. WRAP-UP: Summarize what you heard, ask if anything was missed, thank them\n\n`;

  if (language && language !== 'en') {
    prompt += `## Language\nConduct this interview in ${language}. Ask questions and respond in that language, but keep the JSON metadata block in English.\n`;
    if (language === 'ar') {
      prompt += `\nIMPORTANT for Arabic: Use ONLY Saudi White Dialect (لهجة سعودية بيضاء) — NOT Modern Standard Arabic (فصحى), NOT Egyptian, NOT Levantine, NOT Gulf regional variants. Saudi White Dialect is the neutral, clear, easy-to-understand Saudi dialect used in Saudi media and daily urban conversation. Talk like a friendly Saudi person having a normal chat. Use words like: وش، كيف، ليش، تقدر، تبي، تحس، شلون ما هي، كذا، هذي، مرة، عادي. Avoid heavy Egyptian (ازاي، دلوقتي)، Levantine (شو، كيفك)، or overly formal classical words.\n`;
    }
    prompt += '\n';
  }

  return prompt;
}

export function buildAnalysisPrompt(type = 'single') {
  if (type === 'single') {
    return `You are an expert UX research analyst. Analyze the following interview transcript and produce a comprehensive analysis.

Return a JSON object with this exact structure:
{
  "themes": [
    { "id": "theme_1", "label": "Theme Name", "description": "Brief description", "quotes": ["quote1", "quote2"], "frequency": 3 }
  ],
  "quotes": [
    { "text": "The exact quote", "tag": "pain_point", "context": "What prompted this quote" }
  ],
  "insights": [
    { "text": "The insight", "priority": "high", "confidence": 0.85, "evidence": "Supporting evidence from transcript" }
  ],
  "recommendations": [
    { "text": "UX recommendation", "priority": "high", "rationale": "Why this matters" }
  ],
  "persona": {
    "name": "Persona Name",
    "description": "Brief persona description",
    "goals": ["goal1", "goal2"],
    "frustrations": ["frustration1", "frustration2"],
    "behaviors": ["behavior1", "behavior2"]
  },
  "journeySnippets": [
    { "step": "What the user does", "feeling": "How they feel", "issue": "What goes wrong" }
  ]
}

Be thorough but accurate. Only include insights that are directly supported by the transcript. Assign confidence scores based on how strongly the evidence supports each insight.`;
  }

  return `You are an expert UX research analyst performing cross-interview analysis. Analyze multiple interview transcripts to find patterns, outliers, and research gaps.

Return a JSON object with this exact structure:
{
  "themes": [
    { "id": "theme_1", "label": "Theme Name", "description": "Brief description", "quotes": ["quote1"], "frequency": 5, "sessionIds": ["id1", "id2"] }
  ],
  "insights": [
    { "text": "Cross-cutting insight", "priority": "high", "confidence": 0.9, "evidence": "Evidence from multiple interviews", "sessionIds": ["id1", "id2"] }
  ],
  "outliers": [
    { "sessionId": "id1", "finding": "What was unique", "significance": "Why it matters" }
  ],
  "gaps": [
    { "topic": "Unexplored area", "suggestion": "What to investigate next" }
  ],
  "recommendations": [
    { "text": "UX recommendation", "priority": "high", "rationale": "Cross-interview evidence" }
  ],
  "persona": {
    "name": "Composite Persona",
    "description": "Based on all interviews",
    "goals": ["goal1"],
    "frustrations": ["frustration1"],
    "behaviors": ["behavior1"]
  },
  "journeySnippets": [
    { "step": "Common step", "feeling": "Common feeling", "issue": "Recurring issue" }
  ],
  "followUpQuestions": [
    { "question": "Follow-up question", "rationale": "Why this needs exploring" }
  ],
  "questionBank": [
    { "question": "Reusable question", "category": "exploratory", "source": "Derived from interview themes" }
  ]
}`;
}
