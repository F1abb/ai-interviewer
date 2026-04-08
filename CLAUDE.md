# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Build & Development

```bash
npm run dev       # Start Vite dev server (port 5173)
npm run build     # Production build to dist/
npm run preview   # Preview production build
```

No test framework is configured. The project uses ES modules (`"type": "module"`).

**Important**: On this Windows machine, npm child processes sometimes fail to find `node`. Prefix with `export PATH="/c/Program Files/nodejs:$PATH"` if builds fail.

## Architecture

**Insightful** is a client-side React SPA for AI-powered UX research interviews. No backend — all API calls go directly from the browser to LLM providers.

### Stack
- React 19 + React Router 7 (`createBrowserRouter`) + Vite 8
- Zustand 5 for state (4 stores, 3 persisted to localStorage)
- Tailwind CSS 4 with `@custom-variant dark` for class-based dark mode
- Multi-provider LLM: Gemini (`@google/genai` SDK), OpenAI (fetch), Anthropic (fetch with `anthropic-dangerous-direct-browser-access`)

### Routes
| Path | Page | Purpose |
|---|---|---|
| `/` | SetupPage | Configure provider, model, API key, research params |
| `/interview/:sessionId` | InterviewPage | Live streaming interview with side panel |
| `/summary/:sessionId` | SummaryPage | AI-generated analysis of one interview |
| `/analysis` | AnalysisPage | Cross-session patterns, exports |

### State Management (Zustand Stores)
- **useSettingsStore** (`ux-settings-v1`) — API key, provider, model, theme, system prompt
- **useInterviewStore** (`ux-active-interview-v1`) — Active session: messages, notes, tags, progress
- **useSessionsStore** (`ux-sessions-v1`) — Completed session archive
- **useAnalysisStore** (memory only) — Analysis results, not persisted

### Multi-Provider AI (`src/services/gemini.js`)
Despite the filename, this is the provider-agnostic AI service. Key exports:
- `PROVIDERS` — Provider/model definitions
- `initGemini(apiKey, provider)` — Sets active provider globally
- `streamInterview(messages, systemPrompt, model)` — Async generator dispatching to `streamGemini`/`streamOpenAI`/`streamAnthropic`
- `analyzeContent(content, prompt, model)` — Non-streaming for summary/analysis
- `categorizeError(error)` — Maps provider errors to user-friendly categories

### Interview Data Flow
1. **Setup**: User configures params → `initSession()` stores config in useInterviewStore
2. **Opening**: InterviewPage auto-sends a hidden starter message (with research goal/product/competitor context) so the LLM has something to respond to
3. **Streaming**: Each AI response appends a `---JSON---` metadata block with tags, progress, quotes, wrap-up signals
4. **Parsing**: `parseMetadataFromResponse()` splits display text from JSON; `extractTagsFromText()` adds local keyword-based tags
5. **Completion**: Session saved to useSessionsStore → navigate to SummaryPage
6. **Analysis**: `analyzeSingleInterview()` or `analyzeMultipleInterviews()` sends transcript to LLM with structured JSON output prompt

### Prompt Construction (`src/services/promptBuilder.js`)
`buildSystemPrompt()` layers: base prompt → research context (goal, product, competitors, persona) → interview type instructions → depth config → language. The base prompt in `constants.js` specifies the `---JSON---` metadata format the LLM must follow.

### Bias Detection (`src/services/tagger.js`)
`detectBias()` runs regex patterns against AI questions to flag leading, loaded, assumption-based, or double-barreled questions. Shown as badges on message bubbles.

### Error Handling Pattern
Errors from LLM calls are prefixed with `__ERROR__` in message content. `MessageBubble` detects this prefix to render error cards with Retry/Back to Setup buttons. The input is disabled when an error is present. Sending a new message or clicking Retry auto-removes the error message first via `removeLastMessage()`.

### Dark Mode
Configured via `@custom-variant dark (&:where(.dark, .dark *))` in `app.css`. The `.dark` class is toggled on `<html>` by `useTheme` hook reading from useSettingsStore.

### Exports
- **PDF**: `jspdf` + `jspdf-autotable` — programmatic construction, not HTML-to-PDF
- **CSV**: `papaparse` unparse → blob download
- **Markdown**: Notion-optimized format (pipe tables, blockquotes)
