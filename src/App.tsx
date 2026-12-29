import { useEffect, useMemo, useState } from 'react';
import { Moon, Sun, Check, Mic } from 'lucide-react';
import { AppView } from './types';
import { OverviewView } from './components/OverviewView';
import { IncidentLabView } from './components/IncidentLabView';
import { ArchitectureView } from './components/ArchitectureView';
import { RepoExporterView } from './components/RepoExporterView';
import { VoiceAnalystPanel } from './components/VoiceAnalystPanel';

const THEME_STORAGE_KEY = 'sentinelmesh_theme_v1';

const NAV_ITEMS: Array<{ id: AppView; label: string }> = [
  { id: 'overview', label: 'Overview' },
  { id: 'incident-lab', label: 'Incident Lab' },
  { id: 'architecture', label: 'Architecture' },
  { id: 'repo-exporter', label: 'Repo Exporter' },
];

const VIEW_BREADCRUMB: Record<AppView, string> = {
  overview: 'Executive & Technical Overview',
  'incident-lab': 'Interactive Incident Lab',
  architecture: 'Control Plane Architecture',
  'repo-exporter': 'Public Repository Exporter',
};

const VIEW_VOICE_CONTEXT: Record<AppView, string> = {
  overview:
    'The user is on the Executive & Technical Overview showing Freond synthetic benchmarks (18.4 ms p95 policy latency, 98.6% indirect injection recall, 100% unauthorized tool-chain block rate, 1.8s simulated containment) and the 3 IP-safe showcase pillars.',
  'incident-lab':
    'The user is in the Interactive Incident Lab investigating synthetic Agentic AI security incidents (INC-2026-0418 Indirect Prompt Injection & Tool Chaining, or INC-2026-0512 Over-Privileged MCP Credential Drift) with live telemetry stream, forensic inspector, evidence pinning, forward-only simulated containment playbooks, and dynamic Post-Mortem Markdown export.',
  architecture:
    'The user is in the Architecture Explorer inspecting the 5 decoupled planes (01 Agent Runtime, 02 Policy & Guardrail Intercept, 03 Scoped Tool Proxy & MCP Broker, 04 Telemetry & Forensic Lineage, 05 Egress & Containment Sandbox), their sanitized TypeScript interface contracts, and the Public vs. Proprietary IP Boundary Matrix.',
  'repo-exporter':
    'The user is in the Customizable GitHub Repository Exporter configuring project metadata, sanitized repo slugs, IP redaction policy, and downloading a pre-validated IP-safe showcase repository ZIP archive.',
};

function getInitialDarkMode(): boolean {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'dark') return true;
    if (saved === 'light') return false;
  } catch {
    // Default to crisp light technical workbench
  }
  return false;
}

export default function App() {
  const [activeView, setActiveView] = useState<AppView>('overview');
  const [isDark, setIsDark] = useState<boolean>(getInitialDarkMode);
  const [isVoiceOpen, setIsVoiceOpen] = useState<boolean>(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem(THEME_STORAGE_KEY, isDark ? 'dark' : 'light');
    } catch {
      // Ignore storage errors
    }
  }, [isDark]);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = window.setTimeout(() => setToastMessage(null), 3000);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);

  const handleNavigate = (view: AppView) => {
    setActiveView(view);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const voiceContextSummary = useMemo(() => VIEW_VOICE_CONTEXT[activeView], [activeView]);

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-40 bg-white/95 dark:bg-slate-950/95 backdrop-blur border-b border-slate-200 dark:border-slate-800">
        <div className="mx-auto max-w-7xl px-6 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line wordmark */}
          <button
            type="button"
            onClick={() => handleNavigate('overview')}
            className="font-display text-lg font-bold tracking-tight text-slate-900 dark:text-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
          >
            Freond
          </button>

          {/* Zone 2: 4 single-line text nav links */}
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-7 text-sm font-medium"
          >
            {NAV_ITEMS.map((item) => {
              const isActive = activeView === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavigate(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isActive
                      ? 'border-blue-600 text-slate-900 dark:text-slate-50 font-semibold'
                      : 'border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 1 primary CTA */}
          <div className="shrink-0">
            <button
              type="button"
              onClick={() =>
                handleNavigate(activeView === 'repo-exporter' ? 'incident-lab' : 'repo-exporter')
              }
              className="px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
            >
              {activeView === 'repo-exporter' ? 'Open Incident Lab' : 'Export Repo Kit'}
            </button>
          </div>
        </div>
      </header>

      {/* Workspace Sub-Toolbar (Contextual Breadcrumb + Mobile Nav + Voice Analyst + Light/Dark Switch) */}
      <div className="border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/60">
        <div className="mx-auto max-w-7xl px-6 py-2.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 min-w-0">
            <span className="font-medium text-slate-700 dark:text-slate-300">Public Showcase</span>
            <span aria-hidden="true">/</span>
            <span className="truncate">{VIEW_BREADCRUMB[activeView]}</span>
          </div>

          <div className="flex items-center gap-2.5">
            {/* Compact Mobile View Switcher */}
            <div className="flex md:hidden items-center gap-1">
              {NAV_ITEMS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavigate(item.id)}
                  className={`px-2 py-1 text-xs font-medium rounded-md whitespace-nowrap cursor-pointer ${
                    activeView === item.id
                      ? 'bg-slate-900 dark:bg-blue-600 text-white'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>

            {/* Live AI Voice Analyst Trigger */}
            <button
              type="button"
              onClick={() => setIsVoiceOpen((prev) => !prev)}
              aria-expanded={isVoiceOpen}
              className={`inline-flex items-center gap-1.5 px-3 py-1 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                isVoiceOpen
                  ? 'bg-blue-600 text-white'
                  : 'text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-950/60 hover:bg-blue-100 dark:hover:bg-blue-900/60 border border-blue-200 dark:border-blue-800'
              }`}
            >
              <Mic className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{isVoiceOpen ? 'Hide Voice Mentor' : 'AI Voice Mentor'}</span>
            </button>

            {/* Workspace Toolbar Theme Switch */}
            <button
              type="button"
              onClick={() => setIsDark((prev) => !prev)}
              aria-label={isDark ? 'Switch to light workbench theme' : 'Switch to dark workbench theme'}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              {isDark ? (
                <>
                  <Sun className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Light Theme</span>
                </>
              ) : (
                <>
                  <Moon className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Dark Theme</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Main Content Viewport */}
      <main className="flex-1">
        {activeView === 'overview' && <OverviewView onNavigate={handleNavigate} />}
        {activeView === 'incident-lab' && <IncidentLabView onToast={setToastMessage} />}
        {activeView === 'architecture' && <ArchitectureView onNavigate={handleNavigate} />}
        {activeView === 'repo-exporter' && <RepoExporterView onToast={setToastMessage} />}
      </main>

      {/* Quiet Editorial Footer */}
      <footer className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 mt-12">
        <div className="mx-auto max-w-7xl px-6 py-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500 dark:text-slate-400">
          <p>
            Freond Public Engineering Showcase · All incident telemetry is synthetic and all
            defensive actions are simulated.
          </p>
          <div className="flex items-center gap-5">
            {NAV_ITEMS.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavigate(item.id)}
                className="hover:text-slate-900 dark:hover:text-slate-200 transition-colors cursor-pointer whitespace-nowrap"
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>
      </footer>

      {/* Live Bidirectional Voice Panel */}
      <VoiceAnalystPanel
        isOpen={isVoiceOpen}
        onClose={() => setIsVoiceOpen(false)}
        contextSummary={voiceContextSummary}
        onToast={setToastMessage}
      />

      {/* Non-intrusive Toast Notification */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 left-5 z-50 flex items-center gap-2 px-4 py-2.5 text-xs font-medium text-white bg-slate-900 dark:bg-slate-800 border border-slate-700 rounded-lg shadow-lg"
        >
          <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" aria-hidden="true" />
          <span>{toastMessage}</span>
        </div>
      )}
    </div>
  );
}
