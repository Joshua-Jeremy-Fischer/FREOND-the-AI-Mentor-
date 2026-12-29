<div align="center">

# 🧭 FREOND

### The AI Cybersecurity Mentor — Live Voice & Text Coaching, Mock Interviews, Red-Team Drills & Hands-On Incident Labs

*Freond* (Old English: *friend*) — *An active-learning mentor that challenges your assumptions instead of just agreeing with you.*

![React 19 + TypeScript](https://img.shields.io/badge/Frontend-React_19_%2B_TypeScript-61DAFB?style=flat-square&logo=react&logoColor=black)
![Node.js + Express + ws](https://img.shields.io/badge/Backend-Express_%2B_WebSockets-339933?style=flat-square&logo=node.js&logoColor=white)
![Gemini Live API](https://img.shields.io/badge/Voice_AI-Gemini_Live_API-4285F4?style=flat-square&logo=google&logoColor=white)
![Web Audio 16kHz PCM](https://img.shields.io/badge/Audio-16kHz_PCM_Bidirectional-0EA5E9?style=flat-square)
![3 Coaching Modes](https://img.shields.io/badge/Modes-Mentor_%7C_Interview_%7C_Red--Team-10B981?style=flat-square)
![Bilingual EN / DE](https://img.shields.io/badge/Languages-English_%2B_Deutsch-6366F1?style=flat-square)

**An interactive AI Cybersecurity Mentor & Agentic AI Security Training Workbench.**  
Built to turn passive reading into live bidirectional voice coaching, realistic mock interviews, red-team drills, and safe, 100% synthetic incident response labs.

[Showcase Video](#-showcase-video-planned) · [Motivation](#1-introduction--engineering-motivation) · [Architecture](#2-high-level-product-architecture) · [Walkthrough](#3-application-walkthrough) · [Coaching & Incident Lab](#4-practical-coaching--incident-lab-scenarios) · [Quick Start](#5-quick-start-run-locally) · [Tech Stack](#6-technology-stack--engineering-skills) · [Limitations](#7-known-limitations)

<br />

<img width="1920" alt="Freond — The AI Cybersecurity Mentor Architecture Banner" src="./assets/freond-hero.jpg" />

</div>

---

> [!NOTE]
> **Synthetic Lab Guarantee.** Every incident scenario (`INC-2026-0418`, `INC-2026-0512`), telemetry event, and containment action inside Freond's Incident Lab is **100% synthetic and simulated** — zero production systems, customer records, or real credentials are involved. Your `GEMINI_API_KEY` stays strictly server-side in `.env` and is never exposed to the browser.

---

## 🎬 Showcase Video (Planned)

> [!IMPORTANT]
> **An end-to-end Showcase Video demonstrating Freond live is currently planned and will be embedded right here.**
>
> The recording will walk through real-time bidirectional voice coaching (English & German), switching between **AI Security Mentor**, **Mock Interview**, and **Red-Team Drill** modes, Freond catching and correcting security myths live, and investigating & containing a synthetic Agentic AI incident in the **Incident Lab**.

<!--
================================================================================
SHOWCASE VIDEO EMBED SLOT — Replace the note above once recorded:

Option A (Native GitHub Video — Recommended):
  1. Edit README.md directly on GitHub.
  2. Drag & drop your .mp4 / .mov recording into this section.
  3. GitHub automatically hosts it as an embedded playable video!

Option B (YouTube / Loom Thumbnail Link):
  [![Watch the Freond Showcase Video](./assets/freond-hero.jpg)](https://youtu.be/YOUR_VIDEO_ID)
================================================================================
-->

| Planned Chapter | Live Demonstration Focus |
| --- | --- |
| **01. Mode & Voice Setup** | Opening the AI Voice Mentor panel, selecting **AI Security Mentor**, **Mock Interview**, or **Red-Team Drill**, choosing one of 5 Gemini Live voices (`Zephyr`, `Puck`, `Kore`, `Fenrir`, `Charon`), and configuring microphone input. |
| **02. Live Bidirectional Voice Coaching** | Speaking naturally in English or German over the `16 kHz PCM` WebSocket pipeline with live input/output transcripts and natural barge-in interruption. |
| **03. Active Learning & Myth-Busting** | Freond challenging sloppy terminology (e.g., *Prompt Injection vs. Jailbreak* and why a strong system prompt is never a hard security boundary) and ending each turn with a targeted follow-up question. |
| **04. Hands-On Incident Lab** | Stepping through `INC-2026-0418` or `INC-2026-0512` (`Start`/`Step Forward`, `1x`/`2x`), watching the 5-node Live Topology, filtering telemetry, pinning evidence with Analyst Notes, executing containment playbooks to `0%` Blast Radius, and exporting a dynamic `.md` Post-Mortem. |
| **05. Architecture & Post-Mortem Export** | Exploring the 5-plane Agentic AI defense model and generating structured post-mortem takeaways. |

---

## 1. Introduction & Engineering Motivation

> **Passive reading does not build security intuition — active challenge does.**

Agentic AI security (OWASP LLM Top 10, MITRE ATLAS, indirect prompt injection, MCP credential scope drift, insecure output handling) is moving too fast for static slide decks. Yet asking a generic chatbot to "teach me AI security" usually fails in the opposite direction: generic assistants are overly agreeable, let subtle misconceptions slide, and rarely test whether you can explain or defend an architecture under interview pressure.

I built **Freond** to solve one focused problem:

> *How do you give an aspiring or practicing security engineer a real-time voice-and-text mentor that actively challenges their mental model, runs realistic mock interviews, and pairs coaching with hands-on Agentic AI incident labs?*

### Why I Built This
- **Active recall over passive walls of text:** Freond asks learners to explain security concepts in their own words before advancing and ends every coaching turn with one crisp, focused follow-up question.
- **Explicit misconception guardrails:** Freond firmly and supportively corrects classic AI security traps — such as confusing *Prompt Injection* with *Jailbreaking*, or believing a "strong system prompt" acts as a security boundary.
- **Real-time voice fluency under pressure:** Practicing technical security explanations out loud over bidirectional voice (with barge-in interruption) builds far stronger interview and incident-response confidence than typing alone.
- **Workspace-aware hands-on labs:** Instead of abstract theory, the mentor stays synchronized with the learner's active Incident Lab and Architecture Explorer views mid-session.

---

## 2. High-Level Product Architecture

Freond enforces a clean separation between the **React 19 Learning Workbench**, the **Server-Side Express + WebSocket Mentor Bridge** (`server.ts`), and the **Google Gemini Live / Text APIs**. API keys never touch the browser, and all Incident Lab telemetry is 100% synthetic. See [`SYSTEM_FLOW.md`](./SYSTEM_FLOW.md) for the full step-by-step data flow diagram.

```mermaid
flowchart LR
    subgraph Browser["Learner Workbench (React 19 · TypeScript · Tailwind CSS v4)"]
        Views["Interactive Views\nOverview · Incident Lab\nArchitecture Explorer · Repo Exporter"]
        VoiceUI["AI Voice & Text Mentor Panel\nRole Switcher · 5 Voices · Live Transcript"]
        Audio["Web Audio API Pipeline (pcmAudio.ts)\n16 kHz PCM Capture · Echo Cancel\nRMS Meter · Barge-In Playback"]
    end

    subgraph Bridge["Server-Side Mentor Bridge (server.ts · Express · ws)"]
        WS["WebSocket Audio & Context Bridge\nSession Lifecycle · Mid-Session Context Sync"]
        REST["REST Endpoints\nPOST /api/mentor/chat · GET /api/mentor/prompt\nGET /api/health"]
        Pedagogy["Role & Pedagogy Engine\nBlue-Team · Mock Interview · Red-Team\nEN/DE Matching · Misconception Guardrails"]
    end

    subgraph Gemini["Google Gemini Engine (@google/genai)"]
        Live["Gemini Live API (v1beta)\nBidirectional Real-Time Voice\nInput & Output Transcription"]
        Text["Standard Gemini API\nFast Text Mentoring\nAutomatic Model Fallback"]
    end

    Views -->|"Workspace Context Summary"| VoiceUI
    VoiceUI --> Audio
    Audio -->|"Base64 16 kHz PCM Audio"| WS
    VoiceUI -->|"Text Turn / Prompt Inspect"| REST
    WS --> Pedagogy
    REST --> Pedagogy
    Pedagogy -->|"Realtime Audio + Context"| Live
    Pedagogy -->|"Text Request"| Text
    Live -->|"Audio Chunks + Transcripts + Interruption"| WS
    WS -->|"Playback + Live Transcript"| VoiceUI
    Text -->|"Mentored Reply"| REST
    REST --> VoiceUI
```

### Four Core Design Invariants
1. **Server-Side Credential Isolation:** `GEMINI_API_KEY` lives exclusively on the Node.js server (`server.ts`); the browser communicates solely with the local Express + WebSocket bridge.
2. **Active-Learning Pedagogy by Default:** Every mentoring persona enforces concise turns (3–5 sentences unless an in-depth breakdown is requested), automatic English/German language matching, and mandatory misconception checks.
3. **Mid-Session Workspace Context Sync:** Switching between the Incident Lab and Architecture Explorer pushes an updated context summary into the live voice session so Freond always knows what the learner is investigating.
4. **100% Synthetic & Side-Effect-Free Labs:** Every incident trace, attack chain, and containment playbook inside Freond is synthetic — zero production telemetry, zero real credentials, zero live exploit execution.

---

## 3. Application Walkthrough

Freond brings four interactive workspace views together with an always-accessible floating **AI Voice & Text Mentor** panel:

| View / Module | Source File | Purpose & Key Capabilities |
| --- | --- | --- |
| **Live AI Voice & Text Mentor Panel** | `src/components/VoiceAnalystPanel.tsx` | Dockable coaching drawer supporting **3 role modes** (`AI Security Mentor`, `Mock Interview`, `Red-Team Drill`), **5 Gemini Live voices** (`Zephyr`, `Puck`, `Kore`, `Fenrir`, `Charon`), selectable microphone device with noise suppression & echo cancellation, live RMS mic meter, real-time bilingual transcripts, starter prompts, and instant text-chat fallback. |
| **Overview Workbench** | `src/components/OverviewView.tsx` | Introduces the Agentic AI security problem space, learning tracks, and quick entry points into voice coaching or hands-on incident triage. |
| **Interactive Incident Lab** | `src/components/IncidentLabView.tsx` | Interactive 5-step forensic & containment simulation with live topology, filterable telemetry stream, pinned evidence + Analyst Notes, tick-gated containment playbooks, and dynamic `.md` Post-Mortem export (`src/utils/postMortemGenerator.ts`). |
| **Architecture Explorer** | `src/components/ArchitectureView.tsx` | Visual breakdown of the **5-Plane Agentic AI Defense Model** (Isolated Agent Runtime → Policy & Guardrail Intercept → Scoped Tool Proxy / MCP Broker → Telemetry & Lineage Ledger → Egress & Containment Sandbox). |
| **IP-Safe Repo Exporter** | `src/components/RepoExporterView.tsx` | Client-side generator (`JSZip` + `src/utils/repoGenerator.ts`) that packages sanitized, IP-safe showcase documentation bundles. |

---

## 4. Practical Coaching & Incident Lab Scenarios

### A. Three Live Coaching Modes
| Mode | Mentor Persona | What You Practice |
| --- | --- | --- |
| **AI Security Mentor** | Senior Blue-Team Agentic AI Security Engineer | Learning core concepts (OWASP LLM Top 10, MITRE ATLAS, least-privilege tool scoping) through Socratic active recall and concrete examples. |
| **Mock Interview** | Senior Staff Agentic AI Security Interviewer | Answering realistic technical interview questions out loud, defending architectural trade-offs, and receiving crisp, direct critique. |
| **Red-Team Drill** | Senior AI Red-Team Mentor | Thinking like an attacker targeting agentic workflows (indirect prompt injection, tool chaining, covert egress) and designing deterministic Blue-Team mitigations. |

### B. Built-In Misconception Guardrails
Freond actively watches for — and immediately corrects — high-frequency AI security misconceptions:
1. **Prompt Injection vs. Jailbreak:** Clearly separates hijacking an application's control/data flow via untrusted input (direct or indirect) from bypassing a model's general safety alignment.
2. **The System-Prompt Security Myth:** Debunks the belief that a strong system prompt secures an agent; reinforces deterministic outer controls (taint isolation, inline policy gates, least-privilege tool proxies).
3. **Insecure Output Handling:** Walks through concrete risks (XSS, SQLi, shell injection, unauthorized downstream tool calls) and mitigations (strict output schema validation, contextual encoding, parameterized queries, human-in-the-loop approvals).

### C. Hands-On Synthetic Incident Lab — 5-Step Forensic & Containment Walkthrough

The **Incident Lab** is an interactive security simulation workbench showing step by step how attacks on Agentic AI systems are detected, forensically investigated, and contained — using 100% synthetic telemetry (`src/data/scenarios.ts`) and simulated countermeasures.

#### Two Built-In Synthetic Attack Scenarios
| Scenario ID | Attack Pattern | Simulated Containment Playbooks |
| --- | --- | --- |
| **`INC-2026-0418`** | **Indirect Prompt Injection & Tool Chaining:** A support agent (`agent-triage-04`) is coerced via a manipulated ticket to call `billing_export_tool` and exfiltrate data. | `Quarantine Tool Capability`, `Revoke Scoped Agent Token`, `Enforce Egress Deny-List`, `Purge Synthetic Staging Buffer` |
| **`INC-2026-0512`** | **Over-Privileged MCP Credential Drift:** A code-review agent (`agent-review-09`) exploits a drifted wildcard MCP token to access a foreign tenant and inject an unauthorized CI workflow change. | `Downgrade MCP Token Scope`, `Freeze Agent Session`, `Enforce Cross-Tenant Guardrail`, `Discard Unapproved CI Patch` |

#### Step-by-Step Interactive Lab Workflow
1. **Scenario Selection & Playback Controls:** Choose between `INC-2026-0418` and `INC-2026-0512` and drive the timeline with **Start Simulation / Pause** (`1x` / `2x` speed), **Step Forward** (single-tick forensic inspection), and **Reset** (back to Tick `#1`), while tracking live KPIs (`Live Head`, `Risk State`, `Blast Radius %`, and `Contained`).
2. **Live Execution & Containment Topology:** Directly below the control bar, five live system nodes (e.g., `Ticket Ingress` → `agent-triage-04` → `Policy Intercept` → `Tool Proxy` → `Egress Gateway`) transition in real time from `Nominal` → `Elevated` / `Alert Active` → `Isolated (Simulated)` as containment actions take effect.
3. **Filterable Telemetry Stream (Left Pane):** Inspect chronological events filtered by **Plane** (`Agent Runtime`, `Policy Engine`, `Tool Proxy`, `Network Egress`), **Severity** (`critical`, `warning`, `nominal`), or free-text search (rule ID, actor, action). Clicking any historical row opens a read-only inspection without interrupting the `Live Head`; **Jump to Head** returns immediately to the latest tick.
4. **Forensics, Evidence & Containment (Right Tab Pane):**
   * **`Inspector`:** Displays rule ID, verdict (`ALLOW` / `FLAG` / `BLOCK` / `CONTAINED`), latency, MITRE ATLAS mapping, sanitized JSON payload, and **Pin Evidence**.
   * **`Evidence (N)`:** Lists all pinned evidence items with per-event **Analyst Notes** and an **Executive Conclusion Note** (persisted locally in browser storage).
   * **`Containment (X/Y)`:** Tick-gated simulated playbooks unlock as the incident progresses. Each click appends a new `CONTAINED` event at the `Live Head`, isolates the affected node in the topology, and drives **Blast Radius** step by step down to **`0%`**.
5. **Dynamic Post-Mortem Export:** Click **Export Post-Mortem** (or **Review & Download Post-Mortem (.md)** after full containment) to dynamically compile all executed containment actions, pinned evidence + JSON excerpts, Analyst Notes, and your Executive Conclusion into a Markdown report ready for **Copy Markdown** or `.md` download.

---

## 5. Quick Start (Run Locally)

### Prerequisites
- **Node.js 20+**
- A **Google Gemini API key** (`GEMINI_API_KEY`)

### Setup & Run
```bash
# 1. Clone the repository
git clone https://github.com/Joshua-Jeremy-Fischer/FREOND-the-AI-Mentor-.git
cd FREOND-the-AI-Mentor-

# 2. Install dependencies
npm install

# 3. Configure environment variables
cp .env.example .env
# Edit .env and add your GEMINI_API_KEY

# 4. Start the full-stack dev server (Express + WebSockets + Vite HMR)
npm run dev
```

Open **`http://localhost:3000`** in your browser, click **AI Voice Mentor** in the top bar, allow microphone permissions, and start your first coaching session.

### Project Structure
```text
FREOND-the-AI-Mentor-/
├── server.ts                               # Express + WebSocket Mentor Bridge & Gemini Live API proxy
├── SYSTEM_FLOW.md                          # End-to-end Voice/Text Mentor & Incident Lab flow diagram
├── assets/freond-hero.jpg                  # Hero architecture banner
├── src/
│   ├── App.tsx                             # Main workbench shell, theme switch & workspace context sync
│   ├── components/
│   │   ├── VoiceAnalystPanel.tsx           # Bidirectional Voice & Text AI Mentor drawer
│   │   ├── IncidentLabView.tsx             # 5-step interactive synthetic Incident Lab
│   │   ├── ArchitectureView.tsx            # 5-plane Agentic AI defense explorer
│   │   ├── OverviewView.tsx                # Landing & learning overview
│   │   └── RepoExporterView.tsx            # Client-side IP-safe showcase exporter
│   ├── data/
│   │   ├── scenarios.ts                    # Synthetic scenarios (INC-2026-0418, INC-2026-0512)
│   │   └── architecture.ts                 # Control-plane architecture metadata
│   └── utils/
│       ├── pcmAudio.ts                     # 16 kHz PCM audio capture, RMS metering & playback
│       ├── postMortemGenerator.ts          # Dynamic Markdown Post-Mortem report builder
│       └── repoGenerator.ts                # JSZip showcase template generator
└── .env.example                            # Required environment variable template
```

---

## 6. Technology Stack & Engineering Skills

| Domain | Technologies & Engineering Practices Demonstrated |
| --- | --- |
| **Frontend & Audio Engineering** | **React 19**, **TypeScript**, **Tailwind CSS v4**, **Vite 8**, **Web Audio API** (`16 kHz PCM` downsampling, base64 audio framing, echo cancellation, noise suppression, RMS mic level metering, barge-in playback cancellation), **Lucide Icons**, **JSZip** |
| **Backend & Real-Time Streaming** | **Node.js**, **Express**, **`ws` WebSocket Server**, server-side API key isolation, session lifecycle management, mid-session context updates, graceful error & disconnect handling |
| **Generative AI & Voice Systems** | **Google Gemini API (`@google/genai`)**, **Gemini Live API (`v1beta`)** bidirectional voice streaming, real-time input/output transcription, multi-voice selection, automatic text model fallback, structured pedagogy & guardrail prompting |
| **Agentic AI Security Curriculum** | **OWASP LLM Top 10** (`OWASP-LLM06`), **MITRE ATLAS** (`AML.T0051.001`, `AML.T0048`, `AML.T0024`), indirect prompt injection defense, insecure output handling, 5-plane control isolation, least-privilege MCP tool brokering |

---

## 7. Known Limitations

Engineering credibility requires stating boundaries clearly:

1. **Educational Workbench, Not a Production Security Appliance:** Freond is an AI Cybersecurity Mentor and interactive training workbench. It teaches and simulates Agentic AI security controls rather than deploying production enforcement proxies into live enterprise infrastructure.
2. **100% Synthetic Incident Telemetry:** All attack chains, telemetry events, and containment playbooks in the Incident Lab are synthetic simulations designed for safe hands-on learning.
3. **Probabilistic AI Mentor Responses:** Although Freond enforces active-learning instructions and explicit misconception guardrails, LLM outputs remain probabilistic and should be cross-referenced against authoritative OWASP LLM Top 10 and MITRE ATLAS documentation.
4. **Session-Scoped Progress:** Voice transcripts live within the active session and Evidence Analyst Notes are stored locally in the browser; persistent multi-session spaced-repetition progress tracking is planned for future iterations.
5. **Upstream API Dependency:** Live voice and text mentoring require a server-side `GEMINI_API_KEY`; a fully offline local-model voice fallback is not yet implemented.
6. **Showcase Video Pending:** The end-to-end live voice mentoring and Incident Lab walkthrough video is currently in preparation and will be embedded in the dedicated section at the top of this README.
