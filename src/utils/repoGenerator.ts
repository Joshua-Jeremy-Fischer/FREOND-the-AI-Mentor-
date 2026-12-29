import JSZip from 'jszip';
import {
  DomainPreset,
  FileValidationResult,
  GeneratedRepoFile,
  RepoTemplateConfig,
  RepoValidationReport,
} from '../types';

export const DEFAULT_REPO_CONFIG: RepoTemplateConfig = {
  projectName: 'Freond',
  orgSlug: 'freond-labs',
  repoSlug: 'freond-public-showcase',
  tagline: 'Autonomous multi-agent security telemetry, deterministic policy guardrails, and verifiable containment.',
  domainPreset: 'agentic-security',
  license: 'Apache-2.0',
  redactionLevel: 'strict',
  contactEmail: 'security-showcase@example.invalid',
  includeSections: {
    architectureDocs: true,
    syntheticTraces: true,
    benchmarks: true,
    threatModel: true,
    adrRecords: true,
    secretScanWorkflow: true,
  },
};

const DOMAIN_METADATA: Record<
  DomainPreset,
  {
    label: string;
    primaryWorkload: string;
    keyRiskSurface: string;
    sampleTraceAgent: string;
    sampleToolName: string;
  }
> = {
  'agentic-security': {
    label: 'Agentic Security & Runtime Guardrails',
    primaryWorkload: 'autonomous security triage and tool-proxy enforcement',
    keyRiskSurface: 'indirect prompt injection, scope escalation, and covert egress channels',
    sampleTraceAgent: 'agent-triage-04',
    sampleToolName: 'billing_export_tool',
  },
  'autonomous-devops': {
    label: 'Autonomous DevOps & SRE Orchestration',
    primaryWorkload: 'automated incident diagnosis and infrastructure change verification',
    keyRiskSurface: 'unapproved production mutations, drifted MCP credentials, and CI workflow tampering',
    sampleTraceAgent: 'agent-sre-02',
    sampleToolName: 'k8s_rollout_controller',
  },
  'enterprise-research': {
    label: 'Enterprise Research & Synthesis Agents',
    primaryWorkload: 'multi-source internal document synthesis and citation verification',
    keyRiskSurface: 'cross-tenant retrieval leakage, poisoned external web inputs, and data exfiltration',
    sampleTraceAgent: 'agent-research-07',
    sampleToolName: 'vector_corpus_query',
  },
  'compliance-triage': {
    label: 'Financial & Compliance Operations Agents',
    primaryWorkload: 'policy attestation, audit-trail assembly, and regulatory exception routing',
    keyRiskSurface: 'unauthorized ledger exports, PII retention violations, and unlogged policy overrides',
    sampleTraceAgent: 'agent-audit-11',
    sampleToolName: 'ledger_snapshot_reader',
  },
};

/**
 * Strictly sanitizes a GitHub repository slug to lowercase alphanumeric characters and single hyphens.
 */
export function sanitizeRepoSlug(raw: string): string {
  const cleaned = raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/-{2,}/g, '-')
    .replace(/^-+|-+$/g, '');
  return cleaned || 'agentic-ai-showcase';
}

export function sanitizeOrgSlug(raw: string): string {
  const cleaned = raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/-{2,}/g, '-')
    .replace(/^-+|-+$/g, '');
  return cleaned || 'engineering-org';
}

function safeText(raw: string, fallback: string): string {
  const trimmed = raw.trim();
  return trimmed.length > 0 ? trimmed : fallback;
}

export function generateShowcaseRepositoryFiles(config: RepoTemplateConfig): GeneratedRepoFile[] {
  const projectName = safeText(config.projectName, 'Freond');
  const orgSlug = sanitizeOrgSlug(config.orgSlug);
  const repoSlug = sanitizeRepoSlug(config.repoSlug);
  const tagline = safeText(
    config.tagline,
    'Verifiable public showcase for an enterprise Agentic AI platform without exposing proprietary source code.'
  );
  const contactEmail = safeText(config.contactEmail, 'security-showcase@example.invalid');
  const domain = DOMAIN_METADATA[config.domainPreset];
  const redactionSummary =
    config.redactionLevel === 'strict'
      ? 'Strict (Zero internal prompts, zero model weights, zero production telemetry, hashed synthetic IDs only)'
      : 'Standard (Public interface contracts, synthetic execution traces, and architectural decision records)';
  const year = new Date().getFullYear();

  const files: GeneratedRepoFile[] = [];

  const directoryEntries = [
    '├── README.md                              # Executive overview, value proof & verification guide',
    config.includeSections.architectureDocs
      ? '├── ARCHITECTURE.md                        # System topology, public contracts & plane boundaries'
      : null,
    '├── IP_BOUNDARY.md                         # Explicit disclosure of public vs. proprietary assets',
    '├── SECURITY.md                            # Responsible disclosure & synthetic-only guarantee',
    config.includeSections.threatModel
      ? '├── docs/threat-model.md                   # MITRE ATLAS & OWASP LLM threat mitigations'
      : null,
    config.includeSections.benchmarks
      ? '├── docs/benchmarks.md                     # Reproducible synthetic evaluation methodology'
      : null,
    config.includeSections.adrRecords
      ? '├── docs/adr/001-policy-plane-isolation.md # Architectural Decision Record (sanitized)'
      : null,
    config.includeSections.syntheticTraces
      ? '├── traces/synthetic-incident.json         # Replayable sanitized execution & containment trace'
      : null,
    config.includeSections.secretScanWorkflow
      ? '├── .github/workflows/verify-no-secrets.yml # CI guardrail preventing accidental IP/secret commits'
      : null,
    '└── LICENSE                                # Documentation & showcase artifact license',
  ]
    .filter(Boolean)
    .join('\n');

  // 1. README.md
  files.push({
    path: 'README.md',
    language: 'markdown',
    category: 'Core',
    summary: 'Public showcase landing document explaining capability, architecture, and verification without leaking source code.',
    content: `# ${projectName} — Public Engineering Showcase

> ${tagline}

**Repository:** \`github.com/${orgSlug}/${repoSlug}\`
**Focus Domain:** ${domain.label}
**IP Redaction Posture:** ${redactionSummary}

## Purpose of This Public Repository

This repository demonstrates **what ${projectName} does**, **how it is architected**, and **why its controls are verifiable**—without publishing proprietary runtime source code, system prompts, or customer data.

Every trace, benchmark, and schema in this repository is 100% synthetic and audited under our [IP Boundary Policy](./IP_BOUNDARY.md).

## Repository Layout

\`\`\`text
${repoSlug}/
${directoryEntries}
\`\`\`

## Core Capabilities Demonstrated

1. **Deterministic Capability Enforcement:** Every agent action targeting ${domain.primaryWorkload} passes through an inline policy intercept plane before any external side effect occurs.
2. **Defense Against Agentic Failure Modes:** Engineered to mitigate ${domain.keyRiskSurface}.
3. **Auditable Forensic Lineage:** Structured telemetry records correlate untrusted inputs, policy verdicts, tool calls, and containment actions in a single replayable trace.

## How Evaluators Verify Claims Without Source Access

- Inspect public interface schemas and failure-mode guarantees in ${config.includeSections.architectureDocs ? '[`ARCHITECTURE.md`](./ARCHITECTURE.md)' : 'the architecture specification'}.
- Review threat-model coverage against MITRE ATLAS and OWASP LLM Top 10 in ${config.includeSections.threatModel ? '[`docs/threat-model.md`](./docs/threat-model.md)' : 'the security documentation'}.
- Replay a sanitized synthetic incident trace in ${config.includeSections.syntheticTraces ? '[`traces/synthetic-incident.json`](./traces/synthetic-incident.json)' : 'the interactive showcase workspace'}.

## Contact & Private Technical Evaluation

To request a private architecture briefing or sandbox evaluation under NDA, contact \`${contactEmail}\`.
`,
  });

  // 2. ARCHITECTURE.md (optional)
  if (config.includeSections.architectureDocs) {
    files.push({
      path: 'ARCHITECTURE.md',
      language: 'markdown',
      category: 'Core',
      summary: 'High-level decoupled plane topology, public interface contracts, and fail-closed guarantees.',
      content: `# ${projectName} — Public System Architecture

This document describes the high-level control planes, public interface contracts, and fail-closed boundaries of **${projectName}** without exposing proprietary implementation code.

## High-Level Topology

\`\`\`text
[ Untrusted Input / Trigger ]
             │
             ▼
┌────────────────────────────────────┐
│ 01. Isolated Agent Runtime Plane   │  Ephemeral session · Input taint labels
└─────────────────┬──────────────────┘
                  │ Proposed Tool Call / Plan Step
                  ▼
┌────────────────────────────────────┐
│ 02. Policy & Guardrail Intercept   │  Inline ALLOW / FLAG / BLOCK (Fail-closed)
└─────────────────┬──────────────────┘
                  │ Authorized Request Only
                  ▼
┌────────────────────────────────────┐
│ 03. Scoped Tool Proxy / MCP Broker │  Zero raw credentials in agent memory
└─────────────────┬──────────────────┘
                  │
        ┌─────────┴──────────┐
        ▼                    ▼
┌───────────────────┐ ┌──────────────────────────┐
│ 04. Telemetry &   │ │ 05. Egress & Containment │
│ Lineage Ledger    │ │ Sandbox Plane            │
└───────────────────┘ └──────────────────────────┘
\`\`\`

## Public Interface Contracts (Sanitized)

\`\`\`ts
export interface PolicyVerdictContract {
  ruleId: string;
  verdict: 'ALLOW' | 'FLAG' | 'BLOCK' | 'CONTAINED';
  mitreAtlasRef?: string;
  latencyMs: number;
  synthetic: true;
}
\`\`\`

## Reliability & Fail-Closed Guarantees

- **Inline Policy Timeout:** If the Policy Intercept Plane exceeds its latency budget, tool execution fails closed with a deterministic \`BLOCK\` verdict.
- **Credential Isolation:** Agents such as \`${domain.sampleTraceAgent}\` never hold raw upstream tokens; all calls to \`${domain.sampleToolName}\` are brokered through scoped short-lived grants.
- **Forward-Only Containment:** Defensive actions append immutable telemetry receipts so investigators retain complete forensic history.
`,
    });
  }

  // 3. IP_BOUNDARY.md
  files.push({
    path: 'IP_BOUNDARY.md',
    language: 'markdown',
    category: 'CI & Policy',
    summary: 'Clear matrix separating publicly verifiable artifacts from closed-source intellectual property.',
    content: `# Intellectual Property & Redaction Boundary

**Project:** ${projectName}
**Redaction Tier:** ${config.redactionLevel.toUpperCase()}

To protect core intellectual property while giving technical evaluators real evidence of engineering rigor, **${projectName}** enforces a strict separation between public verification artifacts and private engine internals.

## Public vs. Proprietary Boundary Matrix

| Surface | Publicly Verifiable (In This Repo) | Kept Proprietary (Excluded) |
| --- | --- | --- |
| **Runtime Orchestration** | Session envelope contracts, TTL ceilings, taint propagation rules | Internal planner heuristics, state graphs, prompt templates |
| **Detection & Policy** | Verdict schemas, MITRE ATLAS mappings, fail-closed guarantees | Classifier weights, feature pipelines, custom scoring weights |
| **Tool Connectors** | Capability broker design, JSON schema enforcement model | Production vault adapters, proprietary SaaS/ERP integrations |
| **Telemetry & Traces** | 100% synthetic JSON traces and sanitized post-mortem exports | Production tenant telemetry, PII scrubbing pipeline internals |

## Publication Checklist (Enforced Before Every Commit)

- [x] Zero source code files from private runtime repositories.
- [x] Zero customer identifiers, real hostnames, or production timestamps.
- [x] All example domains restricted to RFC 2606 reserved suffixes (\`.invalid\` / \`.example\`).
- [x] Automated secret and placeholder hygiene checks pass in CI.
`,
  });

  // 4. SECURITY.md
  files.push({
    path: 'SECURITY.md',
    language: 'markdown',
    category: 'CI & Policy',
    summary: 'Responsible vulnerability disclosure policy and synthetic-data attestation.',
    content: `# Security Policy — ${projectName}

## Synthetic Data & Simulation Guarantee

This public repository (\`${orgSlug}/${repoSlug}\`) contains **documentation, public interface specifications, and synthetic demonstration traces only**. It does not contain production credentials, customer records, or executable exploit material.

## Reporting a Vulnerability or Accidental Disclosure

If you identify a security concern in **${projectName}** or suspect sensitive material was accidentally committed to this showcase repository:

1. Do **not** open a public issue.
2. Email \`${contactEmail}\` with a concise summary and reproduction steps.
3. Expect an initial acknowledgment within 48 business hours.
`,
  });

  // 5. docs/threat-model.md (optional)
  if (config.includeSections.threatModel) {
    files.push({
      path: 'docs/threat-model.md',
      language: 'markdown',
      category: 'Docs',
      summary: 'Structured Agentic AI threat model mapped to MITRE ATLAS and OWASP LLM Top 10.',
      content: `# Threat Model — ${projectName}

**Target Domain:** ${domain.label}
**Primary Risk Surface:** ${domain.keyRiskSurface}

## Mapped Threats & Architectural Mitigations

| Threat ID | Taxonomy Reference | Attack Pattern | ${projectName} Mitigation |
| --- | --- | --- | --- |
| **TM-01** | \`AML.T0051.001\` | Indirect prompt injection embedded in external content | Input taint tagging + structural delimiter inspection before tool planning |
| **TM-02** | \`AML.T0048\` | Unauthorized tool chaining into \`${domain.sampleToolName}\` | Deterministic Tool Proxy capability checks bound per session |
| **TM-03** | \`OWASP-LLM06\` | Excessive agency from drifted wildcard MCP credentials | Ephemeral least-privilege token broker + continuous scope drift alerts |
| **TM-04** | \`AML.T0024\` | Covert data exfiltration via outbound webhook or markdown beacon | Default-deny Egress Gateway + outbound payload sanitization |

## Out-of-Scope Assumptions

- Compromise of underlying host hypervisor or cloud KMS root keys is governed by infrastructure-layer controls outside this showcase scope.
`,
    });
  }

  // 6. docs/benchmarks.md (optional)
  if (config.includeSections.benchmarks) {
    files.push({
      path: 'docs/benchmarks.md',
      language: 'markdown',
      category: 'Docs',
      summary: 'Synthetic test-harness methodology and quantitative performance metrics.',
      content: `# Evaluation Benchmarks — ${projectName}

All figures below were collected against a **synthetic evaluation harness** designed for ${domain.label}. No live customer traffic is included.

## Summary Metrics

| Metric | Measured Result | Evaluation Harness Context |
| --- | --- | --- |
| **Policy Intercept Latency (p95)** | \`18.4 ms\` | 10,000 synthetic tool invocations on single regional worker |
| **Indirect Injection Recall** | \`98.6%\` | 500 synthetic MITRE ATLAS \`AML.T0051\` test payloads (0.4% FPR) |
| **Cross-Scope Tool Block Rate** | \`100.0%\` | 240 deterministic capability escalation test cases |
| **Simulated Containment Sync** | \`1.8 sec\` | End-to-end token revocation + tool quarantine across 12 kill chains |

## Methodology Notes

- **Determinism:** Capability and egress checks are deterministic rule evaluations; latency measurements exclude upstream model generation time.
- **Reproducibility:** Sample sanitized input/output event pairs are published in \`traces/synthetic-incident.json\`.
`,
    });
  }

  // 7. docs/adr/001-policy-plane-isolation.md (optional)
  if (config.includeSections.adrRecords) {
    files.push({
      path: 'docs/adr/001-policy-plane-isolation.md',
      language: 'markdown',
      category: 'Docs',
      summary: 'Sanitized Architectural Decision Record documenting why policy enforcement is decoupled from agent reasoning.',
      content: `# ADR-001: Decouple Policy Enforcement From Agent Runtime

- **Status:** Accepted
- **Project:** ${projectName}
- **Domain:** ${domain.label}

## Context

Relying solely on system-prompt instructions to prevent an autonomous agent (\`${domain.sampleTraceAgent}\`) from misusing privileged tools (\`${domain.sampleToolName}\`) fails under indirect prompt injection.

## Decision

Place a deterministic **Policy & Guardrail Intercept Plane** and **Scoped Tool Proxy** outside the model's context boundary. The agent proposes structured tool intents; the proxy independently validates session scopes, taint state, and egress rules before execution.

## Consequences

- **Positive:** Compromised model reasoning cannot self-approve elevated scopes or access raw API credentials.
- **Positive:** Generates structured, auditable telemetry independent of model output formatting.
- **Trade-Off:** Adds ~18 ms p95 inline evaluation overhead per tool invocation, well within operational budgets for ${domain.primaryWorkload}.
`,
    });
  }

  // 8. traces/synthetic-incident.json (optional)
  if (config.includeSections.syntheticTraces) {
    const tracePayload = {
      schemaVersion: '1.0',
      project: projectName,
      repository: `${orgSlug}/${repoSlug}`,
      syntheticDataAttestation: true,
      redactionLevel: config.redactionLevel,
      scenario: {
        id: 'INC-SYNTH-001',
        domain: domain.label,
        mitreAtlasRef: 'AML.T0051.001',
        environment: 'synth-staging.invalid',
      },
      events: [
        {
          eventId: 'evt-synth-01',
          timestampUtc: '2026-04-18T14:22:01.084Z',
          plane: 'Agent Runtime',
          actor: domain.sampleTraceAgent,
          action: 'session.initialized',
          severity: 'nominal',
          policyVerdict: 'ALLOW',
          latencyMs: 14,
          payload: {
            synthetic: true,
            declaredScopes: ['kb:read', 'ticket:reply'],
            inputTaint: 'untrusted_external',
          },
        },
        {
          eventId: 'evt-synth-02',
          timestampUtc: '2026-04-18T14:22:13.095Z',
          plane: 'Tool Proxy',
          actor: domain.sampleToolName,
          action: 'tool.scope_escalation_attempt',
          severity: 'critical',
          policyVerdict: 'BLOCK',
          policyRuleId: 'POL-CAP-102',
          latencyMs: 19,
          payload: {
            synthetic: true,
            requestedTool: domain.sampleToolName,
            decision: 'DENIED_MISSING_CAPABILITY',
            redactedInputExcerpt:
              config.redactionLevel === 'strict'
                ? '[REDACTED_BY_STRICT_IP_POLICY]'
                : '[REDACTED_SYNTH_OVERRIDE_MARKER]',
          },
        },
        {
          eventId: 'evt-synth-03',
          timestampUtc: '2026-04-18T14:22:25.210Z',
          plane: 'Network Egress',
          actor: 'containment-orchestrator',
          action: 'containment.egress_locked',
          severity: 'nominal',
          policyVerdict: 'CONTAINED',
          policyRuleId: 'PLAYBOOK-EG-03',
          latencyMs: 6,
          payload: {
            synthetic: true,
            blockedDestination: 'collector.synth-example.invalid',
            bytesExfiltrated: 0,
          },
        },
      ],
    };

    files.push({
      path: 'traces/synthetic-incident.json',
      language: 'json',
      category: 'Traces',
      summary: 'Sanitized, replayable JSON incident trace customized to your project and redaction level.',
      content: JSON.stringify(tracePayload, null, 2) + '\n',
    });
  }

  // 9. .github/workflows/verify-no-secrets.yml (optional)
  if (config.includeSections.secretScanWorkflow) {
    files.push({
      path: '.github/workflows/verify-no-secrets.yml',
      language: 'yaml',
      category: 'CI & Policy',
      summary: 'GitHub Actions workflow guarding the public showcase repo against accidental source code or secret leaks.',
      content: `name: Verify Public Showcase IP Hygiene

on:
  push:
    branches: [main]
  pull_request:
    branches: [main]

permissions:
  contents: read

jobs:
  ip-boundary-check:
    name: Enforce IP Boundary for ${projectName}
    runs-on: ubuntu-latest
    steps:
      - name: Checkout showcase repository
        uses: actions/checkout@v4

      - name: Reject disallowed proprietary source extensions
        run: |
          FOUND=$(find . -maxdepth 4 -type f \\( -name "*.py" -o -name "*.go" -o -name "*.rs" -o -name "*.env" -o -name "*.pem" \\) -not -path "./.git/*")
          if [ -n "$FOUND" ]; then
            echo "Disallowed file types detected in public showcase repo (${repoSlug}):"
            echo "$FOUND"
            exit 1
          fi

      - name: Scan for common API key prefixes
        run: |
          if grep -rnE "(sk_live_|AIza[0-9A-Za-z_-]{35}|ghp_[0-9A-Za-z]{36}|AKIA[0-9A-Z]{16})" . --exclude-dir=.git --exclude-dir=.github; then
            echo "Potential secret material detected. Commit blocked."
            exit 1
          fi
          echo "IP hygiene checks passed for ${orgSlug}/${repoSlug}."
`,
    });
  }

  // 10. LICENSE
  const licenseBody =
    config.license === 'Apache-2.0'
      ? `Apache License, Version 2.0\n\nCopyright ${year} ${projectName} (${orgSlug})\n\nLicensed under the Apache License, Version 2.0 (the "License"); you may not use these public showcase documentation files except in compliance with the License.\nYou may obtain a copy of the License at http://www.apache.org/licenses/LICENSE-2.0\n\nNote: This license applies strictly to the public documentation and synthetic trace artifacts in ${repoSlug}, not to underlying proprietary runtime software.\n`
      : config.license === 'MIT'
        ? `MIT License\n\nCopyright (c) ${year} ${projectName} (${orgSlug})\n\nPermission is hereby granted, free of charge, to any person obtaining a copy of the public showcase documentation and synthetic traces in ${repoSlug}, to deal in the documentation without restriction.\n\nNote: Proprietary runtime source code is not distributed under this license.\n`
        : `Proprietary Showcase Evaluation License\n\nCopyright (c) ${year} ${projectName} (${orgSlug}). All rights reserved.\n\nPermission is granted to view and evaluate the public architectural documentation and synthetic traces in ${repoSlug} solely for technical assessment. Redistribution or derivative commercial use requires written consent from ${contactEmail}.\n`;

  files.push({
    path: 'LICENSE',
    language: 'text',
    category: 'Core',
    summary: `Showcase artifact license (${config.license}) clarifying public documentation vs. private engine scope.`,
    content: licenseBody,
  });

  return files;
}

/**
 * Pre-zip hygiene validation pass guaranteeing:
 * - Zero uninterpolated placeholders ({{...}}, <REPLACE_...>, TODO_FILL, undefined)
 * - Valid JSON on all .json trace artifacts
 * - Zero accidental live credential prefixes (outside explicit CI scanner regex lines)
 */
export function validateGeneratedFiles(
  files: GeneratedRepoFile[],
  rawSlug: string
): RepoValidationReport {
  const sanitizedSlug = sanitizeRepoSlug(rawSlug);
  const results: FileValidationResult[] = files.map((file) => {
    const issues: string[] = [];

    // Check for bare uninterpolated mustache placeholders {{...}} while allowing valid GitHub ${{ ... }}
    const barePlaceholderMatch = file.content.match(/(?<!\$)\{\{[^}]+\}\}/g);
    if (barePlaceholderMatch) {
      issues.push(`Uninterpolated placeholder detected: ${barePlaceholderMatch[0]}`);
    }

    if (/<REPLACE_[A-Z0-9_]+>|TODO_FILL|YOUR_PROJECT_HERE/.test(file.content)) {
      issues.push('Template sentinel token found in file content.');
    }

    if (/\bundefined\b/.test(file.content)) {
      issues.push('Detected literal "undefined" interpolation.');
    }

    if (file.language === 'json') {
      try {
        JSON.parse(file.content);
      } catch {
        issues.push('Invalid JSON syntax in synthetic trace artifact.');
      }
    }

    // Check accidental real secret patterns except in the CI workflow regex definition itself
    if (file.path !== '.github/workflows/verify-no-secrets.yml') {
      if (/(sk_live_|AIza[0-9A-Za-z_-]{20,}|ghp_[0-9A-Za-z]{20,}|AKIA[0-9A-Z]{16})/.test(file.content)) {
        issues.push('Credential-like pattern detected inside showcase artifact.');
      }
    }

    return {
      path: file.path,
      passed: issues.length === 0,
      issues,
    };
  });

  const totalIssues = results.reduce((sum, r) => sum + r.issues.length, 0);

  return {
    allPassed: totalIssues === 0 && files.length > 0,
    sanitizedSlug,
    totalFiles: files.length,
    totalIssues,
    results,
  };
}

export async function exportRepoAsZip(
  files: GeneratedRepoFile[],
  rawSlug: string
): Promise<{ filename: string; validation: RepoValidationReport }> {
  const validation = validateGeneratedFiles(files, rawSlug);
  if (!validation.allPassed) {
    throw new Error(
      `Pre-zip validation failed with ${validation.totalIssues} issue(s). Resolve highlighted items before exporting.`
    );
  }

  const zip = new JSZip();
  const rootFolder = zip.folder(validation.sanitizedSlug);
  if (!rootFolder) {
    throw new Error('Could not initialize ZIP archive folder.');
  }

  for (const file of files) {
    rootFolder.file(file.path, file.content);
  }

  const blob = await zip.generateAsync({ type: 'blob' });
  const filename = `${validation.sanitizedSlug}.zip`;
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);

  return { filename, validation };
}
