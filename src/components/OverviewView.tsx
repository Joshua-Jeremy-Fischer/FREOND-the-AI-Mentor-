import { useState } from 'react';
import { ArrowRight, ShieldCheck, Layers, FolderGit2, Terminal } from 'lucide-react';
import { AppView } from '../types';
import { EVALUATION_BENCHMARKS } from '../data/architecture';

interface OverviewViewProps {
  onNavigate: (view: AppView) => void;
}

const HERO_IMAGE_PATH = '/src/assets/images/sentinel_mesh_architecture_1798507630075.jpg';

export function OverviewView({ onNavigate }: OverviewViewProps) {
  const [imageError, setImageError] = useState(false);

  return (
    <div className="mx-auto max-w-7xl px-6 py-10 space-y-12">
      {/* Focal Split Hero */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        <div className="lg:col-span-7 flex flex-col justify-between bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-8">
          <div className="space-y-5">
            <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-slate-500 dark:text-slate-400">
              <span>Public Engineering Showcase</span>
              <span aria-hidden="true">·</span>
              <span>Zero Proprietary Source Exposure</span>
              <span aria-hidden="true">·</span>
              <span>100% Synthetic Simulation</span>
            </div>

            <h1 className="font-display text-3xl sm:text-4xl lg:text-[42px] font-bold tracking-tight text-slate-900 dark:text-slate-50 leading-[1.12] text-balance">
              Prove Agentic AI security capabilities without exposing source code.
            </h1>

            <p className="text-base text-slate-600 dark:text-slate-300 leading-relaxed max-w-2xl">
              Freond demonstrates how autonomous security guardrails detect indirect prompt
              injection, block unauthorized tool chaining, and coordinate forward-only containment—all
              verified through a live synthetic incident workbench and an exportable IP-safe GitHub
              repository layout.
            </p>
          </div>

          <div className="pt-8 mt-8 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={() => onNavigate('incident-lab')}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
            >
              <span>Launch Incident Lab</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={() => onNavigate('repo-exporter')}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-slate-800 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
            >
              <span>Customize Repo Exporter</span>
            </button>
          </div>
        </div>

        <div className="lg:col-span-5 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden flex flex-col">
          {!imageError ? (
            <img
              src={HERO_IMAGE_PATH}
              alt="Isometric architectural diagram showing isolated AI agent runtimes, policy guardrail firewall, and encrypted telemetry routing channels"
              referrerPolicy="no-referrer"
              onError={() => setImageError(true)}
              className="w-full h-72 lg:h-full object-cover"
            />
          ) : (
            <div className="w-full h-72 lg:h-full flex flex-col items-center justify-center p-8 text-center bg-gradient-to-br from-slate-100 to-slate-200 dark:from-slate-900 dark:to-slate-800">
              <Layers className="w-10 h-10 text-blue-600 mb-3" aria-hidden="true" />
              <p className="font-display font-semibold text-slate-900 dark:text-slate-100">
                Decoupled Multi-Plane Security Topology
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-xs">
                Isolated Agent Runtime · Policy Intercept · Scoped Tool Proxy · Telemetry Ledger
              </p>
            </div>
          )}
        </div>
      </section>

      {/* Full-Width 4-Column Quantitative Proof Strip */}
      <section aria-label="Synthetic Evaluation Summary">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-200 dark:divide-slate-800">
          {EVALUATION_BENCHMARKS.map((item) => (
            <div key={item.metric} className="p-6 space-y-1.5">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                {item.metric}
              </p>
              <p className="font-mono text-2xl font-semibold text-slate-900 dark:text-slate-50 tabular-nums">
                {item.measuredValue}
              </p>
              <p className="text-xs text-slate-600 dark:text-slate-300">
                {item.baselineComparison}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Three Pillars: What It Does, How It's Designed, Why It's Valuable */}
      <section className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-1">
            <h2 className="font-display text-2xl font-semibold text-slate-900 dark:text-slate-50">
              Three ways to verify engineering depth without leaking IP
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400 max-w-2xl">
              Every module below is interactive, grounded in synthetic test harnesses, and audited
              to separate publicly verifiable contracts from proprietary engine internals.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <article className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 flex flex-col justify-between gap-6">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs font-medium text-slate-500 dark:text-slate-400">
                  01. Live Incident Simulation
                </span>
                <Terminal className="w-4 h-4 text-blue-600 dark:text-blue-400" aria-hidden="true" />
              </div>
              <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
                What the system does
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                Step through two realistic synthetic Agentic AI incidents, inspect raw JSON
                telemetry, pin forensic evidence with analyst notes, execute simulated containment
                playbooks, and export a dynamic Post-Mortem report.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('incident-lab')}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 cursor-pointer whitespace-nowrap w-fit"
            >
              <span>Open Incident Lab</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </article>

          <article className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 flex flex-col justify-between gap-6">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs font-medium text-slate-500 dark:text-slate-400">
                  02. Decoupled Control Planes
                </span>
                <ShieldCheck className="w-4 h-4 text-blue-600 dark:text-blue-400" aria-hidden="true" />
              </div>
              <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
                How it is architected
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                Inspect all five isolated architectural planes, examine sanitized TypeScript
                interface contracts, review fail-closed guarantees, and audit the exact line
                between public proof and private intellectual property.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('architecture')}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 cursor-pointer whitespace-nowrap w-fit"
            >
              <span>Explore Architecture</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </article>

          <article className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 flex flex-col justify-between gap-6">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs font-medium text-slate-500 dark:text-slate-400">
                  03. GitHub Showcase Kit
                </span>
                <FolderGit2 className="w-4 h-4 text-blue-600 dark:text-blue-400" aria-hidden="true" />
              </div>
              <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
                Why it accelerates trust
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                Configure your own project metadata, preview every IP-safe markdown, JSON trace,
                and CI secret-hygiene workflow live, run pre-export placeholder verification, and
                download a publication-ready GitHub repository ZIP.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('repo-exporter')}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 cursor-pointer whitespace-nowrap w-fit"
            >
              <span>Build Showcase Repo</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </article>
        </div>
      </section>

      {/* Grounded Synthetic Benchmark Matrix */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2">
          <h2 className="font-display text-xl font-semibold text-slate-900 dark:text-slate-50">
            Synthetic Evaluation Harness Benchmarks
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Measured on isolated synthetic replay workloads · Zero customer data
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 text-xs font-medium text-slate-500 dark:text-slate-400">
                  <th className="py-3 px-5">Evaluation Metric</th>
                  <th className="py-3 px-5 text-right">Measured Value</th>
                  <th className="py-3 px-5">Control Baseline</th>
                  <th className="py-3 px-5">Test Harness Context</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-sm">
                {EVALUATION_BENCHMARKS.map((row) => (
                  <tr
                    key={row.metric}
                    className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                  >
                    <td className="py-3.5 px-5 font-medium text-slate-900 dark:text-slate-100">
                      {row.metric}
                    </td>
                    <td className="py-3.5 px-5 text-right font-mono font-semibold text-slate-900 dark:text-slate-50 tabular-nums">
                      {row.measuredValue}
                    </td>
                    <td className="py-3.5 px-5 text-slate-600 dark:text-slate-300">
                      {row.baselineComparison}
                    </td>
                    <td className="py-3.5 px-5 text-xs text-slate-500 dark:text-slate-400">
                      {row.harnessContext}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </div>
  );
}
