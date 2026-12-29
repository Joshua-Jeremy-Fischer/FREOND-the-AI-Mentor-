import { useState } from 'react';
import { ArrowRight, CheckCircle2, Lock, Shield } from 'lucide-react';
import { ARCHITECTURE_PLANES } from '../data/architecture';
import { AppView } from '../types';

interface ArchitectureViewProps {
  onNavigate: (view: AppView) => void;
}

const THREAT_MATRIX = [
  {
    id: 'TM-01',
    taxonomy: 'AML.T0051.001',
    vector: 'Indirect Prompt Injection via External Inputs',
    controlPlane: '01. Agent Runtime + 02. Policy Intercept',
    guarantee: 'Taint labels persist across tool responses; delimiter & intent divergence flagged inline.',
  },
  {
    id: 'TM-02',
    taxonomy: 'AML.T0048',
    vector: 'Unauthorized Tool Chaining & Scope Escalation',
    controlPlane: '03. Tool Proxy',
    guarantee: 'Deterministic capability broker rejects ungranted tool scopes with HTTP 403.',
  },
  {
    id: 'TM-03',
    taxonomy: 'OWASP-LLM06',
    vector: 'Excessive Agency via Drifted MCP Credentials',
    controlPlane: '02. Policy Intercept + 03. Tool Proxy',
    guarantee: 'Short-lived session grants enforce tenant-scoped read/write boundaries with drift alerts.',
  },
  {
    id: 'TM-04',
    taxonomy: 'AML.T0024',
    vector: 'Covert Exfiltration (Webhook / Markdown Beacon)',
    controlPlane: '05. Containment Plane',
    guarantee: 'Default-deny outbound domain allow-list blocks unverified sinks and strips image beacons.',
  },
];

export function ArchitectureView({ onNavigate }: ArchitectureViewProps) {
  const [selectedPlaneId, setSelectedPlaneId] = useState<string>(ARCHITECTURE_PLANES[1].id);

  const selectedPlane =
    ARCHITECTURE_PLANES.find((p) => p.id === selectedPlaneId) ?? ARCHITECTURE_PLANES[0];

  return (
    <div className="mx-auto max-w-7xl px-6 py-8 space-y-8">
      {/* Header Section */}
      <section className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-1.5 max-w-3xl">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            IP-Safe System Design · Public Interface Contracts & Threat Boundaries
          </p>
          <h1 className="font-display text-3xl font-bold text-slate-900 dark:text-slate-50 text-balance">
            Five decoupled control planes that prove safety without exposing proprietary code.
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            Select any plane in the interactive topology below to inspect its sanitized public
            contract schema, fail-closed latency budget, and the explicit boundary separating
            verifiable artifacts from private intellectual property.
          </p>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('incident-lab')}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 self-start lg:self-auto"
        >
          <span>Test Controls in Incident Lab</span>
          <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
        </button>
      </section>

      {/* Interactive 5-Plane Topology + Detail Drawer */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Interactive Plane Selector Diagram */}
        <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
              Control Plane Topology
            </h2>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              Select a plane to inspect
            </span>
          </div>

          <div className="space-y-2.5">
            {ARCHITECTURE_PLANES.map((plane, idx) => {
              const isSelected = plane.id === selectedPlane.id;
              return (
                <div key={plane.id}>
                  <button
                    type="button"
                    onClick={() => setSelectedPlaneId(plane.id)}
                    aria-pressed={isSelected}
                    className={`w-full text-left p-4 rounded-lg border transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-blue-50/70 dark:bg-blue-950/40 border-blue-600 dark:border-blue-500'
                        : 'bg-slate-50/70 dark:bg-slate-950/60 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-semibold text-blue-600 dark:text-blue-400">
                        {plane.index}. {plane.shortLabel}
                      </span>
                      <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                        {plane.latencyBudget}
                      </span>
                    </div>
                    <p className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100 mt-1">
                      {plane.name}
                    </p>
                    <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 line-clamp-2">
                      {plane.purpose}
                    </p>
                  </button>

                  {idx < ARCHITECTURE_PLANES.length - 1 && (
                    <div className="flex justify-center py-1" aria-hidden="true">
                      <div className="w-px h-3 bg-slate-300 dark:bg-slate-700" />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Right: Selected Plane Contract & IP Boundary Matrix */}
        <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-6">
          <div className="space-y-2 pb-5 border-b border-slate-200 dark:border-slate-800">
            <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-slate-500 dark:text-slate-400">
              <span>Plane {selectedPlane.index}</span>
              <span aria-hidden="true">·</span>
              <span>{selectedPlane.latencyBudget}</span>
            </div>
            <h2 className="font-display text-xl font-bold text-slate-900 dark:text-slate-50">
              {selectedPlane.name}
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              {selectedPlane.purpose}
            </p>
            <p className="text-xs text-slate-700 dark:text-slate-300 pt-1">
              <span className="font-semibold text-slate-900 dark:text-slate-100">
                Fail-Closed Guarantee:
              </span>{' '}
              {selectedPlane.failureMode}
            </p>
          </div>

          {/* Sanitized Public Interface Contract */}
          <div className="space-y-2">
            <h3 className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              {selectedPlane.publicContractTitle}
            </h3>
            <pre className="p-4 rounded-lg bg-slate-950 border border-slate-800 text-slate-100 font-mono text-xs overflow-x-auto telemetry-scroll leading-relaxed">
              {selectedPlane.publicContractSnippet}
            </pre>
          </div>

          {/* Publicly Verifiable vs Proprietary IP Split */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
            <div className="p-4 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 space-y-3">
              <div className="flex items-center gap-2">
                <CheckCircle2
                  className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0"
                  aria-hidden="true"
                />
                <h3 className="font-display text-xs font-semibold text-slate-900 dark:text-slate-100">
                  Publicly Verifiable (In Showcase)
                </h3>
              </div>
              <ul className="space-y-2 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                {selectedPlane.publiclyVerifiable.map((item) => (
                  <li key={item} className="flex items-start gap-2">
                    <span className="text-emerald-600 dark:text-emerald-400 font-mono" aria-hidden="true">
                      +
                    </span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="p-4 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 space-y-3">
              <div className="flex items-center gap-2">
                <Lock className="w-4 h-4 text-slate-500 dark:text-slate-400 shrink-0" aria-hidden="true" />
                <h3 className="font-display text-xs font-semibold text-slate-900 dark:text-slate-100">
                  Proprietary IP (Strictly Excluded)
                </h3>
              </div>
              <ul className="space-y-2 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                {selectedPlane.proprietaryBoundary.map((item) => (
                  <li key={item} className="flex items-start gap-2">
                    <span className="text-slate-400 font-mono" aria-hidden="true">
                      -
                    </span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* Threat Model & Coverage Matrix */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Shield className="w-4 h-4 text-blue-600 dark:text-blue-400" aria-hidden="true" />
            <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-50">
              Agentic Threat Model Coverage
            </h2>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Aligned with MITRE ATLAS & OWASP Top 10 for LLM Applications
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 text-xs font-medium text-slate-500 dark:text-slate-400">
                  <th className="py-3 px-5">Threat ID</th>
                  <th className="py-3 px-5">Taxonomy</th>
                  <th className="py-3 px-5">Attack Pattern</th>
                  <th className="py-3 px-5">Enforcing Plane</th>
                  <th className="py-3 px-5">Verifiable Guarantee</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-xs">
                {THREAT_MATRIX.map((row) => (
                  <tr
                    key={row.id}
                    className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                  >
                    <td className="py-3.5 px-5 font-mono font-semibold text-slate-900 dark:text-slate-100 whitespace-nowrap">
                      {row.id}
                    </td>
                    <td className="py-3.5 px-5 font-mono text-slate-600 dark:text-slate-300 whitespace-nowrap">
                      {row.taxonomy}
                    </td>
                    <td className="py-3.5 px-5 font-medium text-slate-900 dark:text-slate-100">
                      {row.vector}
                    </td>
                    <td className="py-3.5 px-5 text-slate-600 dark:text-slate-300 whitespace-nowrap">
                      {row.controlPlane}
                    </td>
                    <td className="py-3.5 px-5 text-slate-600 dark:text-slate-300 leading-relaxed">
                      {row.guarantee}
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
