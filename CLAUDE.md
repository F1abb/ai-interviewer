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

## Deployment

- **Hosting**: Cloudflare Pages (project: `ai-interviewer`)
- **Live URL**: https://ai-interviewer-a59.pages.dev
- **GitHub**: https://github.com/F1abb/ai-interviewer
- **Deploy command**: `wrangler pages deploy dist --project-name=ai-interviewer`
- **SPA routing**: `public/_redirects` rewrites all paths to `index.html`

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
- `PROVIDERS` — Provider/model definitions (Gemini, OpenAI, Anthropic with their respective models)
- `initGemini(apiKey, provider)` — Sets active provider globally (must be called before any API use)
- `streamInterview(messages, systemPrompt, model)` — Async generator dispatching to `streamGemini`/`streamOpenAI`/`streamAnthropic`
- `analyzeContent(content, prompt, model)` — Non-streaming for summary/analysis
- `categorizeError(error)` — Maps provider errors to user-friendly categories

Provider-specific notes:
- **Gemini**: Uses `@google/genai` SDK with `generateContentStream`. Works directly in browser.
- **OpenAI**: Direct `fetch` to `api.openai.com/v1/chat/completions` with SSE streaming.
- **Anthropic**: Direct `fetch` to `api.anthropic.com/v1/messages` with `anthropic-dangerous-direct-browser-access` header. May have CORS issues.

### Interview Data Flow
1. **Setup**: User configures params (provider, model, API key, research goal, product, competitors, persona, interview type, depth) → `initSession()` stores config in useInterviewStore
2. **Opening**: InterviewPage auto-sends a hidden starter message (with research goal/product/competitor context) so the LLM has something to respond to. Without this, Gemini API fails on empty contents.
3. **Streaming**: Each AI response appends a `---JSON---` metadata block with tags, progress, quotes, wrap-up signals
4. **Parsing**: `parseMetadataFromResponse()` splits display text from JSON; `extractTagsFromText()` adds local keyword-based tags
5. **Completion**: User clicks "End interview & view summary" (always visible after 2+ messages) or AI suggests wrap-up → session saved to useSessionsStore → navigate to SummaryPage
6. **Analysis**: `analyzeSingleInterview()` or `analyzeMultipleInterviews()` sends transcript to LLM with structured JSON output prompt

### Prompt Construction (`src/services/promptBuilder.js`)
`buildSystemPrompt()` layers: base prompt → research context (goal, product, competitors, persona) → interview type instructions → depth config → language. When product/competitors are provided, the prompt instructs the AI to weave product-specific and comparative questions into the interview. The base prompt in `constants.js` specifies the `---JSON---` metadata format the LLM must follow.

### Bias Detection (`src/services/tagger.js`)
`detectBias()` runs regex patterns against AI questions to flag leading, loaded, assumption-based, or double-barreled questions. The double-barreled pattern is intentionally strict (`/\?\s+(and|also|plus)\s+(interrogative word)/i`) to avoid false positives on normal multi-sentence AI responses.

### Error Handling Pattern
Errors from LLM calls are prefixed with `__ERROR__` in message content. `MessageBubble` detects this prefix to render error cards with contextual titles (Rate Limit / Invalid API Key / Connection Error), Retry and Back to Setup buttons. The input is disabled when an error is present. Sending a new message or clicking Retry auto-removes the error message first via `removeLastMessage()`. Rate limit errors include guidance about waiting 30-60 seconds.

### Session Management
- Sessions can be deleted via the X button on hover in the sidebar History section
- `deleteSession()` in useSessionsStore removes the session; if the user is viewing the deleted session, they're redirected to `/`
- The "End interview & view summary" link is always visible below the chat input (after 2+ messages), so users can wrap up anytime without waiting for the AI to suggest it

### Dark Mode
Configured via `@custom-variant dark (&:where(.dark, .dark *))` in `app.css`. The `.dark` class is toggled on `<html>` by `useTheme` hook reading from useSettingsStore.

### UI Conventions
- Global `.input-field` CSS class in `app.css` for consistent input styling across the app
- Setup page uses inline `<button>` cards for interview type/depth selection (not the RadioCardGroup component)
- System prompt editor is collapsible via "Advanced: Edit system prompt" toggle
- Sidebar uses `group` + `group-hover:opacity` pattern for delete buttons

### Exports
- **PDF**: `jspdf` + `jspdf-autotable` — programmatic construction, not HTML-to-PDF
- **CSV**: `papaparse` unparse → blob download (transcript, insights, themes, question bank)
