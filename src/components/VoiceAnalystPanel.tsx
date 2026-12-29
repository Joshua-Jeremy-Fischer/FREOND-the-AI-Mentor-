import { FormEvent, useCallback, useEffect, useRef, useState } from 'react';
import {
  Mic,
  MicOff,
  Phone,
  PhoneOff,
  Send,
  Volume2,
  X,
  AlertCircle,
  FileCode2,
  Trash2,
  RefreshCw,
} from 'lucide-react';
import {
  computeRmsLevel,
  downsampleFloat32To16k,
  float32ToPcm16Base64,
  pcm16Base64ToFloat32,
} from '../utils/pcmAudio';

interface VoiceAnalystPanelProps {
  isOpen: boolean;
  onClose: () => void;
  contextSummary: string;
  onToast: (message: string) => void;
}

type ConnectionState = 'idle' | 'connecting' | 'live' | 'error';
type MentorRoleMode = 'mentor' | 'interview' | 'red-team';

interface TranscriptEntry {
  id: string;
  speaker: 'user' | 'ai';
  text: string;
  timestamp: string;
}

interface AudioInputOption {
  deviceId: string;
  label: string;
}

const MIC_STORAGE_KEY = 'freond_selected_mic_v1';

const ROLE_OPTIONS: Array<{ id: MentorRoleMode; label: string }> = [
  { id: 'mentor', label: 'AI Security Mentor' },
  { id: 'interview', label: 'Mock Interview' },
  { id: 'red-team', label: 'Red-Team Drill' },
];

const VOICE_OPTIONS = [
  { id: 'Zephyr', label: 'Zephyr' },
  { id: 'Puck', label: 'Puck' },
  { id: 'Kore', label: 'Kore' },
  { id: 'Fenrir', label: 'Fenrir' },
  { id: 'Charon', label: 'Charon' },
];

const STARTER_PROMPTS = [
  'Teach me how to become an AI security engineer',
  'Explain Prompt Injection with an example and defenses',
  'Explain Insecure Output Handling with an example',
  "Isn't a strong system prompt enough to stop prompt injection?",
];

function nowClock(): string {
  return new Date().toISOString().slice(11, 19) + ' UTC';
}

function loadSavedMicId(): string {
  try {
    return localStorage.getItem(MIC_STORAGE_KEY) || 'default';
  } catch {
    return 'default';
  }
}

export function VoiceAnalystPanel({
  isOpen,
  onClose,
  contextSummary,
  onToast,
}: VoiceAnalystPanelProps) {
  const [connectionState, setConnectionState] = useState<ConnectionState>('idle');
  const [roleMode, setRoleMode] = useState<MentorRoleMode>('mentor');
  const [selectedVoice, setSelectedVoice] = useState<string>('Zephyr');
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [isModelSpeaking, setIsModelSpeaking] = useState<boolean>(false);
  const [isTextLoading, setIsTextLoading] = useState<boolean>(false);
  const [micLevel, setMicLevel] = useState<number>(0);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [transcripts, setTranscripts] = useState<TranscriptEntry[]>([]);
  const [textInput, setTextInput] = useState<string>('');
  const [showSystemPrompt, setShowSystemPrompt] = useState<boolean>(false);
  const [systemPromptText, setSystemPromptText] = useState<string>('');

  // Microphone device selection & audio processing settings
  const [audioInputs, setAudioInputs] = useState<AudioInputOption[]>([]);
  const [selectedMicId, setSelectedMicId] = useState<string>(loadSavedMicId);
  const [activeMicLabel, setActiveMicLabel] = useState<string>('');
  const [isRefreshingMics, setIsRefreshingMics] = useState<boolean>(false);
  const [noiseSuppression, setNoiseSuppression] = useState<boolean>(true);
  const [echoCancellation, setEchoCancellation] = useState<boolean>(true);

  // Refs to prevent stale closures inside onaudioprocess & WebSocket callbacks
  const wsRef = useRef<WebSocket | null>(null);
  const inputCtxRef = useRef<AudioContext | null>(null);
  const outputCtxRef = useRef<AudioContext | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const sourceNodeRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const activeAudioSourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());
  const nextStartTimeRef = useRef<number>(0);
  const isMutedRef = useRef<boolean>(false);
  const sessionReadyRef = useRef<boolean>(false);
  const lastLevelUpdateRef = useRef<number>(0);
  const transcriptEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    isMutedRef.current = isMuted;
  }, [isMuted]);

  useEffect(() => {
    try {
      localStorage.setItem(MIC_STORAGE_KEY, selectedMicId);
    } catch {
      // Ignore storage errors
    }
  }, [selectedMicId]);

  useEffect(() => {
    transcriptEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [transcripts, isTextLoading]);

  const enumerateMicrophones = useCallback(async (requestPermissionIfNeeded = false) => {
    if (!navigator.mediaDevices?.enumerateDevices) return;
    setIsRefreshingMics(true);
    try {
      let devices = await navigator.mediaDevices.enumerateDevices();
      let mics = devices.filter((d) => d.kind === 'audioinput');
      const hasLabels = mics.some((m) => m.label.trim().length > 0);

      if (requestPermissionIfNeeded && !hasLabels && navigator.mediaDevices.getUserMedia) {
        const probeStream = await navigator.mediaDevices.getUserMedia({ audio: true });
        for (const track of probeStream.getTracks()) {
          track.stop();
        }
        devices = await navigator.mediaDevices.enumerateDevices();
        mics = devices.filter((d) => d.kind === 'audioinput');
      }

      const mapped: AudioInputOption[] = mics.map((device, index) => ({
        deviceId: device.deviceId,
        label: device.label.trim() || `Microphone ${index + 1}`,
      }));

      setAudioInputs(mapped);

      setSelectedMicId((prev) => {
        if (prev === 'default') return 'default';
        const stillExists = mapped.some((m) => m.deviceId === prev);
        return stillExists ? prev : 'default';
      });
    } catch (err) {
      if (requestPermissionIfNeeded) {
        const msg =
          err instanceof Error
            ? err.message
            : 'Microphone permission was denied. Allow microphone access in your browser.';
        setErrorMessage(msg);
      }
    } finally {
      setIsRefreshingMics(false);
    }
  }, []);

  // Enumerate microphones whenever panel opens and listen for hot-plug changes
  useEffect(() => {
    if (!isOpen) return;
    void enumerateMicrophones(false);

    const mediaDevices = navigator.mediaDevices;
    if (!mediaDevices?.addEventListener) return;

    const handleDeviceChange = () => {
      void enumerateMicrophones(false);
    };
    mediaDevices.addEventListener('devicechange', handleDeviceChange);
    return () => {
      mediaDevices.removeEventListener('devicechange', handleDeviceChange);
    };
  }, [isOpen, enumerateMicrophones]);

  // Helper to acquire a microphone MediaStream using selected deviceId & DSP settings
  const acquireMicStream = useCallback(
    async (
      deviceId: string,
      useNoiseSuppression: boolean,
      useEchoCancellation: boolean
    ): Promise<MediaStream> => {
      if (!navigator.mediaDevices?.getUserMedia) {
        throw new Error('Microphone access is not supported in this browser.');
      }

      const baseConstraints: MediaTrackConstraints = {
        channelCount: 1,
        echoCancellation: useEchoCancellation,
        noiseSuppression: useNoiseSuppression,
        autoGainControl: true,
      };

      if (deviceId && deviceId !== 'default') {
        try {
          return await navigator.mediaDevices.getUserMedia({
            audio: {
              ...baseConstraints,
              deviceId: { exact: deviceId },
            },
          });
        } catch {
          // Fallback to ideal constraint if the exact device ID was unplugged
          return await navigator.mediaDevices.getUserMedia({
            audio: {
              ...baseConstraints,
              deviceId: { ideal: deviceId },
            },
          });
        }
      }

      return await navigator.mediaDevices.getUserMedia({ audio: baseConstraints });
    },
    []
  );

  // Hot-swap microphone device or audio processing mid-call without dropping the live Gemini session
  const hotSwapActiveMicrophone = useCallback(
    async (
      nextDeviceId: string,
      nextNoiseSuppression: boolean,
      nextEchoCancellation: boolean
    ) => {
      const inputCtx = inputCtxRef.current;
      const processor = processorRef.current;
      if (!inputCtx || !processor || connectionState !== 'live') return;

      try {
        setErrorMessage(null);
        const newStream = await acquireMicStream(
          nextDeviceId,
          nextNoiseSuppression,
          nextEchoCancellation
        );

        const prevSource = sourceNodeRef.current;
        const prevStream = mediaStreamRef.current;

        const nextSource = inputCtx.createMediaStreamSource(newStream);
        nextSource.connect(processor);

        if (prevSource) {
          try {
            prevSource.disconnect();
          } catch {
            // Ignore disconnect error
          }
        }
        if (prevStream) {
          for (const track of prevStream.getTracks()) {
            track.stop();
          }
        }

        sourceNodeRef.current = nextSource;
        mediaStreamRef.current = newStream;

        const trackLabel = newStream.getAudioTracks()[0]?.label || 'Default Microphone';
        setActiveMicLabel(trackLabel);
        void enumerateMicrophones(false);
        onToast(`Active microphone: ${trackLabel}`);
      } catch (err) {
        const msg =
          err instanceof Error ? err.message : 'Unable to switch microphone during active call.';
        setErrorMessage(msg);
      }
    },
    [acquireMicStream, connectionState, enumerateMicrophones, onToast]
  );

  const handleMicSelectionChange = (nextId: string) => {
    setSelectedMicId(nextId);
    if (connectionState === 'live') {
      void hotSwapActiveMicrophone(nextId, noiseSuppression, echoCancellation);
    }
  };

  const handleToggleNoiseSuppression = () => {
    const next = !noiseSuppression;
    setNoiseSuppression(next);
    if (connectionState === 'live') {
      void hotSwapActiveMicrophone(selectedMicId, next, echoCancellation);
    }
  };

  const handleToggleEchoCancellation = () => {
    const next = !echoCancellation;
    setEchoCancellation(next);
    if (connectionState === 'live') {
      void hotSwapActiveMicrophone(selectedMicId, noiseSuppression, next);
    }
  };

  // Fetch active mentor system prompt whenever drawer is toggled open or role changes
  useEffect(() => {
    if (!showSystemPrompt) return;
    let cancelled = false;
    fetch(`/api/mentor/prompt?role=${encodeURIComponent(roleMode)}`)
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error('Failed to load prompt'))))
      .then((data: { systemPrompt?: string }) => {
        if (!cancelled && data.systemPrompt) {
          setSystemPromptText(data.systemPrompt);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setSystemPromptText('Unable to load active system prompt from server.');
        }
      });
    return () => {
      cancelled = true;
    };
  }, [showSystemPrompt, roleMode]);

  // Forward live workspace context or role switches mid-voice-session without reconnecting
  useEffect(() => {
    if (
      connectionState === 'live' &&
      sessionReadyRef.current &&
      wsRef.current &&
      wsRef.current.readyState === WebSocket.OPEN
    ) {
      wsRef.current.send(
        JSON.stringify({
          type: 'context',
          roleMode,
          contextSummary,
        })
      );
    }
  }, [contextSummary, roleMode, connectionState]);

  const stopQueuedOutputAudio = useCallback(() => {
    for (const src of activeAudioSourcesRef.current) {
      try {
        src.stop();
        src.disconnect();
      } catch {
        // Already stopped
      }
    }
    activeAudioSourcesRef.current.clear();
    if (outputCtxRef.current) {
      nextStartTimeRef.current = outputCtxRef.current.currentTime;
    } else {
      nextStartTimeRef.current = 0;
    }
    setIsModelSpeaking(false);
  }, []);

  const cleanupSession = useCallback(
    (nextState: ConnectionState = 'idle') => {
      sessionReadyRef.current = false;
      stopQueuedOutputAudio();

      if (processorRef.current) {
        processorRef.current.onaudioprocess = null;
        try {
          processorRef.current.disconnect();
        } catch {
          // Ignore disconnect errors
        }
        processorRef.current = null;
      }

      if (sourceNodeRef.current) {
        try {
          sourceNodeRef.current.disconnect();
        } catch {
          // Ignore disconnect errors
        }
        sourceNodeRef.current = null;
      }

      if (mediaStreamRef.current) {
        for (const track of mediaStreamRef.current.getTracks()) {
          track.stop();
        }
        mediaStreamRef.current = null;
      }

      if (inputCtxRef.current) {
        void inputCtxRef.current.close().catch(() => undefined);
        inputCtxRef.current = null;
      }

      if (outputCtxRef.current) {
        void outputCtxRef.current.close().catch(() => undefined);
        outputCtxRef.current = null;
      }

      if (wsRef.current) {
        const socket = wsRef.current;
        wsRef.current = null;
        if (socket.readyState === WebSocket.OPEN) {
          try {
            socket.send(JSON.stringify({ type: 'stop' }));
          } catch {
            // Ignore send error on shutdown
          }
        }
        if (
          socket.readyState === WebSocket.OPEN ||
          socket.readyState === WebSocket.CONNECTING
        ) {
          socket.close();
        }
      }

      setMicLevel(0);
      setActiveMicLabel('');
      setIsModelSpeaking(false);
      setConnectionState(nextState);
    },
    [stopQueuedOutputAudio]
  );

  // Clean up microphone & WebSocket on unmount
  useEffect(() => {
    return () => {
      cleanupSession('idle');
    };
  }, [cleanupSession]);

  const appendTranscriptDelta = useCallback((speaker: 'user' | 'ai', deltaText: string) => {
    if (!deltaText) return;
    setTranscripts((prev) => {
      const last = prev[prev.length - 1];
      if (last && last.speaker === speaker) {
        const updated = [...prev];
        updated[updated.length - 1] = {
          ...last,
          text: `${last.text}${deltaText}`,
        };
        return updated;
      }
      return [
        ...prev,
        {
          id: `${speaker}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          speaker,
          text: deltaText.trimStart(),
          timestamp: nowClock(),
        },
      ];
    });
  }, []);

  const scheduleOutputAudioChunk = useCallback((base64Pcm: string) => {
    const outCtx = outputCtxRef.current;
    if (!outCtx) return;

    if (outCtx.state === 'suspended') {
      void outCtx.resume();
    }

    const floatSamples = pcm16Base64ToFloat32(base64Pcm);
    if (floatSamples.length === 0) return;

    const audioBuffer = outCtx.createBuffer(1, floatSamples.length, 24000);
    audioBuffer.copyToChannel(floatSamples, 0);

    const source = outCtx.createBufferSource();
    source.buffer = audioBuffer;
    source.connect(outCtx.destination);

    const startTime = Math.max(outCtx.currentTime, nextStartTimeRef.current);
    source.start(startTime);
    nextStartTimeRef.current = startTime + audioBuffer.duration;

    activeAudioSourcesRef.current.add(source);
    setIsModelSpeaking(true);

    source.onended = () => {
      activeAudioSourcesRef.current.delete(source);
      if (activeAudioSourcesRef.current.size === 0) {
        setIsModelSpeaking(false);
      }
    };
  }, []);

  const startVoiceSession = async () => {
    if (connectionState === 'connecting' || connectionState === 'live') return;

    setErrorMessage(null);
    setConnectionState('connecting');

    try {
      const stream = await acquireMicStream(selectedMicId, noiseSuppression, echoCancellation);
      mediaStreamRef.current = stream;

      const activeTrack = stream.getAudioTracks()[0];
      const detectedLabel = activeTrack?.label || 'System Default Microphone';
      setActiveMicLabel(detectedLabel);

      // Re-enumerate now that mic permission is granted so hardware labels populate
      void enumerateMicrophones(false);

      const inputCtx = new AudioContext({ sampleRate: 16000 });
      const outputCtx = new AudioContext({ sampleRate: 24000 });
      if (inputCtx.state === 'suspended') await inputCtx.resume();
      if (outputCtx.state === 'suspended') await outputCtx.resume();

      inputCtxRef.current = inputCtx;
      outputCtxRef.current = outputCtx;
      nextStartTimeRef.current = outputCtx.currentTime;

      const recentTranscript = transcripts
        .slice(-6)
        .map((t) => `${t.speaker === 'user' ? 'User' : 'Mentor'}: ${t.text}`)
        .join('\n');

      const wsProtocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const ws = new WebSocket(`${wsProtocol}//${window.location.host}/api/live-voice`);
      wsRef.current = ws;

      ws.onopen = () => {
        ws.send(
          JSON.stringify({
            type: 'start',
            voiceName: selectedVoice,
            roleMode,
            contextSummary,
            recentTranscript,
          })
        );
      };

      ws.onmessage = (event) => {
        let msg: {
          type?: string;
          data?: string;
          text?: string;
          message?: string;
          reason?: string;
        };
        try {
          msg = JSON.parse(event.data as string);
        } catch {
          return;
        }

        if (msg.type === 'ready') {
          sessionReadyRef.current = true;
          setConnectionState('live');
          onToast(`Voice Mentor live (${detectedLabel})`);

          const source = inputCtx.createMediaStreamSource(stream);
          const processor = inputCtx.createScriptProcessor(4096, 1, 1);
          sourceNodeRef.current = source;
          processorRef.current = processor;

          const silentGain = inputCtx.createGain();
          silentGain.gain.value = 0;

          processor.onaudioprocess = (audioEvent) => {
            if (!sessionReadyRef.current || isMutedRef.current) {
              setMicLevel(0);
              return;
            }
            const socket = wsRef.current;
            if (!socket || socket.readyState !== WebSocket.OPEN) return;

            const rawChannel = audioEvent.inputBuffer.getChannelData(0);
            const now = performance.now();
            if (now - lastLevelUpdateRef.current > 65) {
              lastLevelUpdateRef.current = now;
              setMicLevel(computeRmsLevel(rawChannel));
            }

            const downsampled = downsampleFloat32To16k(rawChannel, inputCtx.sampleRate);
            const base64Pcm = float32ToPcm16Base64(downsampled);
            socket.send(JSON.stringify({ type: 'audio', data: base64Pcm }));
          };

          source.connect(processor);
          processor.connect(silentGain);
          silentGain.connect(inputCtx.destination);
          return;
        }

        if (msg.type === 'audio' && msg.data) {
          scheduleOutputAudioChunk(msg.data);
          return;
        }

        if (msg.type === 'interrupted') {
          stopQueuedOutputAudio();
          return;
        }

        if (msg.type === 'inputTranscript' && msg.text) {
          appendTranscriptDelta('user', msg.text);
          return;
        }

        if (msg.type === 'outputTranscript' && msg.text) {
          appendTranscriptDelta('ai', msg.text);
          return;
        }

        if (msg.type === 'error') {
          const errText = msg.message || 'Voice session error.';
          setErrorMessage(errText);
          cleanupSession('error');
          return;
        }

        if (msg.type === 'closed') {
          if (msg.reason && msg.reason !== 'Voice session ended.') {
            setErrorMessage(msg.reason);
          }
          cleanupSession('idle');
        }
      };

      ws.onerror = () => {
        setErrorMessage('Could not connect to the voice WebSocket endpoint.');
        cleanupSession('error');
      };

      ws.onclose = () => {
        if (wsRef.current === ws) {
          cleanupSession('idle');
        }
      };
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Unable to access microphone or start voice session.';
      setErrorMessage(msg);
      cleanupSession('error');
    }
  };

  // Works BOTH in standalone Text Mode (/api/mentor/chat) AND live inside an active Voice Call!
  const handleSendText = async (textToSend: string) => {
    const clean = textToSend.trim();
    if (!clean || isTextLoading) return;

    setErrorMessage(null);
    const priorHistory = transcripts.map((t) => ({ speaker: t.speaker, text: t.text }));

    setTranscripts((prev) => [
      ...prev,
      {
        id: `user-${Date.now()}`,
        speaker: 'user',
        text: clean,
        timestamp: nowClock(),
      },
    ]);
    setTextInput('');

    if (
      connectionState === 'live' &&
      wsRef.current &&
      wsRef.current.readyState === WebSocket.OPEN
    ) {
      wsRef.current.send(JSON.stringify({ type: 'text', text: clean }));
      return;
    }

    setIsTextLoading(true);
    try {
      const response = await fetch('/api/mentor/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: clean,
          history: priorHistory,
          roleMode,
          contextSummary,
        }),
      });
      const data = (await response.json()) as { reply?: string; error?: string };
      if (!response.ok || !data.reply) {
        throw new Error(data.error || 'Mentor request failed.');
      }

      setTranscripts((prev) => [
        ...prev,
        {
          id: `ai-${Date.now()}`,
          speaker: 'ai',
          text: data.reply as string,
          timestamp: nowClock(),
        },
      ]);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to reach AI Security Mentor.';
      setErrorMessage(msg);
    } finally {
      setIsTextLoading(false);
    }
  };

  const handleFormSubmit = (e: FormEvent) => {
    e.preventDefault();
    void handleSendText(textInput);
  };

  if (!isOpen) return null;

  const isLive = connectionState === 'live';
  const isConnecting = connectionState === 'connecting';

  return (
    <aside
      aria-label="Freond AI Security Voice Mentor"
      className="fixed bottom-4 right-4 z-50 w-[calc(100vw-2rem)] sm:w-[450px] max-h-[88vh] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl shadow-2xl flex flex-col overflow-hidden"
    >
      {/* Header */}
      <div className="px-4 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3 bg-slate-50 dark:bg-slate-900/90">
        <div className="min-w-0">
          <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-50 truncate">
            Agentic AI Security Mentor
          </h2>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
            {isLive
              ? isModelSpeaking
                ? `Voice Live (${selectedVoice}) · Interrupt anytime`
                : isMuted
                  ? 'Voice Live · Microphone muted'
                  : `Listening (${selectedVoice}) · Speak naturally`
              : isConnecting
                ? 'Connecting microphone & live voice...'
                : 'Text & real-time voice coaching · Freond'}
          </p>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => setShowSystemPrompt((prev) => !prev)}
            title="Inspect Mentor System-Prompt"
            className={`inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium rounded-md transition-colors cursor-pointer ${
              showSystemPrompt
                ? 'bg-blue-600 text-white'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-800'
            }`}
          >
            <FileCode2 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Prompt</span>
          </button>

          {transcripts.length > 0 && (
            <button
              type="button"
              onClick={() => {
                setTranscripts([]);
                onToast('Cleared Mentor conversation');
              }}
              aria-label="Clear conversation"
              className="p-1.5 text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 rounded-lg cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              if (isLive || isConnecting) {
                cleanupSession('idle');
              }
              onClose();
            }}
            aria-label="Close AI Security Mentor"
            className="p-1.5 text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 rounded-lg cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Collapsible System-Prompt Verification Viewer */}
      {showSystemPrompt && (
        <div className="p-3.5 border-b border-slate-200 dark:border-slate-800 bg-slate-950 text-slate-200 max-h-40 overflow-y-auto telemetry-scroll space-y-1.5">
          <p className="text-[11px] font-mono font-semibold text-blue-400">
            Active System-Prompt ({ROLE_OPTIONS.find((r) => r.id === roleMode)?.label})
          </p>
          <pre className="text-[11px] font-mono whitespace-pre-wrap leading-relaxed text-slate-300">
            {systemPromptText || 'Loading active system prompt...'}
          </pre>
        </div>
      )}

      {/* Role Switch, Microphone Settings & Voice Controls */}
      <div className="p-3.5 border-b border-slate-200 dark:border-slate-800 space-y-3">
        {errorMessage && (
          <div className="p-3 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800/80 flex items-start gap-2 text-xs text-red-800 dark:text-red-300">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{errorMessage}</span>
          </div>
        )}

        {/* Role Selector */}
        <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
          {ROLE_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setRoleMode(opt.id)}
              className={`py-1.5 px-2 text-[11px] font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap truncate ${
                roleMode === opt.id
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-50 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        {/* Microphone Selector & Audio Input Settings */}
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2 text-[11px]">
            <label
              htmlFor="mic-device-select"
              className="font-medium text-slate-600 dark:text-slate-300"
            >
              Microphone Input
            </label>
            <span className="font-mono text-[10px] text-slate-500 dark:text-slate-400 truncate max-w-[220px]">
              {activeMicLabel
                ? `Connected: ${activeMicLabel}`
                : audioInputs.length > 0
                  ? `${audioInputs.length} device(s) detected`
                  : 'System default'}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <select
              id="mic-device-select"
              value={selectedMicId}
              disabled={isConnecting}
              onChange={(e) => handleMicSelectionChange(e.target.value)}
              className="flex-1 min-w-0 px-2.5 py-1.5 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 rounded-lg cursor-pointer truncate"
            >
              <option value="default">System Default Microphone</option>
              {audioInputs
                .filter((d) => d.deviceId !== 'default')
                .map((device) => (
                  <option key={device.deviceId} value={device.deviceId}>
                    {device.label}
                  </option>
                ))}
            </select>

            <button
              type="button"
              disabled={isRefreshingMics || isConnecting}
              onClick={() => void enumerateMicrophones(true)}
              title="Detect & refresh available microphones"
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 disabled:opacity-50 border border-slate-200 dark:border-slate-700 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${isRefreshingMics ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              <span>Detect</span>
            </button>
          </div>

          {/* Audio Input Processing Toggles */}
          <div className="flex flex-wrap items-center gap-4 text-[11px] text-slate-600 dark:text-slate-400">
            <label className="inline-flex items-center gap-1.5 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={noiseSuppression}
                onChange={handleToggleNoiseSuppression}
                className="rounded border-slate-300 dark:border-slate-600 text-blue-600 focus:ring-blue-600 cursor-pointer"
              />
              <span>Noise suppression</span>
            </label>
            <label className="inline-flex items-center gap-1.5 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={echoCancellation}
                onChange={handleToggleEchoCancellation}
                className="rounded border-slate-300 dark:border-slate-600 text-blue-600 focus:ring-blue-600 cursor-pointer"
              />
              <span>Echo cancellation</span>
            </label>
          </div>
        </div>

        {/* Voice Selection & Call Controls */}
        <div className="flex items-center gap-2 pt-1">
          {!isLive ? (
            <>
              <label htmlFor="voice-preset-select" className="sr-only">
                Select AI voice
              </label>
              <select
                id="voice-preset-select"
                value={selectedVoice}
                disabled={isConnecting}
                onChange={(e) => setSelectedVoice(e.target.value)}
                className="w-32 px-2.5 py-2 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 rounded-lg cursor-pointer"
              >
                {VOICE_OPTIONS.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    Voice: {opt.label}
                  </option>
                ))}
              </select>

              <button
                type="button"
                disabled={isConnecting}
                onClick={startVoiceSession}
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-55 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
              >
                <Phone className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{isConnecting ? 'Connecting...' : 'Start Voice Mode'}</span>
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => setIsMuted((prev) => !prev)}
                className={`flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border transition-colors cursor-pointer whitespace-nowrap ${
                  isMuted
                    ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-300 dark:border-amber-700 text-amber-800 dark:text-amber-300'
                    : 'bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 hover:bg-slate-200 dark:hover:bg-slate-700'
                }`}
              >
                {isMuted ? (
                  <>
                    <MicOff className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Unmute Mic</span>
                  </>
                ) : (
                  <>
                    <Mic className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Mute Mic</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => {
                  cleanupSession('idle');
                  onToast('Voice session ended cleanly');
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-red-600 hover:bg-red-700 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <PhoneOff className="w-3.5 h-3.5" aria-hidden="true" />
                <span>End Call</span>
              </button>
            </>
          )}
        </div>

        {/* Live Microphone Input & Output Audio Meter */}
        {isLive && (
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[11px] font-mono text-slate-500 dark:text-slate-400">
              <span className="truncate max-w-[230px]">
                {isMuted ? 'Mic Muted' : activeMicLabel || 'Mic Input Level'}
              </span>
              <span className="inline-flex items-center gap-1 shrink-0">
                {isModelSpeaking ? (
                  <>
                    <Volume2 className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" aria-hidden="true" />
                    <span className="text-blue-600 dark:text-blue-400 font-semibold">Mentor Speaking</span>
                  </>
                ) : (
                  <span>Listening</span>
                )}
              </span>
            </div>
            <div className="w-full h-1.5 bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden">
              <div
                className="h-full bg-blue-600 transition-[width] duration-75"
                style={{ width: `${Math.round(micLevel * 100)}%` }}
              />
            </div>
          </div>
        )}
      </div>

      {/* Live Conversation Transcript Feed (Text + Voice Unified) */}
      <div className="flex-1 min-h-[180px] max-h-[280px] overflow-y-auto p-4 space-y-3 bg-slate-950 text-slate-100 telemetry-scroll">
        {transcripts.length === 0 ? (
          <div className="space-y-3">
            <p className="text-xs text-slate-400 leading-relaxed">
              Test the Mentor directly by text below, or pick your microphone and click{' '}
              <span className="text-slate-200 font-semibold">Start Voice Mode</span> for low-latency spoken coaching.
            </p>
            <div className="space-y-1.5">
              {STARTER_PROMPTS.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  disabled={isTextLoading}
                  onClick={() => void handleSendText(prompt)}
                  className="w-full text-left px-3 py-2 text-xs text-slate-200 bg-slate-900 hover:bg-slate-800 disabled:opacity-50 border border-slate-800 rounded-lg transition-colors cursor-pointer"
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>
        ) : (
          transcripts.map((entry) => (
            <div key={entry.id} className="space-y-1">
              <div className="flex items-center justify-between text-[10px] font-mono text-slate-500">
                <span
                  className={
                    entry.speaker === 'ai'
                      ? 'text-blue-400 font-semibold'
                      : 'text-emerald-400 font-semibold'
                  }
                >
                  {entry.speaker === 'ai' ? 'AI SECURITY MENTOR' : 'YOU'}
                </span>
                <span>{entry.timestamp}</span>
              </div>
              <p className="text-xs text-slate-200 leading-relaxed whitespace-pre-wrap">
                {entry.text}
              </p>
            </div>
          ))
        )}

        {isTextLoading && (
          <div className="text-xs font-mono text-slate-400">
            Mentor is preparing a response...
          </div>
        )}
        <div ref={transcriptEndRef} />
      </div>

      {/* Always-Active Text Input (Works Standalone OR Mid-Voice-Call) */}
      <form
        onSubmit={handleFormSubmit}
        className="p-3 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-center gap-2"
      >
        <input
          type="text"
          value={textInput}
          disabled={isTextLoading}
          onChange={(e) => setTextInput(e.target.value)}
          placeholder={
            isLive
              ? 'Speak or type a message mid-call...'
              : 'Ask your AI Security Mentor by text...'
          }
          aria-label="Message AI Security Mentor"
          className="flex-1 min-w-0 px-3 py-2 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 rounded-lg disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-blue-600"
        />
        <button
          type="submit"
          disabled={isTextLoading || !textInput.trim()}
          aria-label="Send message"
          className="p-2 text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-45 disabled:cursor-not-allowed rounded-lg transition-colors cursor-pointer shrink-0"
        >
          <Send className="w-3.5 h-3.5" aria-hidden="true" />
        </button>
      </form>
    </aside>
  );
}
