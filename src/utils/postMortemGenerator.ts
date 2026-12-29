import {
  ExecutedContainmentRecord,
  IncidentScenario,
  PinnedEvidenceItem,
  TelemetryEvent,
} from '../types';

export interface PostMortemBuildInput {
  scenario: IncidentScenario;
  emittedEvents: TelemetryEvent[];
  currentTick: number;
  remainingBlastRadius: number;
  executedActions: ExecutedContainmentRecord[];
  pinnedEvidence: PinnedEvidenceItem[];
  executiveSummaryNote: string;
}

export function generatePostMortemMarkdown(input: PostMortemBuildInput): string {
  const {
    scenario,
    emittedEvents,
    currentTick,
    remainingBlastRadius,
    executedActions,
    pinnedEvidence,
    executiveSummaryNote,
  } = input;

  const generatedUtc = new Date().toISOString();
  const totalActions = scenario.containmentActions.length;
  const completedCount = executedActions.length;
  const containmentStatus =
    completedCount === totalActions
      ? 'CONTAINED (All Playbooks Executed)'
      : completedCount > 0
        ? `PARTIAL CONTAINMENT (${completedCount}/${totalActions} Playbooks Executed)`
        : 'UNCONTAINED (Investigation Active)';

  const criticalCount = emittedEvents.filter((e) => e.severity === 'critical').length;
  const warningCount = emittedEvents.filter((e) => e.severity === 'warning').length;

  const containmentSection =
    executedActions.length === 0
      ? '_No simulated defensive containment actions were executed during this session._'
      : executedActions
          .map((action, idx) => {
            return [
              `### ${idx + 1}. ${action.label}`,
              `- **Executed At (UTC):** \`${action.executedAt}\``,
              `- **Simulation Head Tick:** \`#${action.headTick}\``,
              `- **Generated Telemetry ID:** \`${action.injectedEventId}\``,
              `- **Blast-Radius Reduction:** \`-${action.blastRadiusReduction}%\``,
              `- **Simulated Effect:** ${action.simulatedEffectSummary}`,
            ].join('\n');
          })
          .join('\n\n');

  const scenarioPins = pinnedEvidence.filter((item) => item.scenarioId === scenario.id);

  const evidenceSection =
    scenarioPins.length === 0
      ? '_No telemetry events were pinned to the Evidence Ledger during this session._'
      : scenarioPins
          .map((pin, idx) => {
            const matchedEvent = emittedEvents.find((e) => e.id === pin.eventId);
            if (!matchedEvent) {
              return `### ${idx + 1}. Event \`${pin.eventId}\`\n- **Analyst Note:** ${pin.note.trim() || '_No analyst note recorded._'}`;
            }
            const excerpt = JSON.stringify(matchedEvent.payload, null, 2);
            return [
              `### ${idx + 1}. [${matchedEvent.severity.toUpperCase()}] ${matchedEvent.action} (\`${matchedEvent.id}\`)`,
              `- **Timestamp:** \`${matchedEvent.timestamp}\` | **Plane:** ${matchedEvent.plane} | **Actor:** \`${matchedEvent.actor}\``,
              `- **Policy Verdict:** \`${matchedEvent.policyVerdict}\`${matchedEvent.policyRuleId ? ` (\`${matchedEvent.policyRuleId}\`)` : ''}`,
              `- **Summary:** ${matchedEvent.summary}`,
              `- **Analyst Note:** ${pin.note.trim() ? pin.note.trim() : '_No custom analyst note provided._'}`,
              '',
              '```json',
              excerpt,
              '```',
            ].join('\n');
          })
          .join('\n\n');

  const conclusionText = executiveSummaryNote.trim()
    ? executiveSummaryNote.trim()
    : 'Synthetic scenario evaluated inside the client-side Freond Incident Lab. Review pinned forensic evidence and containment receipts above to validate policy coverage before promoting rule updates.';

  return `# Incident Post-Mortem Report — ${scenario.code}

> **Synthetic Safety Notice:** This report was generated from a 100% synthetic Agentic AI security simulation. All telemetry records are sanitized and all containment actions are simulated.

## 1. Incident Summary

| Field | Value |
| --- | --- |
| **Incident Code** | \`${scenario.code}\` |
| **Scenario Title** | ${scenario.title} |
| **Attack Vector** | ${scenario.attackVector} |
| **MITRE ATLAS / Taxonomy** | \`${scenario.mitreAtlasId}\` |
| **Synthetic Environment** | \`${scenario.environmentTag}\` |
| **Containment Status** | ${containmentStatus} |
| **Remaining Blast Radius** | \`${remainingBlastRadius}%\` (from \`${scenario.initialBlastRadius}%\`) |
| **Telemetry Head Progress** | \`${currentTick}/${scenario.timeline.length}\` baseline events + \`${executedActions.length}\` containment receipts |
| **Severity Breakdown** | \`${criticalCount}\` critical · \`${warningCount}\` warning · \`${emittedEvents.length}\` total emitted |
| **Report Generated (UTC)** | \`${generatedUtc}\` |

## 2. Executive Analyst Conclusion

${conclusionText}

## 3. Executed Simulated Containment Actions (${completedCount}/${totalActions})

${containmentSection}

## 4. Pinned Forensic Evidence & Analyst Notes (${scenarioPins.length})

${evidenceSection}

## 5. Recommended Next Steps (IP-Safe Verification)

1. Export the sanitized trace bundle alongside this post-mortem for regression testing in CI.
2. Confirm least-privilege capability scopes remain enforced at the Tool Proxy boundary.
3. Re-run the synthetic scenario after policy updates to confirm deterministic block verdicts.
`;
}

export function triggerTextDownload(filename: string, content: string, mimeType = 'text/markdown;charset=utf-8'): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}
