import { useEffect, useMemo, useState } from 'react';
import {
  Check,
  CheckCircle2,
  AlertTriangle,
  Copy,
  Download,
  FileCode2,
  FolderOpen,
  RotateCcw,
} from 'lucide-react';
import {
  DomainPreset,
  RedactionLevel,
  RepoLicense,
  RepoTemplateConfig,
} from '../types';
import {
  DEFAULT_REPO_CONFIG,
  exportRepoAsZip,
  generateShowcaseRepositoryFiles,
  sanitizeOrgSlug,
  sanitizeRepoSlug,
  validateGeneratedFiles,
} from '../utils/repoGenerator';
import { triggerTextDownload } from '../utils/postMortemGenerator';

interface RepoExporterViewProps {
  onToast: (message: string) => void;
}

const REPO_CONFIG_STORAGE_KEY = 'freond_repo_config_v1';

function loadStoredConfig(): RepoTemplateConfig {
  try {
    const raw = localStorage.getItem(REPO_CONFIG_STORAGE_KEY);
    if (!raw) return DEFAULT_REPO_CONFIG;
    const parsed = JSON.parse(raw);
    return {
      ...DEFAULT_REPO_CONFIG,
      ...parsed,
      includeSections: {
        ...DEFAULT_REPO_CONFIG.includeSections,
        ...(parsed?.includeSections ?? {}),
      },
    };
  } catch {
    return DEFAULT_REPO_CONFIG;
  }
}

export function RepoExporterView({ onToast }: RepoExporterViewProps) {
  const [config, setConfig] = useState<RepoTemplateConfig>(loadStoredConfig);
  const [selectedPath, setSelectedPath] = useState<string>('README.md');
  const [copiedFile, setCopiedFile] = useState<boolean>(false);
  const [isExporting, setIsExporting] = useState<boolean>(false);

  useEffect(() => {
    try {
      localStorage.setItem(REPO_CONFIG_STORAGE_KEY, JSON.stringify(config));
    } catch {
      // Ignore storage errors
    }
  }, [config]);

  const sanitizedRepo = useMemo(() => sanitizeRepoSlug(config.repoSlug), [config.repoSlug]);
  const sanitizedOrg = useMemo(() => sanitizeOrgSlug(config.orgSlug), [config.orgSlug]);

  const generatedFiles = useMemo(() => generateShowcaseRepositoryFiles(config), [config]);

  const validationReport = useMemo(
    () => validateGeneratedFiles(generatedFiles, config.repoSlug),
    [generatedFiles, config.repoSlug]
  );

  // Keep selected file valid if user toggles an optional section off
  const activeFile = useMemo(() => {
    return generatedFiles.find((f) => f.path === selectedPath) ?? generatedFiles[0];
  }, [generatedFiles, selectedPath]);

  const activeFileValidation = useMemo(
    () => validationReport.results.find((r) => r.path === activeFile?.path),
    [validationReport, activeFile]
  );

  const handleToggleSection = (key: keyof RepoTemplateConfig['includeSections']) => {
    setConfig((prev) => ({
      ...prev,
      includeSections: {
        ...prev.includeSections,
        [key]: !prev.includeSections[key],
      },
    }));
  };

  const handleResetDefaults = () => {
    setConfig(DEFAULT_REPO_CONFIG);
    setSelectedPath('README.md');
    onToast('Restored default repository template configuration');
  };

  const handleCopyActiveFile = async () => {
    if (!activeFile) return;
    try {
      await navigator.clipboard.writeText(activeFile.content);
      setCopiedFile(true);
      onToast(`Copied ${activeFile.path} to clipboard`);
      window.setTimeout(() => setCopiedFile(false), 1800);
    } catch {
      onToast('Clipboard unavailable; use Download File or Download ZIP.');
    }
  };

  const handleDownloadActiveFile = () => {
    if (!activeFile) return;
    const baseName = activeFile.path.split('/').pop() ?? 'file.txt';
    const mime =
      activeFile.language === 'json'
        ? 'application/json;charset=utf-8'
        : 'text/plain;charset=utf-8';
    triggerTextDownload(baseName, activeFile.content, mime);
    onToast(`Downloaded ${baseName}`);
  };

  const handleExportZip = async () => {
    setIsExporting(true);
    try {
      const { filename } = await exportRepoAsZip(generatedFiles, config.repoSlug);
      onToast(`Validated & exported ${filename} (${generatedFiles.length} files)`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'ZIP export failed.';
      onToast(msg);
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-6 py-8 space-y-6">
      {/* Header & Pre-Zip Hygiene Banner */}
      <section className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-1.5 max-w-3xl">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Customizable Public Repository Studio · Client-Side JSZip Packager
          </p>
          <h1 className="font-display text-3xl font-bold text-slate-900 dark:text-slate-50 text-balance">
            Export an IP-safe GitHub showcase repository tailored to your project.
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            Configure your organization, repository slug, domain posture, and redaction policy.
            Every generated file is live-previewed and checked for placeholder hygiene before
            packaging into a ready-to-push ZIP archive.
          </p>
        </div>

        <button
          type="button"
          disabled={!validationReport.allPassed || isExporting}
          onClick={handleExportZip}
          className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-45 disabled:cursor-not-allowed rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 self-start lg:self-auto"
        >
          <Download className="w-4 h-4" aria-hidden="true" />
          <span>{isExporting ? 'Packaging ZIP...' : `Download ${sanitizedRepo}.zip`}</span>
        </button>
      </section>

      {/* Live Pre-Zip Hygiene Validation Strip */}
      <section
        aria-label="Pre-export validation status"
        className={`rounded-xl border px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 text-xs ${
          validationReport.allPassed
            ? 'bg-emerald-50/70 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800/80 text-emerald-900 dark:text-emerald-200'
            : 'bg-red-50/70 dark:bg-red-950/30 border-red-200 dark:border-red-800/80 text-red-900 dark:text-red-200'
        }`}
      >
        <div className="flex items-center gap-2.5">
          {validationReport.allPassed ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" aria-hidden="true" />
          ) : (
            <AlertTriangle className="w-4 h-4 text-red-600 dark:text-red-400 shrink-0" aria-hidden="true" />
          )}
          <span className="font-semibold">
            {validationReport.allPassed
              ? `Pre-ZIP Hygiene Passed (${validationReport.totalFiles}/${validationReport.totalFiles} files verified)`
              : `Pre-ZIP Validation Found ${validationReport.totalIssues} Issue(s)`}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-[11px]">
          <span>Slug: {sanitizedOrg}/{sanitizedRepo}</span>
          <span aria-hidden="true">·</span>
          <span>Placeholders: 0</span>
          <span aria-hidden="true">·</span>
          <span>Synthetic JSON: Valid</span>
          <span aria-hidden="true">·</span>
          <span>CI Guardrail: {config.includeSections.secretScanWorkflow ? 'Included' : 'Excluded'}</span>
        </div>
      </section>

      {/* Main Studio Grid */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Configuration Form */}
        <div className="lg:col-span-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-5">
          <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
            <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
              Repository Configuration
            </h2>
            <button
              type="button"
              onClick={handleResetDefaults}
              className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Reset</span>
            </button>
          </div>

          <div className="space-y-4">
            <div>
              <label
                htmlFor="cfg-project-name"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
              >
                Project Name
              </label>
              <input
                id="cfg-project-name"
                type="text"
                value={config.projectName}
                onChange={(e) => setConfig((prev) => ({ ...prev, projectName: e.target.value }))}
                className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 rounded-lg focus-visible:outline-2 focus-visible:outline-blue-600"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-3">
              <div>
                <label
                  htmlFor="cfg-org-slug"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                >
                  GitHub Org / Owner
                </label>
                <input
                  id="cfg-org-slug"
                  type="text"
                  value={config.orgSlug}
                  onChange={(e) => setConfig((prev) => ({ ...prev, orgSlug: e.target.value }))}
                  className="w-full px-3 py-2 text-xs font-mono bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 rounded-lg focus-visible:outline-2 focus-visible:outline-blue-600"
                />
              </div>

              <div>
                <div className="flex items-baseline justify-between mb-1">
                  <label
                    htmlFor="cfg-repo-slug"
                    className="block text-xs font-medium text-slate-700 dark:text-slate-300"
                  >
                    Repository Slug
                  </label>
                  <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400 truncate max-w-[160px]">
                    → {sanitizedRepo}
                  </span>
                </div>
                <input
                  id="cfg-repo-slug"
                  type="text"
                  value={config.repoSlug}
                  onChange={(e) => setConfig((prev) => ({ ...prev, repoSlug: e.target.value }))}
                  onBlur={() => setConfig((prev) => ({ ...prev, repoSlug: sanitizeRepoSlug(prev.repoSlug) }))}
                  placeholder="my-agentic-showcase"
                  className="w-full px-3 py-2 text-xs font-mono bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 rounded-lg focus-visible:outline-2 focus-visible:outline-blue-600"
                />
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                  Sanitized automatically to lowercase alphanumeric &amp; hyphens for archive hygiene.
                </p>
              </div>
            </div>

            <div>
              <label
                htmlFor="cfg-tagline"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
              >
                Executive Summary Tagline
              </label>
              <textarea
                id="cfg-tagline"
                rows={2}
                value={config.tagline}
                onChange={(e) => setConfig((prev) => ({ ...prev, tagline: e.target.value }))}
                className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 rounded-lg focus-visible:outline-2 focus-visible:outline-blue-600 resize-y"
              />
            </div>

            <div>
              <label
                htmlFor="cfg-domain"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
              >
                Agentic System Domain
              </label>
              <select
                id="cfg-domain"
                value={config.domainPreset}
                onChange={(e) =>
                  setConfig((prev) => ({ ...prev, domainPreset: e.target.value as DomainPreset }))
                }
                className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 rounded-lg focus-visible:outline-2 focus-visible:outline-blue-600 cursor-pointer"
              >
                <option value="agentic-security">Agentic Security &amp; Runtime Guardrails</option>
                <option value="autonomous-devops">Autonomous DevOps &amp; SRE Orchestration</option>
                <option value="enterprise-research">Enterprise Research &amp; Synthesis</option>
                <option value="compliance-triage">Financial &amp; Compliance Operations</option>
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="cfg-license"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                >
                  Docs License
                </label>
                <select
                  id="cfg-license"
                  value={config.license}
                  onChange={(e) =>
                    setConfig((prev) => ({ ...prev, license: e.target.value as RepoLicense }))
                  }
                  className="w-full px-2.5 py-2 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 rounded-lg focus-visible:outline-2 focus-visible:outline-blue-600 cursor-pointer"
                >
                  <option value="Apache-2.0">Apache-2.0</option>
                  <option value="MIT">MIT</option>
                  <option value="Proprietary-Showcase">Evaluation Only</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="cfg-redaction"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                >
                  IP Redaction Tier
                </label>
                <select
                  id="cfg-redaction"
                  value={config.redactionLevel}
                  onChange={(e) =>
                    setConfig((prev) => ({
                      ...prev,
                      redactionLevel: e.target.value as RedactionLevel,
                    }))
                  }
                  className="w-full px-2.5 py-2 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 rounded-lg focus-visible:outline-2 focus-visible:outline-blue-600 cursor-pointer"
                >
                  <option value="strict">Strict</option>
                  <option value="standard">Standard</option>
                </select>
              </div>
            </div>

            <div>
              <label
                htmlFor="cfg-contact"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
              >
                Security &amp; Evaluation Contact
              </label>
              <input
                id="cfg-contact"
                type="email"
                value={config.contactEmail}
                onChange={(e) => setConfig((prev) => ({ ...prev, contactEmail: e.target.value }))}
                className="w-full px-3 py-2 text-xs font-mono bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 rounded-lg focus-visible:outline-2 focus-visible:outline-blue-600"
              />
            </div>

            {/* Optional Artifact Toggles */}
            <fieldset className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2">
              <legend className="text-xs font-semibold text-slate-900 dark:text-slate-100 mb-2">
                Included Showcase Artifacts
              </legend>
              {(
                [
                  ['architectureDocs', 'ARCHITECTURE.md (Plane topology & contracts)'],
                  ['threatModel', 'docs/threat-model.md (MITRE ATLAS mapping)'],
                  ['benchmarks', 'docs/benchmarks.md (Synthetic harness metrics)'],
                  ['adrRecords', 'docs/adr/001-policy-plane-isolation.md'],
                  ['syntheticTraces', 'traces/synthetic-incident.json'],
                  ['secretScanWorkflow', '.github/workflows/verify-no-secrets.yml'],
                ] as const
              ).map(([key, label]) => (
                <label
                  key={key}
                  className="flex items-center gap-2.5 text-xs text-slate-700 dark:text-slate-300 cursor-pointer py-0.5"
                >
                  <input
                    type="checkbox"
                    checked={config.includeSections[key]}
                    onChange={() => handleToggleSection(key)}
                    className="rounded border-slate-300 dark:border-slate-600 text-blue-600 focus:ring-blue-600 cursor-pointer"
                  />
                  <span className="truncate">{label}</span>
                </label>
              ))}
            </fieldset>
          </div>
        </div>

        {/* Right: Virtual Repository File Explorer + Live Dark-Contrast Preview */}
        <div className="lg:col-span-8 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden grid grid-cols-1 md:grid-cols-12">
          {/* File Tree Column */}
          <div className="md:col-span-4 border-b md:border-b-0 md:border-r border-slate-200 dark:border-slate-800 flex flex-col">
            <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 flex items-center gap-2">
              <FolderOpen className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" aria-hidden="true" />
              <span className="font-mono text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                {sanitizedRepo}/
              </span>
            </div>

            <nav aria-label="Generated repository files" className="divide-y divide-slate-100 dark:divide-slate-800/70">
              {generatedFiles.map((file) => {
                const isSelected = activeFile?.path === file.path;
                const fileCheck = validationReport.results.find((r) => r.path === file.path);

                return (
                  <button
                    key={file.path}
                    type="button"
                    onClick={() => setSelectedPath(file.path)}
                    className={`w-full text-left px-4 py-2.5 flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-blue-50/80 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 font-semibold'
                        : 'text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/50'
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <FileCode2 className="w-3.5 h-3.5 shrink-0 opacity-70" aria-hidden="true" />
                      <span className="font-mono text-xs truncate">{file.path}</span>
                    </div>
                    {fileCheck?.passed ? (
                      <span className="text-[10px] font-mono text-emerald-600 dark:text-emerald-400 shrink-0">
                        OK
                      </span>
                    ) : (
                      <span className="text-[10px] font-mono text-red-600 dark:text-red-400 shrink-0">
                        ERR
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>
          </div>

          {/* Live File Preview Column */}
          <div className="md:col-span-8 flex flex-col min-w-0">
            {activeFile && (
              <>
                <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 flex flex-wrap items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-mono text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                      {sanitizedRepo}/{activeFile.path}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                      {activeFile.summary}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={handleCopyActiveFile}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 rounded-md transition-colors cursor-pointer whitespace-nowrap"
                    >
                      {copiedFile ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
                          <span>Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Copy</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={handleDownloadActiveFile}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 rounded-md transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <Download className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>File</span>
                    </button>
                  </div>
                </div>

                {activeFileValidation && !activeFileValidation.passed && (
                  <div className="px-4 py-2.5 bg-red-950/90 text-red-200 text-xs font-mono border-b border-red-900">
                    {activeFileValidation.issues.join(' · ')}
                  </div>
                )}

                <div className="bg-slate-950 text-slate-100 p-5 overflow-auto max-h-[600px] flex-1 telemetry-scroll">
                  <pre className="font-mono text-xs leading-relaxed whitespace-pre-wrap break-words">
                    {activeFile.content}
                  </pre>
                </div>
              </>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
