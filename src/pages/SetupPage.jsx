import { useNavigate } from 'react-router';
import { useState } from 'react';
import useSettingsStore from '../stores/useSettingsStore';
import useInterviewStore from '../stores/useInterviewStore';
import useSessionsStore from '../stores/useSessionsStore';
import { initGemini, PROVIDERS } from '../services/gemini';
import { INTERVIEW_TYPES, INTERVIEW_DEPTHS, DEFAULT_SYSTEM_PROMPT } from '../utils/constants';

const DEPTH_QUESTIONS = { quick: 6, standard: 12, deep: 22 };

export default function SetupPage() {
  const navigate = useNavigate();

  const apiKey = useSettingsStore((s) => s.apiKey);
  const setApiKey = useSettingsStore((s) => s.setApiKey);
  const provider = useSettingsStore((s) => s.provider);
  const setProvider = useSettingsStore((s) => s.setProvider);
  const model = useSettingsStore((s) => s.model);
  const setModel = useSettingsStore((s) => s.setModel);
  const systemPrompt = useSettingsStore((s) => s.systemPrompt);
  const setSystemPrompt = useSettingsStore((s) => s.setSystemPrompt);
  const resetSystemPrompt = useSettingsStore((s) => s.resetSystemPrompt);

  const currentProvider = PROVIDERS.find((p) => p.id === provider) || PROVIDERS[0];

  const [researchGoal, setResearchGoal] = useState('');
  const [product, setProduct] = useState('');
  const [competitors, setCompetitors] = useState('');
  const [persona, setPersona] = useState('');
  const [interviewType, setInterviewType] = useState('exploratory');
  const [depth, setDepth] = useState('standard');
  const [errors, setErrors] = useState({});
  const [showPrompt, setShowPrompt] = useState(false);
  const [createdId, setCreatedId] = useState(null);
  const [copied, setCopied] = useState(false);

  const estimatedQuestions = DEPTH_QUESTIONS[depth] || 12;

  function validate() {
    const newErrors = {};
    if (!apiKey.trim()) newErrors.apiKey = 'API key is required';
    if (!researchGoal.trim()) newErrors.researchGoal = 'Research goal is required';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }

  function handleStart() {
    if (!validate()) return;
    const id = crypto.randomUUID();
    initGemini(apiKey, provider);
    useInterviewStore.getState().initSession({
      id, researchGoal, product, competitors, persona, interviewType, depth, systemPrompt, estimatedQuestions, provider, model,
    });
    // Also save it to the archive so the participant link works
    useSessionsStore.getState().saveSession(useInterviewStore.getState().session);
    setCreatedId(id);
  }

  function participantUrl(id) {
    return `${window.location.origin}/i/${id}`;
  }

  function copyLink() {
    if (!createdId) return;
    navigator.clipboard.writeText(participantUrl(createdId)).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    });
  }

  // Ready state — show share link
  if (createdId) {
    return (
      <div className="flex-1 overflow-y-auto animate-fade-in">
        <div className="max-w-xl mx-auto px-6 py-16">
          <div className="text-center mb-8">
            <div className="w-14 h-14 mx-auto mb-5 rounded-full bg-emerald-100 dark:bg-emerald-900/30 flex items-center justify-center animate-fade-in-scale">
              <svg className="w-7 h-7 text-emerald-600 dark:text-emerald-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <h1 className="text-2xl font-semibold text-foreground tracking-tight">
              Interview ready
            </h1>
            <p className="mt-2 text-sm text-muted-foreground">
              Share this link with your participant to begin
            </p>
          </div>

          <div className="p-5 rounded-2xl bg-muted/40 mb-6">
            <p className="text-[11px] font-medium text-muted-foreground uppercase tracking-widest mb-3">
              Participant link
            </p>
            <div className="flex items-center gap-2">
              <input
                readOnly
                value={participantUrl(createdId)}
                className="flex-1 bg-transparent text-[13px] text-foreground font-mono truncate focus:outline-none"
                onFocus={(e) => e.target.select()}
              />
              <button
                onClick={copyLink}
                className="flex-shrink-0 px-4 py-2 rounded-lg bg-primary hover:bg-primary/90 text-primary-foreground text-[12px] font-medium transition-all duration-200"
              >
                {copied ? 'Copied!' : 'Copy'}
              </button>
            </div>
          </div>

          <div className="space-y-2">
            <button
              onClick={() => window.open(participantUrl(createdId), '_blank')}
              className="w-full py-3 rounded-xl bg-muted/40 hover:bg-muted text-sm font-medium text-foreground transition-all duration-200"
            >
              Preview as participant
            </button>
            <button
              onClick={() => navigate('/dashboard')}
              className="w-full py-3 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground font-medium text-sm transition-all duration-200"
            >
              Back to dashboard
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto animate-fade-in">
      <div className="max-w-2xl mx-auto px-6 py-10">
        {/* Header */}
        <div className="mb-10">
          <h1 className="text-2xl font-semibold text-foreground tracking-tight">
            New Interview
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Set up your research session
          </p>
        </div>

        <div className="space-y-8">
          {/* Provider */}
          <Section label="AI Provider">
            <div className="flex gap-2">
              {PROVIDERS.map((p) => (
                <button
                  key={p.id}
                  onClick={() => {
                    setProvider(p.id);
                    setModel(p.models[0].id);
                  }}
                  className={`flex-1 text-center px-3 py-2.5 rounded-xl text-[13px] font-medium transition-all duration-200 ${
                    provider === p.id
                      ? 'bg-primary text-primary-foreground'
                      : 'bg-muted/40 text-muted-foreground hover:bg-muted hover:text-foreground'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </Section>

          {/* Model */}
          <Section label="Model">
            <select
              value={model}
              onChange={(e) => setModel(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-muted/40 hover:bg-muted text-sm text-foreground border-0 focus:outline-none focus:ring-2 focus:ring-ring cursor-pointer transition-colors"
            >
              {currentProvider.models.map((m) => (
                <option key={m.id} value={m.id}>{m.label}</option>
              ))}
            </select>
          </Section>

          {/* API Key */}
          <Section label="API Key" hint={apiKey.trim() ? 'Saved' : undefined} hintColor="text-emerald-500">
            <input
              type="password"
              value={apiKey}
              onChange={(e) => { setApiKey(e.target.value); if (errors.apiKey) setErrors((p) => ({ ...p, apiKey: undefined })); }}
              placeholder={currentProvider.placeholder || 'Paste your API key'}
              className="w-full px-3.5 py-2.5 rounded-xl bg-muted/40 hover:bg-muted focus:bg-muted text-sm text-foreground placeholder:text-muted-foreground border-0 focus:outline-none focus:ring-2 focus:ring-ring transition-colors"
            />
            {errors.apiKey && <p className="mt-1.5 text-xs text-destructive">{errors.apiKey}</p>}
          </Section>

          {/* Research Goal */}
          <Section label="Research Goal">
            <textarea
              value={researchGoal}
              onChange={(e) => { setResearchGoal(e.target.value); if (errors.researchGoal) setErrors((p) => ({ ...p, researchGoal: undefined })); }}
              placeholder="e.g. Understand why users abandon their cart during checkout"
              rows={2}
              className="w-full px-3.5 py-2.5 rounded-xl bg-muted/40 hover:bg-muted focus:bg-muted text-sm text-foreground placeholder:text-muted-foreground border-0 focus:outline-none focus:ring-2 focus:ring-ring resize-none transition-colors"
            />
            {errors.researchGoal && <p className="mt-1.5 text-xs text-destructive">{errors.researchGoal}</p>}
          </Section>

          {/* Product */}
          <Section label="Product / App" optional>
            <input
              value={product}
              onChange={(e) => setProduct(e.target.value)}
              placeholder="e.g. Shopify mobile app, our checkout flow"
              className="w-full px-3.5 py-2.5 rounded-xl bg-muted/40 hover:bg-muted focus:bg-muted text-sm text-foreground placeholder:text-muted-foreground border-0 focus:outline-none focus:ring-2 focus:ring-ring transition-colors"
            />
          </Section>

          {/* Competitors */}
          <Section label="Competitors" optional>
            <input
              value={competitors}
              onChange={(e) => setCompetitors(e.target.value)}
              placeholder="e.g. Amazon, Etsy, eBay"
              className="w-full px-3.5 py-2.5 rounded-xl bg-muted/40 hover:bg-muted focus:bg-muted text-sm text-foreground placeholder:text-muted-foreground border-0 focus:outline-none focus:ring-2 focus:ring-ring transition-colors"
            />
          </Section>

          {/* Persona */}
          <Section label="Target Persona" optional>
            <input
              value={persona}
              onChange={(e) => setPersona(e.target.value)}
              placeholder="e.g. Mobile-first shoppers aged 25-34"
              className="w-full px-3.5 py-2.5 rounded-xl bg-muted/40 hover:bg-muted focus:bg-muted text-sm text-foreground placeholder:text-muted-foreground border-0 focus:outline-none focus:ring-2 focus:ring-ring transition-colors"
            />
          </Section>

          {/* Interview Type */}
          <Section label="Interview Type">
            <div className="grid grid-cols-2 gap-2">
              {INTERVIEW_TYPES.map((t) => (
                <button
                  key={t.id}
                  onClick={() => setInterviewType(t.id)}
                  className={`text-left px-4 py-3.5 rounded-xl transition-all duration-200 text-sm ${
                    interviewType === t.id
                      ? 'bg-primary text-primary-foreground'
                      : 'bg-muted/40 hover:bg-muted'
                  }`}
                >
                  <span className="text-base">{t.icon}</span>
                  <p className={`font-semibold mt-1 text-[13px] ${
                    interviewType === t.id ? 'text-primary-foreground' : 'text-foreground'
                  }`}>
                    {t.label}
                  </p>
                  <p className={`text-[11px] mt-0.5 leading-snug ${
                    interviewType === t.id ? 'text-primary-foreground/80' : 'text-muted-foreground'
                  }`}>{t.description}</p>
                </button>
              ))}
            </div>
          </Section>

          {/* Depth */}
          <Section label="Interview Depth">
            <div className="flex gap-2">
              {INTERVIEW_DEPTHS.map((d) => (
                <button
                  key={d.id}
                  onClick={() => setDepth(d.id)}
                  className={`flex-1 text-center px-3 py-3 rounded-xl transition-all duration-200 text-sm ${
                    depth === d.id
                      ? 'bg-primary text-primary-foreground'
                      : 'bg-muted/40 hover:bg-muted'
                  }`}
                >
                  <p className={`font-semibold text-[13px] ${
                    depth === d.id ? 'text-primary-foreground' : 'text-foreground'
                  }`}>
                    {d.label}
                  </p>
                  <p className={`text-[11px] mt-0.5 ${
                    depth === d.id ? 'text-primary-foreground/80' : 'text-muted-foreground'
                  }`}>~{DEPTH_QUESTIONS[d.id]} questions</p>
                </button>
              ))}
            </div>
          </Section>

          {/* System Prompt (collapsible) */}
          <div>
            <button
              onClick={() => setShowPrompt(!showPrompt)}
              className="flex items-center gap-1.5 text-[13px] text-muted-foreground hover:text-foreground transition-colors"
            >
              <svg className={`w-3.5 h-3.5 transition-transform duration-200 ${showPrompt ? 'rotate-90' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
              </svg>
              Advanced: Edit system prompt
            </button>
            {showPrompt && (
              <div className="mt-3 space-y-2 animate-fade-in">
                <div className="flex justify-end">
                  <button onClick={resetSystemPrompt} className="text-[11px] text-muted-foreground hover:text-foreground transition-colors">
                    Reset to default
                  </button>
                </div>
                <textarea
                  value={systemPrompt}
                  onChange={(e) => setSystemPrompt(e.target.value)}
                  rows={10}
                  className="w-full px-3.5 py-3 rounded-xl bg-muted/40 hover:bg-muted focus:bg-muted text-xs text-foreground border-0 focus:outline-none focus:ring-2 focus:ring-ring resize-none font-mono leading-relaxed transition-colors"
                />
                <p className="text-[11px] text-muted-foreground text-right">{systemPrompt.length} chars</p>
              </div>
            )}
          </div>

          {/* Start */}
          <button
            onClick={handleStart}
            className="w-full py-3.5 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground font-medium text-sm transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
          >
            Create Interview
          </button>
        </div>
      </div>
    </div>
  );
}

function Section({ label, optional, hint, hintColor, children }) {
  return (
    <div>
      <div className="flex items-center gap-2 mb-2">
        <label className="text-[13px] font-medium text-foreground">{label}</label>
        {optional && <span className="text-[11px] text-muted-foreground">Optional</span>}
        {hint && <span className={`text-[11px] ${hintColor || 'text-muted-foreground'}`}>{hint}</span>}
      </div>
      {children}
    </div>
  );
}
