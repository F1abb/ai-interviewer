import { TAG_CATEGORIES } from '../utils/constants';

const KEYWORD_PATTERNS = {
  pain_point: /frustrat|annoying|difficult|confus|struggle|hate|worst|problem|issue|bug|broken|slow|painful/i,
  goal: /want|need|wish|hope|ideal|goal|trying to|looking for|would love/i,
  behavior: /usually|always|every day|habit|routine|typically|tend to|workflow/i,
  emotion: /feel|happy|sad|angry|anxious|excited|stressed|overwhelm|love|afraid/i,
  motivation: /because|reason|why|drove me|made me|switch|chose|decided/i,
  feature_request: /should have|would be nice|missing|add|need a|if only|feature/i,
  workaround: /instead|hack|workaround|alternative|manual|work around|use .+ instead/i,
  context: /work at|my role|team|company|industry|background|experience/i,
};

export function parseMetadataFromResponse(text) {
  const separator = '---JSON---';
  const idx = text.lastIndexOf(separator);
  if (idx === -1) return { cleanText: text, metadata: null };

  const cleanText = text.substring(0, idx).trim();
  const jsonStr = text.substring(idx + separator.length).trim();

  try {
    const metadata = JSON.parse(jsonStr);
    return { cleanText, metadata };
  } catch {
    return { cleanText, metadata: null };
  }
}

export function extractTagsFromText(text) {
  const tags = [];
  for (const [category, pattern] of Object.entries(KEYWORD_PATTERNS)) {
    if (pattern.test(text)) {
      tags.push(category);
    }
  }
  return [...new Set(tags)];
}

export function mergeTags(aiTags = [], localTags = []) {
  return [...new Set([...aiTags, ...localTags])];
}

export function getTagInfo(tagId) {
  return TAG_CATEGORIES[tagId] || { label: tagId, color: 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300' };
}

export function detectBias(questionText) {
  const biasPatterns = [
    { pattern: /don't you think/i, type: 'leading', message: 'Leading question — suggests expected answer' },
    { pattern: /wouldn't you agree/i, type: 'leading', message: 'Leading question — pressures agreement' },
    { pattern: /obviously|clearly|everyone knows/i, type: 'assumption', message: 'Contains assumption that may not be shared' },
    { pattern: /how much do you (love|like|enjoy)/i, type: 'loaded', message: 'Loaded question — assumes positive feeling' },
    { pattern: /how (bad|terrible|awful)/i, type: 'loaded', message: 'Loaded question — assumes negative feeling' },
    { pattern: /\?\s+(and|also|plus)\s+(what|how|why|when|where|do|does|did|is|are|can|could|would|should)\b/i, type: 'double-barreled', message: 'Double-barreled — asks two questions at once' },
  ];

  const flags = [];
  for (const { pattern, type, message } of biasPatterns) {
    if (pattern.test(questionText)) {
      flags.push({ type, message });
    }
  }
  return flags;
}
