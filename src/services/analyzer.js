import { analyzeContent } from './gemini';
import { buildAnalysisPrompt } from './promptBuilder';

function formatTranscript(session) {
  return session.messages
    .map((m) => `${m.role === 'ai' ? 'Interviewer' : 'Participant'}: ${m.content}`)
    .join('\n\n');
}

export async function analyzeSingleInterview(session) {
  const transcript = formatTranscript(session);
  const prompt = buildAnalysisPrompt('single');

  const content = `## Interview Details
- Research Goal: ${session.config?.researchGoal || 'N/A'}
- Persona: ${session.config?.persona || 'N/A'}
- Type: ${session.config?.interviewType || 'N/A'}
- Date: ${session.startedAt || 'N/A'}

## Transcript
${transcript}`;

  const result = await analyzeContent(content, prompt);

  try {
    const jsonMatch = result.match(/\{[\s\S]*\}/);
    if (jsonMatch) return JSON.parse(jsonMatch[0]);
  } catch {
    // If parsing fails, return raw text wrapped
  }
  return { raw: result };
}

export async function analyzeMultipleInterviews(sessions) {
  const prompt = buildAnalysisPrompt('multi');

  const content = sessions
    .map(
      (s, i) =>
        `## Interview ${i + 1} (ID: ${s.id})
- Research Goal: ${s.config?.researchGoal || 'N/A'}
- Persona: ${s.config?.persona || 'N/A'}
- Type: ${s.config?.interviewType || 'N/A'}
- Date: ${s.startedAt || 'N/A'}

### Transcript
${formatTranscript(s)}`
    )
    .join('\n\n---\n\n');

  const result = await analyzeContent(content, prompt);

  try {
    const jsonMatch = result.match(/\{[\s\S]*\}/);
    if (jsonMatch) return JSON.parse(jsonMatch[0]);
  } catch {
    // fall through
  }
  return { raw: result };
}
