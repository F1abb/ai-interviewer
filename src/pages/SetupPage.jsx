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
      <div className="flex-1 overflow-y-auto">
        <div className="max-w-xl mx-auto px-6 py-12">
          <div className="text-center mb-8">
            <div className="w-14 h-14 mx-auto mb-5 rounded-full bg-emerald-100 dark:bg-emerald-900/30 flex items-center justify-center">
              <svg className="w-7 h-7 text-emerald-600 dark:text-emerald-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <h1 className="text-2xl font-semibold text-surface-900 dark:text-white tracking-tight">
              Interview ready
            </h1>
            <p className="mt-2 text-sm text-surface-500 dark:text-surface-400">
              Share this link with your participant to begin
            </p>
          </div>

          <div className="p-4 rounded-2xl border border-surface-200 dark:border-surface-700 bg-surface-50 dark:bg-surface-900/50 mb-6">
            <p className="text-[11px] font-medium text-surface-400 dark:text-surface-500 uppercase tracking-widest mb-2">
              Participant link
            </p>
            <div className="flex items-center gap-2">
              <input
                readOnly
                value={participantUrl(createdId)}
                className="flex-1 bg-transparent text-[13px] text-surface-700 dark:text-surface-300 font-mono truncate focus:outline-none"
                onFocus={(e) => e.target.select()}
              />
              <button
                onClick={copyLink}
                className="flex-shrink-0 px-3 py-1.5 rounded-lg bg-primary-600 hover:bg-primary-700 text-white text-[12px] font-medium transition-colors"
              >
                {copied ? 'Copied!' : 'Copy'}
              </button>
            </div>
          </div>

          <div className="space-y-2">
            <button
              onClick={() => window.open(participantUrl(createdId), '_blank')}
              className="w-full py-3 rounded-xl border border-surface-200 dark:border-surface-700 text-sm font-medium text-surface-700 dark:text-surface-300 hover:border-primary-400 dark:hover:border-primary-500 transition-colors"
            >
              Preview as participant
            </button>
            <button
              onClick={() => navigate('/dashboard')}
              className="w-full py-3 rounded-xl bg-primary-600 hover:bg-primary-700 text-white font-medium text-sm transition-colors"
            >
              Back to dashboard
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="max-w-2xl mx-auto px-6 py-10">
        {/* Header */}
        <div className="mb-10">
          <h1 className="text-xl font-semibold text-surface-900 dark:text-white tracking-tight">
            New Interview
          </h1>
          <p className="mt-1 text-sm text-surface-400 dark:text-surface-500">
            Set up your research session
          </p>
        </div>

        <div className="space-y-8">
          {/* Provider + Model */}
          <Section label="AI Provider">
            <div className="flex gap-2">
              {PROVIDERS.map((p) => (
                <button
                  key={p.id}
                  onClick={() => {
                    setProvider(p.id);
                    setModel(p.models[0].id);
                  }}
                  className={`flex-1 text-center px-3 py-2 rounded-xl border text-[13px] font-medium transition-all ${
                    provider === p.id
                      ? 'border-primary-500 bg-primary-50 text-primary-700 dark:bg-primary-900/15 dark:border-primary-400 dark:text-primary-300 ring-1 ring-primary-500/20'
                      : 'border-surface-200 dark:border-surface-700 text-surface-600 dark:text-surface-400 hover:border-surface-300 dark:hover:border-surface-600'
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
              className="input-field appearance-none cursor-pointer"
            >
              {currentProvider.models.map((m) => (
                <option key={m.id} value={m.id}>{m.label}</option>
              ))}
            </select>
          </Section>

          {/* API Key */}
          <Section label="API Key" hint={apiKey.trim() ? 'Key saved' : undefined} hintColor="text-emerald-500">
            <input
              type="password"
              value={apiKey}
              onChange={(e) => { setApiKey(e.target.value); if (errors.apiKey) setErrors((p) => ({ ...p, apiKey: undefined })); }}
              placeholder={currentProvider.placeholder || 'Paste your API key'}
              className="input-field"
            />
            {errors.apiKey && <p className="mt-1.5 text-xs text-red-500">{errors.apiKey}</p>}
          </Section>

          {/* Research Goal */}
          <Section label="Research Goal">
            <textarea
              value={researchGoal}
              onChange={(e) => { setResearchGoal(e.target.value); if (errors.researchGoal) setErrors((p) => ({ ...p, researchGoal: undefined })); }}
              placeholder="e.g. Understand why users abandon their cart during checkout"
              rows={2}
              className="input-field resize-none"
            />
            {errors.researchGoal && <p className="mt-1.5 text-xs text-red-500">{errors.researchGoal}</p>}
          </Section>

          {/* Product */}
          <Section label="Product / App" optional>
            <input
              value={product}
              onChange={(e) => setProduct(e.target.value)}
              placeholder="e.g. Shopify mobile app, our checkout flow"
              className="input-field"
            />
          </Section>

          {/* Competitors */}
          <Section label="Competitors" optional>
            <input
              value={competitors}
              onChange={(e) => setCompetitors(e.target.value)}
              placeholder="e.g. Amazon, Etsy, eBay"
              className="input-field"
            />
          </Section>

          {/* Persona */}
          <Section label="Target Persona" optional>
            <input
              value={persona}
              onChange={(e) => setPersona(e.target.value)}
              placeholder="e.g. Mobile-first shoppers aged 25-34"
              className="input-field"
            />
          </Section>

          {/* Interview Type */}
          <Section label="Interview Type">
            <div className="grid grid-cols-2 gap-2">
              {INTERVIEW_TYPES.map((t) => (
                <button
                  key={t.id}
                  onClick={() => setInterviewType(t.id)}
                  className={`text-left px-3.5 py-3 rounded-xl border transition-all text-sm ${
                    interviewType === t.id
                      ? 'border-primary-500 bg-primary-50 dark:bg-primary-900/15 dark:border-primary-400 ring-1 ring-primary-500/20'
                      : 'border-surface-200 dark:border-surface-700 hover:border-surface-300 dark:hover:border-surface-600'
                  }`}
                >
                  <span className="text-base">{t.icon}</span>
                  <p className={`font-medium mt-1 text-[13px] ${
                    interviewType === t.id ? 'text-primary-700 dark:text-primary-300' : 'text-surface-800 dark:text-surface-200'
                  }`}>
                    {t.label}
                  </p>
                  <p className="text-[11px] text-surface-400 dark:text-surface-500 mt-0.5 leading-snug">{t.description}</p>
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
                  className={`flex-1 text-center px-3 py-2.5 rounded-xl border transition-all text-sm ${
                    depth === d.id
                      ? 'border-primary-500 bg-primary-50 dark:bg-primary-900/15 dark:border-primary-400 ring-1 ring-primary-500/20'
                      : 'border-surface-200 dark:border-surface-700 hover:border-surface-300 dark:hover:border-surface-600'
                  }`}
                >
                  <p className={`font-medium text-[13px] ${
                    depth === d.id ? 'text-primary-700 dark:text-primary-300' : 'text-surface-800 dark:text-surface-200'
                  }`}>
                    {d.label}
                  </p>
                  <p className="text-[11px] text-surface-400 dark:text-surface-500 mt-0.5">~{DEPTH_QUESTIONS[d.id]} questions</p>
                </button>
              ))}
            </div>
          </Section>

          {/* System Prompt (collapsible) */}
          <div>
            <button
              onClick={() => setShowPrompt(!showPrompt)}
              className="flex items-center gap-1.5 text-[13px] text-surface-400 dark:text-surface-500 hover:text-surface-600 dark:hover:text-surface-300 transition-colors"
            >
              <svg className={`w-3.5 h-3.5 transition-transform ${showPrompt ? 'rotate-90' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
              </svg>
              Advanced: Edit system prompt
            </button>
            {showPrompt && (
              <div className="mt-3 space-y-2 animate-fade-in">
                <div className="flex justify-end">
                  <button onClick={resetSystemPrompt} className="text-[11px] text-surface-400 hover:text-surface-600 dark:hover:text-surface-300 transition-colors">
                    Reset to default
                  </button>
                </div>
                <textarea
                  value={systemPrompt}
                  onChange={(e) => setSystemPrompt(e.target.value)}
                  rows={10}
                  className="input-field resize-none font-mono text-xs leading-relaxed"
                />
                <p className="text-[11px] text-surface-400 text-right">{systemPrompt.length} chars</p>
              </div>
            )}
          </div>

          {/* Start */}
          <button
            onClick={handleStart}
            className="w-full py-3 rounded-xl bg-primary-600 hover:bg-primary-700 text-white font-medium text-sm transition-colors focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2 dark:focus:ring-offset-surface-950"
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
        <label className="text-[13px] font-medium text-surface-700 dark:text-surface-300">{label}</label>
        {optional && <span className="text-[11px] text-surface-400">Optional</span>}
        {hint && <span className={`text-[11px] ${hintColor || 'text-surface-400'}`}>{hint}</span>}
      </div>
      {children}
    </div>
  );
}
