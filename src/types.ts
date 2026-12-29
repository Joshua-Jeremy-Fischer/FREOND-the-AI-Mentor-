export type AppView = 'overview' | 'incident-lab' | 'architecture' | 'repo-exporter';

export type TelemetryPlane =
  | 'Agent Runtime'
  | 'Policy Engine'
  | 'Tool Proxy'
  | 'Network Egress';

export type TelemetrySeverity = 'nominal' | 'warning' | 'critical';

export interface TelemetryEvent {
  id: string;
  sequence: number;
  offsetSeconds: number;
  timestamp: string;
  plane: TelemetryPlane;
  actor: string;
  action: string;
  summary: string;
  severity: TelemetrySeverity;
  latencyMs: number;
  policyRuleId?: string;
  policyVerdict: 'ALLOW' | 'FLAG' | 'BLOCK' | 'CONTAINED';
  mitreAtlasRef?: string;
  affectedNodeId: string;
  payload: Record<string, unknown>;
  isContainmentEvent?: boolean;
}

export type TopologyNodeStatus = 'nominal' | 'elevated' | 'compromised' | 'isolated';

export interface TopologyNode {
  id: string;
  label: string;
  plane: TelemetryPlane;
  role: string;
  initialStatus: TopologyNodeStatus;
}

export interface ContainmentAction {
  id: string;
  label: string;
  description: string;
  targetNodeId: string;
  plane: TelemetryPlane;
  unlockAtTick: number;
  blastRadiusReduction: number;
  simulatedEffectSummary: string;
  resultingEvent: Omit<TelemetryEvent, 'id' | 'sequence' | 'offsetSeconds' | 'timestamp'>;
}

export interface IncidentScenario {
  id: string;
  code: string;
  title: string;
  subtitle: string;
  attackVector: string;
  mitreAtlasId: string;
  environmentTag: string;
  initialBlastRadius: number;
  summary: string;
  topology: TopologyNode[];
  timeline: TelemetryEvent[];
  containmentActions: ContainmentAction[];
}

export interface PinnedEvidenceItem {
  eventId: string;
  scenarioId: string;
  pinnedAt: string;
  note: string;
}

export interface ExecutedContainmentRecord {
  actionId: string;
  label: string;
  executedAt: string;
  headTick: number;
  injectedEventId: string;
  blastRadiusReduction: number;
  simulatedEffectSummary: string;
}

export interface ArchitecturePlane {
  id: string;
  index: string;
  name: string;
  shortLabel: string;
  purpose: string;
  latencyBudget: string;
  failureMode: string;
  publicContractTitle: string;
  publicContractSnippet: string;
  publiclyVerifiable: string[];
  proprietaryBoundary: string[];
}

export type DomainPreset =
  | 'agentic-security'
  | 'autonomous-devops'
  | 'enterprise-research'
  | 'compliance-triage';

export type RepoLicense = 'Apache-2.0' | 'MIT' | 'Proprietary-Showcase';
export type RedactionLevel = 'strict' | 'standard';

export interface RepoTemplateConfig {
  projectName: string;
  orgSlug: string;
  repoSlug: string;
  tagline: string;
  domainPreset: DomainPreset;
  license: RepoLicense;
  redactionLevel: RedactionLevel;
  contactEmail: string;
  includeSections: {
    architectureDocs: boolean;
    syntheticTraces: boolean;
    benchmarks: boolean;
    threatModel: boolean;
    adrRecords: boolean;
    secretScanWorkflow: boolean;
  };
}

export interface GeneratedRepoFile {
  path: string;
  language: 'markdown' | 'json' | 'yaml' | 'text';
  category: 'Core' | 'Docs' | 'Traces' | 'CI & Policy';
  summary: string;
  content: string;
}

export interface FileValidationResult {
  path: string;
  passed: boolean;
  issues: string[];
}

export interface RepoValidationReport {
  allPassed: boolean;
  sanitizedSlug: string;
  totalFiles: number;
  totalIssues: number;
  results: FileValidationResult[];
}
