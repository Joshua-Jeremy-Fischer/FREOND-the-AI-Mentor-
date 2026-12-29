# Freond: Detailed System Flow Diagram

This document provides a technical walkthrough of how data and real-time audio move through **Freond — The AI Cybersecurity Mentor**, from the moment a learner speaks or types a question to the live mentored response and interactive Incident Lab feedback.

## 🏗️ High-Level Architectural Flow

```text
====================================================================================================
                                 LEARNER WORKBENCH (React 19 Frontend)
====================================================================================================
    (1) Speak / Type Question           (2) Workspace Context             (9) Live Audio & UI
   [ Mic 16kHz PCM / Text Input ]      [ Active View + Lab State ]       [ Voice Playback + Text ]
                 |                                |                                 ^
                 v                                v                                 |
+---------------------------------+  +---------------------------+  +-------------------------------+
|       VoiceAnalystPanel         |  |    Interactive Views      |  |    Audio Output & Transcript  |
|  - Role: Mentor/Interview/Red   |  |  - Overview               |  |  - PCM16 -> Float32 Playback  |
|  - Voice: Zephyr/Puck/Kore/...  |  |  - Incident Lab           |  |  - Barge-In Interruption      |
|  - Echo Cancel + RMS Meter      |  |  - Architecture Explorer  |  |  - Bilingual Live Transcript  |
+----------------+----------------+  +-------------+-------------+  +---------------+---------------+
                 |                                 |                                ^
                 | (3a) WebSocket: PCM Audio       | (3b) Context Update            | (8) Audio +
                 | (3c) POST /api/mentor/chat      |      & Role Sync               |     Transcript
                 v                                 v                                |
====================================================================================================
                                 MENTOR BRIDGE (Express + ws Backend)
====================================================================================================
                 |                                                                  ^
                 v                                                                  |
+-----------------------------------------------------------------------------------+---------------+
|                                      server.ts                                                    |
|  - Keeps GEMINI_API_KEY strictly server-side                                                      |
|  - Builds role-aware & workspace-aware mentor instructions (EN / DE)                              |
|  - Enforces active-learning rules & misconception guardrails                                      |
|  - Routes Voice -> WebSocket Bridge | Text -> POST /api/mentor/chat | Inspect -> /api/mentor/prompt
+-----------------------------------------+-----------------------------------------+---------------+
                                          |                                         ^
                   +----------------------+----------------------+                  |
                   | (4a) Bidirectional Stream                   | (4b) REST Call   |
                   v                                             v                  |
====================================================================================================
                                   GOOGLE GEMINI AI ENGINE
====================================================================================================
     +-----------------------------------+         +------------------------------------+
     |     Gemini Live API (v1beta)      |         |    Standard Gemini Interactions    |
     |  - Real-time PCM Audio I/O        |         |  - Fast Text Mentoring             |
     |  - Input & Output Transcription   |         |  - Automatic Model Fallback        |
     |  - Mid-session Context Updates    |         |  - Concise Active-Learning Turns   |
     +-----------------+-----------------+         +------------------+-----------------+
                       |                                              |
                       | (5-7) Spoken Coaching + Transcripts          | (5-7) Written Coaching
                       +----------------------+-----------------------+
                                              |
                                              v
                                (Returned via Bridge to Learner)
```

## 📂 Step-by-Step Component & Route Mapping

| Step | Action | Layer / Component | Key Responsibility |
| :--- | :--- | :--- | :--- |
| **1** | Learner opens Mentor & selects mode | `VoiceAnalystPanel` (Frontend) | Selects `mentor`, `interview`, or `red-team` mode + voice (`Zephyr`, `Puck`, `Kore`, `Fenrir`, `Charon`) |
| **2** | Mic capture & PCM encoding | `pcmAudio` utility (Frontend) | Downsamples mic audio to `16 kHz PCM16` base64 with echo cancellation & live RMS meter |
| **3** | Real-time streaming or chat request | `WebSocket` / `POST /api/mentor/chat` | Streams audio chunks & workspace context updates cleanly to the Node.js server |
| **4** | Instruction & guardrail assembly | `server.ts` (Backend) | Combines role persona, active-learning pedagogy, misconception guardrails, and current lab context |
| **5** | AI mentoring turn | Gemini Live API / Standard Gemini API | Generates spoken audio + live transcripts (or fast text coaching) in English or German |
| **6** | Barge-in & audio playback | `VoiceAnalystPanel` (Frontend) | Plays queued audio chunks and cancels playback immediately if the learner interrupts |
| **7** | Hands-on Incident Lab practice | `IncidentLabView` (Frontend) | Runs synthetic Agentic AI attack chains (`traces/synthetic-incident.json`) and simulated containment playbooks |

## 🧪 Data Lifecycle

1.  **Learner Turn:** `16 kHz PCM` audio stream or text message + active `roleMode` (`mentor` | `interview` | `red-team`) + `contextSummary` (current Freond view/incident).
2.  **Mentor Instruction:** Server-assembled coaching persona with active-learning rules (ask learner to explain in own words, end with a focused follow-up question, distinguish Prompt Injection vs. Jailbreak).
3.  **Live Response:** Streaming `audio` frames + `inputTranscript` + `outputTranscript` + `interrupted` / `turnComplete` control events.
4.  **Lab Practice Artifacts:** 100% synthetic telemetry events (`INC-SYNTH-001`) and simulated containment actions that reduce blast radius to `0%`.

---

### Key Takeaway
Notice how the **Browser** never holds raw API keys and never talks directly to the Gemini endpoints. Everything flows through the **Express + WebSocket Mentor Bridge**, which keeps credentials safe, injects active-learning guardrails, and keeps the AI Mentor synchronized with whatever security lab or architecture view the learner is exploring.
