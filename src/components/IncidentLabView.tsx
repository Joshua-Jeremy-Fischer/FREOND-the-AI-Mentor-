import { useEffect, useMemo, useState } from 'react';
import {
  Play,
  Pause,
  StepForward,
  RotateCcw,
  Search,
  Pin,
  PinOff,
  ShieldAlert,
  ShieldCheck,
  Download,
  Copy,
  Check,
  X,
  FileText,
  ArrowRight,
  Lock,
} from 'lucide-react';
import {
  ContainmentAction,
  ExecutedContainmentRecord,
  PinnedEvidenceItem,
  TelemetryEvent,
  TelemetryPlane,
  TelemetrySeverity,
  TopologyNodeStatus,
} from '../types';
import { INCIDENT_SCENARIOS } from '../data/scenarios';
import {
  generatePostMortemMarkdown,
  triggerTextDownload,
} from '../utils/postMortemGenerator';

interface IncidentLabViewProps {
  onToast: (message: string) => void;
}

type WorkbenchTab = 'inspector' | 'evidence' | 'containment';

const PLANES: Array<'All' | TelemetryPlane> = [
  'All',
  'Agent Runtime',
  'Policy Engine',
  'Tool Proxy',
  'Network Egress',
];

const SEVERITIES: Array<'all' | TelemetrySeverity> = ['all', 'critical', 'warning', 'nominal'];

const EVIDENCE_STORAGE_KEY = 'sentinelmesh_pinned_evidence_v1';
const SUMMARY_STORAGE_KEY = 'sentinelmesh_exec_notes_v1';

function loadStoredEvidence(): PinnedEvidenceItem[] {
  try {
    const raw = localStorage.getItem(EVIDENCE_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function loadStoredSummaries(): Record<string, string> {
  try {
    const raw = localStorage.getItem(SUMMARY_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function formatSeverityText(severity: TelemetrySeverity): { label: string; className: string } {
  switch (severity) {
    case 'critical':
      return { label: 'CRITICAL', className: 'text-red-400 font-semibold' };
    case 'warning':
      return { label: 'WARNING', className: 'text-amber-400 font-semibold' };
    default:
      return { label: 'NOMINAL', className: 'text-emerald-400 font-medium' };
  }
}

function formatVerdictClass(verdict: TelemetryEvent['policyVerdict']): string {
  switch (verdict) {
    case 'BLOCK':
      return 'text-red-400';
    case 'FLAG':
      return 'text-amber-400';
    case 'CONTAINED':
      return 'text-emerald-400';
    default:
      return 'text-slate-400';
  }
}

function formatNodeStatus(status: TopologyNodeStatus): {
  label: string;
  borderClass: string;
  textClass: string;
} {
  switch (status) {
    case 'compromised':
      return {
        label: 'Alert Active',
        borderClass: 'border-red-300 dark:border-red-800/80 bg-red-50/60 dark:bg-red-950/30',
        textClass: 'text-red-700 dark:text-red-400',
      };
    case 'elevated':
      return {
        label: 'Elevated',
        borderClass: 'border-amber-300 dark:border-amber-800/80 bg-amber-50/60 dark:bg-amber-950/30',
        textClass: 'text-amber-700 dark:text-amber-400',
      };
    case 'isolated':
      return {
        label: 'Isolated (Simulated)',
        borderClass: 'border-emerald-300 dark:border-emerald-800/80 bg-emerald-50/60 dark:bg-emerald-950/30',
        textClass: 'text-emerald-700 dark:text-emerald-400',
      };
    default:
      return {
        label: 'Nominal',
        borderClass: 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900',
        textClass: 'text-slate-600 dark:text-slate-400',
      };
  }
}

export function IncidentLabView({ onToast }: IncidentLabViewProps) {
  const [scenarioId, setScenarioId] = useState<string>(INCIDENT_SCENARIOS[0].id);

  const scenario = useMemo(
    () => INCIDENT_SCENARIOS.find((s) => s.id === scenarioId) ?? INCIDENT_SCENARIOS[0],
    [scenarioId]
  );

  // Start at tick 4 so realistic telemetry is immediately populated & inspectable, with remaining events ready to stream
  const initialTick = Math.min(4, scenario.timeline.length);

  // Live simulation head state (strictly forward-only for containment mutations)
  const [currentTick, setCurrentTick] = useState<number>(initialTick);
  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [speed, setSpeed] = useState<1 | 2>(1);
  const [containmentEvents, setContainmentEvents] = useState<TelemetryEvent[]>([]);
  const [executedActions, setExecutedActions] = useState<ExecutedContainmentRecord[]>([]);

  // Read-only inspection selection (clicking past rows NEVER resets containment or head)
  const [selectedEventId, setSelectedEventId] = useState<string>(
    scenario.timeline[initialTick - 1]?.id ?? scenario.timeline[0].id
  );
  const [activeTab, setActiveTab] = useState<WorkbenchTab>('inspector');

  // Filtering state
  const [planeFilter, setPlaneFilter] = useState<'All' | TelemetryPlane>('All');
  const [severityFilter, setSeverityFilter] = useState<'all' | TelemetrySeverity>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Persisted analyst evidence & executive summary notes
  const [pinnedEvidence, setPinnedEvidence] = useState<PinnedEvidenceItem[]>(loadStoredEvidence);
  const [executiveSummaries, setExecutiveSummaries] =
    useState<Record<string, string>>(loadStoredSummaries);

  // Post-Mortem preview modal
  const [showPostMortemModal, setShowPostMortemModal] = useState<boolean>(false);
  const [copiedPostMortem, setCopiedPostMortem] = useState<boolean>(false);

  useEffect(() => {
    try {
      localStorage.setItem(EVIDENCE_STORAGE_KEY, JSON.stringify(pinnedEvidence));
    } catch {
      // Ignore storage quota errors
    }
  }, [pinnedEvidence]);

  useEffect(() => {
    try {
      localStorage.setItem(SUMMARY_STORAGE_KEY, JSON.stringify(executiveSummaries));
    } catch {
      // Ignore storage quota errors
    }
  }, [executiveSummaries]);

  // Combined chronologically emitted events up to the live simulation head + forward-only containment receipts
  const emittedEvents = useMemo(() => {
    const baseSlice = scenario.timeline.slice(0, currentTick);
    return [...baseSlice, ...containmentEvents].sort((a, b) => a.sequence - b.sequence);
  }, [scenario, currentTick, containmentEvents]);

  const liveHeadEvent = emittedEvents[emittedEvents.length - 1] ?? null;

  // Deterministic playback interval
  useEffect(() => {
    if (!isRunning) return;
    if (currentTick >= scenario.timeline.length) {
      setIsRunning(false);
      return;
    }

    const delayMs = speed === 2 ? 950 : 1850;
    const timer = window.setTimeout(() => {
      setCurrentTick((prev) => {
        const next = Math.min(prev + 1, scenario.timeline.length);
        const newlyEmitted = scenario.timeline[next - 1];
        if (newlyEmitted) {
          setSelectedEventId(newlyEmitted.id);
        }
        if (next >= scenario.timeline.length) {
          setIsRunning(false);
        }
        return next;
      });
    }, delayMs);

    return () => window.clearTimeout(timer);
  }, [isRunning, currentTick, speed, scenario]);

  const handleSelectScenario = (nextId: string) => {
    const nextScenario = INCIDENT_SCENARIOS.find((s) => s.id === nextId) ?? INCIDENT_SCENARIOS[0];
    const startTick = Math.min(4, nextScenario.timeline.length);
    setIsRunning(false);
    setScenarioId(nextScenario.id);
    setCurrentTick(startTick);
    setContainmentEvents([]);
    setExecutedActions([]);
    setSelectedEventId(nextScenario.timeline[startTick - 1]?.id ?? nextScenario.timeline[0].id);
    setPlaneFilter('All');
    setSeverityFilter('all');
    setSearchQuery('');
    setActiveTab('inspector');
    onToast(`Loaded synthetic scenario ${nextScenario.code}`);
  };

  const handleStepForward = () => {
    setIsRunning(false);
    if (currentTick >= scenario.timeline.length) {
      onToast('All baseline telemetry events have reached the live simulation head.');
      return;
    }
    const nextTick = currentTick + 1;
    setCurrentTick(nextTick);
    const nextEvt = scenario.timeline[nextTick - 1];
    if (nextEvt) {
      setSelectedEventId(nextEvt.id);
    }
  };

  const handleReset = () => {
    setIsRunning(false);
    setCurrentTick(1);
    setContainmentEvents([]);
    setExecutedActions([]);
    setSelectedEventId(scenario.timeline[0].id);
    onToast(`Reset ${scenario.code} simulation to initial tick`);
  };

  // Forward-only containment action strictly executed at the live simulation head
  const handleExecuteContainment = (action: ContainmentAction) => {
    if (executedActions.some((r) => r.actionId === action.id)) {
      return;
    }

    const nowUtc = new Date().toISOString();
    const formattedClock = nowUtc.slice(11, 23) + ' UTC';
    const nextSequence =
      emittedEvents.reduce((max, item) => Math.max(max, item.sequence), 0) + 1;
    const injectedId = `evt-contain-${scenario.code.slice(-3)}-${nextSequence}`;

    const newEvent: TelemetryEvent = {
      ...action.resultingEvent,
      id: injectedId,
      sequence: nextSequence,
      offsetSeconds: (liveHeadEvent?.offsetSeconds ?? 0) + 2,
      timestamp: formattedClock,
    };

    const record: ExecutedContainmentRecord = {
      actionId: action.id,
      label: action.label,
      executedAt: nowUtc,
      headTick: currentTick,
      injectedEventId: injectedId,
      blastRadiusReduction: action.blastRadiusReduction,
      simulatedEffectSummary: action.simulatedEffectSummary,
    };

    setContainmentEvents((prev) => [...prev, newEvent]);
    setExecutedActions((prev) => [...prev, record]);
    setSelectedEventId(injectedId);
    onToast(`Simulated containment executed: ${action.label}`);
  };

  // Derived blast radius & live topology states (strictly driven by live head + executed containment)
  const totalReduction = executedActions.reduce((acc, item) => acc + item.blastRadiusReduction, 0);
  const remainingBlastRadius = Math.max(0, scenario.initialBlastRadius - totalReduction);
  const allActionsCompleted = executedActions.length === scenario.containmentActions.length;

  const nodeStatuses = useMemo<Record<string, TopologyNodeStatus>>(() => {
    const map: Record<string, TopologyNodeStatus> = {};
    for (const node of scenario.topology) {
      map[node.id] = node.initialStatus;
    }

    // Apply emitted baseline events up to live head
    for (const evt of emittedEvents) {
      if (evt.isContainmentEvent) {
        map[evt.affectedNodeId] = 'isolated';
      } else if (map[evt.affectedNodeId] !== 'isolated') {
        if (evt.severity === 'critical') {
          map[evt.affectedNodeId] = 'compromised';
        } else if (evt.severity === 'warning' && map[evt.affectedNodeId] === 'nominal') {
          map[evt.affectedNodeId] = 'elevated';
        }
      }
    }

    return map;
  }, [scenario.topology, emittedEvents]);

  // Filtered telemetry rows
  const filteredEvents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return emittedEvents.filter((evt) => {
      if (planeFilter !== 'All' && evt.plane !== planeFilter) return false;
      if (severityFilter !== 'all' && evt.severity !== severityFilter) return false;
      if (q) {
        const haystack =
          `${evt.id} ${evt.actor} ${evt.action} ${evt.summary} ${evt.policyRuleId ?? ''} ${evt.plane}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [emittedEvents, planeFilter, severityFilter, searchQuery]);

  const selectedEvent =
    emittedEvents.find((e) => e.id === selectedEventId) ?? liveHeadEvent ?? scenario.timeline[0];

  const isInspectingHistorical =
    Boolean(selectedEvent && liveHeadEvent && selectedEvent.id !== liveHeadEvent.id);

  // Scenario-scoped pinned evidence
  const scenarioPinnedEvidence = useMemo(
    () => pinnedEvidence.filter((p) => p.scenarioId === scenario.id),
    [pinnedEvidence, scenario.id]
  );

  const isSelectedPinned = Boolean(
    selectedEvent && scenarioPinnedEvidence.some((p) => p.eventId === selectedEvent.id)
  );

  const handleTogglePin = (event: TelemetryEvent) => {
    const exists = pinnedEvidence.some(
      (p) => p.scenarioId === scenario.id && p.eventId === event.id
    );
    if (exists) {
      setPinnedEvidence((prev) =>
        prev.filter((p) => !(p.scenarioId === scenario.id && p.eventId === event.id))
      );
      onToast(`Removed ${event.id} from Evidence Ledger`);
    } else {
      const nextItem: PinnedEvidenceItem = {
        eventId: event.id,
        scenarioId: scenario.id,
        pinnedAt: new Date().toISOString(),
        note: '',
      };
      setPinnedEvidence((prev) => [nextItem, ...prev]);
      onToast(`Pinned ${event.id} to Evidence Ledger`);
    }
  };

  const handleUpdatePinNote = (eventId: string, note: string) => {
    setPinnedEvidence((prev) =>
      prev.map((item) =>
        item.scenarioId === scenario.id && item.eventId === eventId ? { ...item, note } : item
      )
    );
  };

  const executiveSummaryNote = executiveSummaries[scenario.id] ?? '';
  const handleUpdateExecutiveNote = (value: string) => {
    setExecutiveSummaries((prev) => ({ ...prev, [scenario.id]: value }));
  };

  const postMortemMarkdown = useMemo(
    () =>
      generatePostMortemMarkdown({
        scenario,
        emittedEvents,
        currentTick,
        remainingBlastRadius,
        executedActions,
        pinnedEvidence,
        executiveSummaryNote,
      }),
    [
      scenario,
      emittedEvents,
      currentTick,
      remainingBlastRadius,
      executedActions,
      pinnedEvidence,
      executiveSummaryNote,
    ]
  );

  const handleDownloadPostMortem = () => {
    const filename = `${scenario.code.toLowerCase()}-post-mortem.md`;
    triggerTextDownload(filename, postMortemMarkdown);
    onToast(`Downloaded ${filename}`);
  };

  const handleCopyPostMortem = async () => {
    try {
      await navigator.clipboard.writeText(postMortemMarkdown);
      setCopiedPostMortem(true);
      onToast('Copied Post-Mortem Markdown to clipboard');
      window.setTimeout(() => setCopiedPostMortem(false), 1800);
    } catch {
      onToast('Clipboard unavailable in this context; use Download .md instead.');
    }
  };

  const activeRiskStatus = allActionsCompleted
    ? { label: 'Contained', className: 'text-emerald-700 dark:text-emerald-400' }
    : emittedEvents.some((e) => e.severity === 'critical' && !e.isContainmentEvent)
      ? { label: 'Critical Active', className: 'text-red-700 dark:text-red-400' }
      : emittedEvents.some((e) => e.severity === 'warning')
        ? { label: 'Elevated', className: 'text-amber-700 dark:text-amber-400' }
        : { label: 'Nominal', className: 'text-slate-700 dark:text-slate-300' };

  return (
    <div className="mx-auto max-w-7xl px-6 py-8 space-y-6">
      {/* Workspace Header & Scenario Controls */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <span className="font-mono font-semibold text-slate-800 dark:text-slate-200">
                {scenario.code}
              </span>
              <span aria-hidden="true">·</span>
              <span>{scenario.mitreAtlasId}</span>
              <span aria-hidden="true">·</span>
              <span>Synthetic Incident Data · Simulated Defensive Actions Only</span>
            </div>
            <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-slate-50">
              {scenario.title}
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-300 max-w-3xl">
              {scenario.summary}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <label htmlFor="scenario-select" className="sr-only">
              Select synthetic incident scenario
            </label>
            <select
              id="scenario-select"
              value={scenario.id}
              onChange={(e) => handleSelectScenario(e.target.value)}
              className="px-3 py-2 text-xs font-medium bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100 rounded-lg focus-visible:outline-2 focus-visible:outline-blue-600 cursor-pointer"
            >
              {INCIDENT_SCENARIOS.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.code} — {s.title}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => setShowPostMortemModal(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-800 dark:text-slate-100 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <FileText className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Export Post-Mortem</span>
            </button>
          </div>
        </div>

        {/* Simulation Playback Bar */}
        <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                if (currentTick >= scenario.timeline.length && !isRunning) {
                  onToast('Timeline head reached end of baseline events. Execute containment or Reset.');
                  return;
                }
                setIsRunning((prev) => !prev);
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              {isRunning ? (
                <>
                  <Pause className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Pause</span>
                </>
              ) : (
                <>
                  <Play className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{currentTick >= scenario.timeline.length ? 'Timeline Complete' : 'Start Simulation'}</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleStepForward}
              disabled={currentTick >= scenario.timeline.length}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 disabled:opacity-45 disabled:cursor-not-allowed border border-slate-200 dark:border-slate-700 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <StepForward className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Step Forward</span>
            </button>

            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Reset</span>
            </button>

            <div className="inline-flex items-center p-0.5 bg-slate-100 dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700">
              {([1, 2] as const).map((spd) => (
                <button
                  key={spd}
                  type="button"
                  onClick={() => setSpeed(spd)}
                  className={`px-2.5 py-1 text-xs font-mono font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                    speed === spd
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-50 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  {spd}x
                </button>
              ))}
            </div>
          </div>

          {/* Live Session Metrics (Tabular Numerals) */}
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs">
            <div>
              <span className="text-slate-500 dark:text-slate-400 mr-1.5">Live Head:</span>
              <span className="font-mono font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                {currentTick}/{scenario.timeline.length}
              </span>
            </div>
            <div>
              <span className="text-slate-500 dark:text-slate-400 mr-1.5">Risk State:</span>
              <span className={`font-semibold ${activeRiskStatus.className}`}>
                {activeRiskStatus.label}
              </span>
            </div>
            <div>
              <span className="text-slate-500 dark:text-slate-400 mr-1.5">Blast Radius:</span>
              <span className="font-mono font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                {remainingBlastRadius}%
              </span>
            </div>
            <div>
              <span className="text-slate-500 dark:text-slate-400 mr-1.5">Contained:</span>
              <span className="font-mono font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                {executedActions.length}/{scenario.containmentActions.length}
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Live Execution Topology Strip */}
      <section
        aria-label="Live Simulated Topology"
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
            Live Execution & Containment Topology
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Reflects live simulation head · Containment actions isolate nodes forward-only
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {scenario.topology.map((node, index) => {
            const status = nodeStatuses[node.id] ?? 'nominal';
            const style = formatNodeStatus(status);
            const isHighlighted = selectedEvent?.affectedNodeId === node.id;

            return (
              <div key={node.id} className="relative flex items-stretch">
                <div
                  className={`w-full rounded-lg border p-3.5 transition-colors ${style.borderClass} ${
                    isHighlighted ? 'ring-2 ring-blue-600/50' : ''
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-[11px] font-mono text-slate-500 dark:text-slate-400">
                    <span>0{index + 1}</span>
                    <span className="truncate">{node.plane}</span>
                  </div>
                  <p className="font-display text-sm font-semibold text-slate-900 dark:text-slate-50 mt-1 truncate">
                    {node.label}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                    {node.role}
                  </p>
                  <p className={`text-xs font-semibold mt-2 ${style.textClass}`}>
                    {style.label}
                  </p>
                </div>
                {index < scenario.topology.length - 1 && (
                  <div
                    className="hidden lg:flex items-center justify-center -mx-1.5 z-10 text-slate-400 dark:text-slate-600"
                    aria-hidden="true"
                  >
                    <ArrowRight className="w-3.5 h-3.5" />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Main Split Workbench: Left Telemetry Stream + Right Tabbed Investigation Pane */}
      <section className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left: Dark-Contrast Filterable Telemetry Stream */}
        <div className="xl:col-span-7 bg-slate-950 border border-slate-800 rounded-xl overflow-hidden flex flex-col">
          {/* Telemetry Filter Toolbar */}
          <div className="p-4 border-b border-slate-800 space-y-3 bg-slate-900/70">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-sm font-semibold text-slate-100">
                  Telemetry Stream
                </h2>
                <p className="text-xs text-slate-400">
                  Click any event row to inspect read-only without affecting live containment state
                </p>
              </div>
              <div className="relative w-full sm:w-56">
                <Search
                  className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Filter actor, rule, event..."
                  aria-label="Search telemetry events"
                  className="w-full pl-8 pr-3 py-1.5 text-xs bg-slate-950 border border-slate-700 text-slate-100 placeholder:text-slate-500 rounded-lg focus-visible:outline-2 focus-visible:outline-blue-500"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              {/* Plane Segmented Filter */}
              <div className="flex flex-wrap items-center gap-1">
                {PLANES.map((plane) => (
                  <button
                    key={plane}
                    type="button"
                    onClick={() => setPlaneFilter(plane)}
                    className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                      planeFilter === plane
                        ? 'bg-blue-600 text-white'
                        : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800'
                    }`}
                  >
                    {plane}
                  </button>
                ))}
              </div>

              {/* Severity Segmented Filter */}
              <div className="flex items-center gap-1">
                {SEVERITIES.map((sev) => (
                  <button
                    key={sev}
                    type="button"
                    onClick={() => setSeverityFilter(sev)}
                    className={`px-2 py-1 text-xs font-mono rounded-md transition-colors cursor-pointer whitespace-nowrap capitalize ${
                      severityFilter === sev
                        ? 'bg-slate-700 text-slate-50'
                        : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/80'
                    }`}
                  >
                    {sev}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Stream Rows (Zero Horizontal Scroll Layout) */}
          <div className="divide-y divide-slate-800/80 max-h-[540px] overflow-y-auto telemetry-scroll">
            {filteredEvents.length === 0 ? (
              <div className="p-10 text-center space-y-3">
                <p className="text-sm font-medium text-slate-200">
                  No telemetry events match the active filters.
                </p>
                <p className="text-xs text-slate-400">
                  Adjust your plane or severity filters, or advance the simulation timeline.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setPlaneFilter('All');
                    setSeverityFilter('all');
                    setSearchQuery('');
                  }}
                  className="px-3.5 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg cursor-pointer"
                >
                  Clear Filters
                </button>
              </div>
            ) : (
              filteredEvents.map((evt) => {
                const isSelected = selectedEvent?.id === evt.id;
                const isPinned = scenarioPinnedEvidence.some((p) => p.eventId === evt.id);
                const isHead = liveHeadEvent?.id === evt.id;
                const sevStyle = formatSeverityText(evt.severity);

                return (
                  <button
                    key={evt.id}
                    type="button"
                    onClick={() => {
                      setSelectedEventId(evt.id);
                      setActiveTab('inspector');
                    }}
                    className={`w-full text-left px-4 py-3 transition-colors cursor-pointer block focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-blue-500 ${
                      isSelected
                        ? 'bg-blue-950/50'
                        : 'hover:bg-slate-900/90'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-3 text-[11px] font-mono tabular-nums">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="text-slate-500 shrink-0">#{String(evt.sequence).padStart(2, '0')}</span>
                        <span className="text-slate-400 shrink-0">{evt.timestamp}</span>
                        <span aria-hidden="true" className="text-slate-600">·</span>
                        <span className={sevStyle.className}>{sevStyle.label}</span>
                        {isHead && (
                          <>
                            <span aria-hidden="true" className="text-slate-600">·</span>
                            <span className="text-blue-400 font-semibold">HEAD</span>
                          </>
                        )}
                        {isPinned && (
                          <>
                            <span aria-hidden="true" className="text-slate-600">·</span>
                            <span className="text-amber-300">PINNED</span>
                          </>
                        )}
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className={`font-semibold ${formatVerdictClass(evt.policyVerdict)}`}>
                          {evt.policyVerdict}
                        </span>
                        <span className="text-slate-500">{evt.latencyMs}ms</span>
                      </div>
                    </div>

                    <div className="mt-1 flex items-baseline justify-between gap-2">
                      <p className="text-xs font-mono font-medium text-slate-100 truncate">
                        {evt.action}
                      </p>
                      <span className="text-[11px] text-slate-400 shrink-0">
                        {evt.plane} / {evt.actor}
                      </span>
                    </div>

                    <p className="mt-1 text-xs text-slate-300 line-clamp-2">
                      {evt.summary}
                    </p>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Right: Unified Tabbed Investigation Workbench (Inspector / Evidence / Containment) */}
        <div className="xl:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden flex flex-col">
          {/* Tab Strip */}
          <div
            role="tablist"
            aria-label="Investigation workbench panels"
            className="grid grid-cols-3 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'inspector'}
              onClick={() => setActiveTab('inspector')}
              className={`py-3 px-3 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap border-b-2 ${
                activeTab === 'inspector'
                  ? 'border-blue-600 text-blue-600 dark:text-blue-400 bg-white dark:bg-slate-900'
                  : 'border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              Inspector
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'evidence'}
              onClick={() => setActiveTab('evidence')}
              className={`py-3 px-3 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap border-b-2 tabular-nums ${
                activeTab === 'evidence'
                  ? 'border-blue-600 text-blue-600 dark:text-blue-400 bg-white dark:bg-slate-900'
                  : 'border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              Evidence ({scenarioPinnedEvidence.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'containment'}
              onClick={() => setActiveTab('containment')}
              className={`py-3 px-3 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap border-b-2 tabular-nums ${
                activeTab === 'containment'
                  ? 'border-blue-600 text-blue-600 dark:text-blue-400 bg-white dark:bg-slate-900'
                  : 'border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              Containment ({executedActions.length}/{scenario.containmentActions.length})
            </button>
          </div>

          {/* TAB 1: Forensic Inspector */}
          {activeTab === 'inspector' && selectedEvent && (
            <div className="p-5 space-y-4">
              {isInspectingHistorical && (
                <div className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs">
                  <span className="text-slate-700 dark:text-slate-300">
                    Read-only inspection of event #{selectedEvent.sequence} (live head at #{liveHeadEvent?.sequence})
                  </span>
                  <button
                    type="button"
                    onClick={() => liveHeadEvent && setSelectedEventId(liveHeadEvent.id)}
                    className="font-semibold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer whitespace-nowrap shrink-0"
                  >
                    Jump to Head
                  </button>
                </div>
              )}

              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-mono text-xs text-slate-500 dark:text-slate-400">
                    {selectedEvent.id} · {selectedEvent.timestamp}
                  </p>
                  <h3 className="font-mono text-base font-semibold text-slate-900 dark:text-slate-50 mt-0.5 break-all">
                    {selectedEvent.action}
                  </h3>
                </div>

                <button
                  type="button"
                  onClick={() => handleTogglePin(selectedEvent)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    isSelectedPinned
                      ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-300 dark:border-amber-700 text-amber-800 dark:text-amber-300'
                      : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700'
                  }`}
                >
                  {isSelectedPinned ? (
                    <>
                      <PinOff className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Pinned</span>
                    </>
                  ) : (
                    <>
                      <Pin className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Pin Evidence</span>
                    </>
                  )}
                </button>
              </div>

              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                {selectedEvent.summary}
              </p>

              {/* Key Metadata Grid */}
              <dl className="grid grid-cols-2 gap-x-4 gap-y-2.5 pt-3 border-t border-slate-200 dark:border-slate-800 text-xs">
                <div>
                  <dt className="text-slate-500 dark:text-slate-400">Plane</dt>
                  <dd className="font-medium text-slate-900 dark:text-slate-100 mt-0.5">
                    {selectedEvent.plane}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500 dark:text-slate-400">Actor</dt>
                  <dd className="font-mono font-medium text-slate-900 dark:text-slate-100 mt-0.5">
                    {selectedEvent.actor}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500 dark:text-slate-400">Policy Rule & Verdict</dt>
                  <dd className="font-mono font-medium text-slate-900 dark:text-slate-100 mt-0.5">
                    {selectedEvent.policyRuleId ?? 'N/A'} · {selectedEvent.policyVerdict}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500 dark:text-slate-400">Inline Latency</dt>
                  <dd className="font-mono font-medium text-slate-900 dark:text-slate-100 mt-0.5 tabular-nums">
                    {selectedEvent.latencyMs} ms
                  </dd>
                </div>
                {selectedEvent.mitreAtlasRef && (
                  <div className="col-span-2">
                    <dt className="text-slate-500 dark:text-slate-400">Threat Taxonomy</dt>
                    <dd className="font-mono font-medium text-slate-900 dark:text-slate-100 mt-0.5">
                      {selectedEvent.mitreAtlasRef}
                    </dd>
                  </div>
                )}
              </dl>

              {/* Dark-Contrast Sanitized JSON Payload */}
              <div className="space-y-1.5">
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  Sanitized Telemetry Payload (JSON)
                </p>
                <pre className="p-3.5 rounded-lg bg-slate-950 border border-slate-800 text-slate-100 font-mono text-xs overflow-x-auto telemetry-scroll leading-relaxed">
                  {JSON.stringify(selectedEvent.payload, null, 2)}
                </pre>
              </div>
            </div>
          )}

          {/* TAB 2: Evidence Ledger & Custom Analyst Notes */}
          {activeTab === 'evidence' && (
            <div className="p-5 space-y-5 max-h-[540px] overflow-y-auto telemetry-scroll">
              <div className="space-y-1">
                <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Pinned Forensic Evidence
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Pinned records and analyst notes are dynamically injected into the exported
                  Post-Mortem report.
                </p>
              </div>

              {scenarioPinnedEvidence.length === 0 ? (
                <div className="py-8 px-4 text-center rounded-lg border border-dashed border-slate-300 dark:border-slate-700 space-y-2">
                  <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
                    No evidence pinned yet
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Select any telemetry row and click <span className="font-semibold">Pin Evidence</span> in
                    the Inspector tab to attach forensic notes.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {scenarioPinnedEvidence.map((pin) => {
                    const matched = emittedEvents.find((e) => e.id === pin.eventId);
                    return (
                      <div
                        key={pin.eventId}
                        className="p-3.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 space-y-2.5"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedEventId(pin.eventId);
                              setActiveTab('inspector');
                            }}
                            className="text-left min-w-0 cursor-pointer group"
                          >
                            <p className="font-mono text-xs font-semibold text-blue-600 dark:text-blue-400 group-hover:underline">
                              {pin.eventId} {matched ? `· ${matched.action}` : ''}
                            </p>
                            {matched && (
                              <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                                {matched.summary}
                              </p>
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setPinnedEvidence((prev) =>
                                prev.filter(
                                  (p) => !(p.scenarioId === scenario.id && p.eventId === pin.eventId)
                                )
                              )
                            }
                            aria-label={`Remove ${pin.eventId} from evidence`}
                            className="p-1 text-slate-400 hover:text-red-600 dark:hover:text-red-400 cursor-pointer shrink-0"
                          >
                            <X className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                        </div>

                        <div>
                          <label
                            htmlFor={`note-${pin.eventId}`}
                            className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1"
                          >
                            Analyst Note
                          </label>
                          <textarea
                            id={`note-${pin.eventId}`}
                            rows={2}
                            value={pin.note}
                            onChange={(e) => handleUpdatePinNote(pin.eventId, e.target.value)}
                            placeholder="Record root-cause observation or rule verification note..."
                            className="w-full px-2.5 py-1.5 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 rounded-md focus-visible:outline-2 focus-visible:outline-blue-600 resize-y"
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Executive Analyst Conclusion (Fed into Post-Mortem) */}
              <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-2">
                <label
                  htmlFor="exec-summary-note"
                  className="block text-xs font-semibold text-slate-900 dark:text-slate-100"
                >
                  Executive Conclusion Note (Included in Post-Mortem Export)
                </label>
                <textarea
                  id="exec-summary-note"
                  rows={3}
                  value={executiveSummaryNote}
                  onChange={(e) => handleUpdateExecutiveNote(e.target.value)}
                  placeholder="Summarize incident root cause, guardrail efficacy, and follow-up hardening actions..."
                  className="w-full px-3 py-2 text-xs bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 rounded-lg focus-visible:outline-2 focus-visible:outline-blue-600 resize-y"
                />
              </div>
            </div>
          )}

          {/* TAB 3: Forward-Only Containment Playbooks */}
          {activeTab === 'containment' && (
            <div className="p-5 space-y-4 max-h-[540px] overflow-y-auto telemetry-scroll">
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1">
                  <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
                    Simulated Defensive Playbooks
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Forward-only actions execute at the live simulation head (#{currentTick}) and
                    append signed containment telemetry.
                  </p>
                </div>
              </div>

              {/* Blast Radius Progress Meter */}
              <div className="p-3.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-slate-700 dark:text-slate-300">
                    Simulated Blast Radius Remaining
                  </span>
                  <span className="font-mono font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                    {remainingBlastRadius}%
                  </span>
                </div>
                <div className="w-full h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                  <div
                    className={`h-full transition-all duration-200 ${
                      remainingBlastRadius === 0
                        ? 'bg-emerald-600'
                        : remainingBlastRadius <= 40
                          ? 'bg-amber-500'
                          : 'bg-red-600'
                    }`}
                    style={{ width: `${Math.max(4, remainingBlastRadius)}%` }}
                  />
                </div>
              </div>

              {/* Playbook Cards */}
              <div className="space-y-3">
                {scenario.containmentActions.map((action) => {
                  const executedRecord = executedActions.find((r) => r.actionId === action.id);
                  const unlocked = currentTick >= action.unlockAtTick;

                  return (
                    <div
                      key={action.id}
                      className="p-4 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950/60 space-y-2.5"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <div className="flex items-center gap-2 text-[11px] font-mono text-slate-500 dark:text-slate-400">
                            <span>{action.plane}</span>
                            <span aria-hidden="true">·</span>
                            <span>-{action.blastRadiusReduction}% blast radius</span>
                          </div>
                          <h4 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100 mt-0.5">
                            {action.label}
                          </h4>
                        </div>
                        {executedRecord ? (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 dark:text-emerald-400 shrink-0">
                            <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                            <span>Executed</span>
                          </span>
                        ) : !unlocked ? (
                          <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-400 shrink-0">
                            <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Tick #{action.unlockAtTick}</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-700 dark:text-amber-400 shrink-0">
                            <ShieldAlert className="w-4 h-4" aria-hidden="true" />
                            <span>Ready</span>
                          </span>
                        )}
                      </div>

                      <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                        {executedRecord ? action.simulatedEffectSummary : action.description}
                      </p>

                      {executedRecord ? (
                        <p className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                          Receipt {executedRecord.injectedEventId} · Applied at head tick #{executedRecord.headTick}
                        </p>
                      ) : (
                        <button
                          type="button"
                          disabled={!unlocked}
                          onClick={() => handleExecuteContainment(action)}
                          className="w-full py-2 px-3 text-xs font-semibold rounded-lg transition-colors cursor-pointer disabled:cursor-not-allowed disabled:opacity-45 bg-slate-900 dark:bg-blue-600 text-white hover:bg-slate-800 dark:hover:bg-blue-700"
                        >
                          {unlocked
                            ? `Execute Simulated Action (${action.label})`
                            : `Advance simulation to tick #${action.unlockAtTick} to unlock`}
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>

              {allActionsCompleted && (
                <div className="p-4 rounded-lg border border-emerald-300 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/30 space-y-2.5">
                  <p className="text-sm font-semibold text-emerald-900 dark:text-emerald-200">
                    Incident Fully Contained (Simulated)
                  </p>
                  <p className="text-xs text-emerald-800 dark:text-emerald-300">
                    All critical vectors are isolated. Export your session Post-Mortem Markdown
                    containing all containment receipts and pinned forensic evidence.
                  </p>
                  <button
                    type="button"
                    onClick={() => setShowPostMortemModal(true)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg transition-colors cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Review & Download Post-Mortem (.md)</span>
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </section>

      {/* Connected Post-Mortem Export Modal */}
      {showPostMortemModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="postmortem-dialog-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70"
        >
          <div className="w-full max-w-3xl max-h-[85vh] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl flex flex-col overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4">
              <div>
                <h2
                  id="postmortem-dialog-title"
                  className="font-display text-base font-semibold text-slate-900 dark:text-slate-50"
                >
                  Incident Post-Mortem Preview — {scenario.code}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Dynamically compiled from {executedActions.length} executed containment action(s)
                  and {scenarioPinnedEvidence.length} pinned evidence item(s)
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowPostMortemModal(false)}
                aria-label="Close Post-Mortem preview"
                className="p-1.5 text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 rounded-lg cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto telemetry-scroll flex-1 bg-slate-950">
              <pre className="text-xs font-mono text-slate-100 whitespace-pre-wrap leading-relaxed">
                {postMortemMarkdown}
              </pre>
            </div>

            <div className="px-6 py-4 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-end gap-3">
              <button
                type="button"
                onClick={handleCopyPostMortem}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-slate-800 dark:text-slate-100 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg transition-colors cursor-pointer"
              >
                {copiedPostMortem ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Copy Markdown</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handleDownloadPostMortem}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Download .md</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
