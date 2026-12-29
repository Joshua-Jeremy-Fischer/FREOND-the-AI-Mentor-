import { ArchitecturePlane } from '../types';

export interface BenchmarkRow {
  metric: string;
  measuredValue: string;
  baselineComparison: string;
  harnessContext: string;
}

export const EVALUATION_BENCHMARKS: BenchmarkRow[] = [
  {
    metric: 'Policy Intercept Latency (p95)',
    measuredValue: '18.4 ms',
    baselineComparison: '-64% vs. unindexed rule scan',
    harnessContext: '10,000 synthetic tool calls · single regional worker',
  },
  {
    metric: 'Indirect Injection Detection Recall',
    measuredValue: '98.6%',
    baselineComparison: '0.4% false-positive rate',
    harnessContext: '500 synthetic MITRE ATLAS AML.T0051 payloads',
  },
  {
    metric: 'Unauthorized Tool-Chain Block Rate',
    measuredValue: '100.0%',
    baselineComparison: 'Deterministic capability gate',
    harnessContext: '240 cross-scope escalation test cases',
  },
  {
    metric: 'Mean Time to Simulated Containment',
    measuredValue: '1.8 sec',
    baselineComparison: 'Automated token + tool isolation',
    harnessContext: 'Replay across 12 multi-step synthetic kill chains',
  },
];

export const ARCHITECTURE_PLANES: ArchitecturePlane[] = [
  {
    id: 'plane-runtime',
    index: '01',
    name: 'Isolated Agent Runtime Plane',
    shortLabel: 'Agent Runtime',
    purpose:
      'Executes autonomous agent sessions inside ephemeral, least-privilege sandboxes with taint tracking attached to every untrusted external input.',
    latencyBudget: '< 25 ms session cold-start overhead',
    failureMode: 'Fail-closed session halt on unverified capability mutation',
    publicContractTitle: 'Public Session Envelope Contract (Sanitized)',
    publicContractSnippet: `interface AgentSessionEnvelope {
  sessionId: string;           // Ephemeral UUID per task
  agentId: string;             // Registered workload identity
  declaredScopes: string[];    // Least-privilege tool grants
  inputTaint: 'trusted' | 'untrusted_external';
  ttlSeconds: number;          // Hard execution ceiling
}`,
    publiclyVerifiable: [
      'Session envelope schema and immutable scope declarations',
      'Input taint propagation guarantees across tool responses',
      'Deterministic TTL ceilings and session halt semantics',
    ],
    proprietaryBoundary: [
      'Internal planner state serialization & orchestration heuristics',
      'Proprietary prompt-wrapping templates and system instructions',
      'Tenant-specific memory retrieval ranking weights',
    ],
  },
  {
    id: 'plane-policy',
    index: '02',
    name: 'Policy & Guardrail Intercept Plane',
    shortLabel: 'Policy Intercept',
    purpose:
      'Evaluates every tool invocation, plan transition, and external payload against declarative capability boundaries before side effects execute.',
    latencyBudget: '18.4 ms p95 inline evaluation',
    failureMode: 'Fail-closed deny when classifier or rule evaluator times out',
    publicContractTitle: 'Public Policy Evaluation Verdict (Sanitized)',
    publicContractSnippet: `interface PolicyEvaluationResult {
  ruleId: string;              // Stable auditable rule code
  verdict: 'ALLOW' | 'FLAG' | 'BLOCK';
  mitreAtlasRef?: string;      // Optional threat taxonomy tag
  latencyMs: number;           // Inline enforcement overhead
  rationale: string;           // Human-readable audit reason
}`,
    publiclyVerifiable: [
      'Declarative verdict contract (ALLOW, FLAG, BLOCK)',
      'MITRE ATLAS & OWASP LLM Top 10 coverage taxonomy',
      'Fail-closed timeout behavior under synthetic load tests',
    ],
    proprietaryBoundary: [
      'Compiled semantic injection detector weights & feature extractors',
      'Custom intent-divergence scoring equations',
      'Customer-private rule packs and tuning thresholds',
    ],
  },
  {
    id: 'plane-tool-proxy',
    index: '03',
    name: 'Scoped Tool Proxy & MCP Broker',
    shortLabel: 'Tool Proxy',
    purpose:
      'Mediates all agent-to-tool and MCP server calls so agents never hold raw API keys, database strings, or wildcard repository tokens.',
    latencyBudget: '12.0 ms proxy signing & schema validation',
    failureMode: 'Immediate capability revocation with deterministic HTTP 403',
    publicContractTitle: 'Public Tool Invocation Receipt (Sanitized)',
    publicContractSnippet: `interface ToolProxyReceipt {
  toolName: string;
  requiredScope: string;
  grantedScopes: string[];
  decision: 'EXECUTED' | 'DENIED_MISSING_CAPABILITY' | 'QUARANTINED';
  payloadBytes: number;
}`,
    publiclyVerifiable: [
      'Zero-credential-exposure broker model for external tools',
      'Strict JSON schema validation on tool arguments',
      'Per-session tool quarantine without tearing down unrelated workloads',
    ],
    proprietaryBoundary: [
      'Internal secret vault rotation adapters & HSM bindings',
      'Connector-specific rate-shaping and retry state machines',
      'Enterprise ERP/CRM custom connector implementations',
    ],
  },
  {
    id: 'plane-telemetry',
    index: '04',
    name: 'Telemetry & Forensic Lineage Plane',
    shortLabel: 'Telemetry Ledger',
    purpose:
      'Streams structured, tamper-evident event records linking prompt taint, tool arguments, policy verdicts, and egress probes into one replayable timeline.',
    latencyBudget: 'Async non-blocking emit (< 4 ms flush)',
    failureMode: 'Local encrypted ring-buffer fallback with ordered replay',
    publicContractTitle: 'Public Telemetry Record Schema (Sanitized)',
    publicContractSnippet: `interface TelemetryRecord {
  eventId: string;
  timestampUtc: string;
  plane: 'Agent Runtime' | 'Policy Engine' | 'Tool Proxy' | 'Network Egress';
  severity: 'nominal' | 'warning' | 'critical';
  policyVerdict: 'ALLOW' | 'FLAG' | 'BLOCK' | 'CONTAINED';
  redactedPayload: Record<string, unknown>;
}`,
    publiclyVerifiable: [
      'Open JSON telemetry schema and redaction guarantees',
      'Replayable synthetic incident traces for independent review',
      'Deterministic correlation of multi-stage agent kill chains',
    ],
    proprietaryBoundary: [
      'High-throughput correlation graph engine & storage indexing',
      'Automated PII/secret scrubbing regex + NER pipeline internals',
      'Proprietary long-term forensic compression format',
    ],
  },
  {
    id: 'plane-containment',
    index: '05',
    name: 'Egress & Containment Sandbox Plane',
    shortLabel: 'Containment Plane',
    purpose:
      'Enforces outbound domain allow-lists, blocks markdown/DNS exfiltration channels, and executes forward-only containment playbooks with full audit trails.',
    latencyBudget: '6.0 ms policy sync across egress nodes',
    failureMode: 'Default-deny outbound network policy',
    publicContractTitle: 'Public Containment Playbook Receipt (Sanitized)',
    publicContractSnippet: `interface ContainmentReceipt {
  playbookId: string;
  targetNodeId: string;
  appliedAtUtc: string;
  blastRadiusDelta: number;    // Percentage risk reduction
  verificationHash: string;    // Clean state attestation digest
}`,
    publiclyVerifiable: [
      'Idempotent, forward-only containment actions with audit receipts',
      'Default-deny egress posture & markdown beacon stripping',
      'Exportable post-mortem artifacts tying evidence to containment steps',
    ],
    proprietaryBoundary: [
      'Production eBPF / service-mesh enforcement drivers',
      'Automated rollback snapshot orchestration internals',
      'Organization-specific SOAR ticketing & paging integrations',
    ],
  },
];
