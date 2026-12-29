"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { processAudio } from "@/actions/processAudio";
import { analyzeSpeech, type SpeechAnalysis } from "@/lib/analysis";
import { randomTopic, type Topic } from "@/lib/topics";

interface Session {
  id: string;
  date: string;
  topic: string;
  durationSeconds: number;
  score: number;
  wordsPerMinute: number;
  fillerCount: number;
  transcript: string;
}

const HISTORY_KEY = "ai-speaking-coach:sessions";
const DURATIONS = [30, 60, 120];

function formatTime(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
}

// Session history lives in localStorage; useSyncExternalStore reads it
// without hydration mismatches and re-renders when we write a new session.
let historyCache: { raw: string | null; sessions: Session[] } = { raw: null, sessions: [] };
const historyListeners = new Set<() => void>();

function readHistory(): Session[] {
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(HISTORY_KEY);
  } catch {
    raw = null;
  }
  if (raw !== historyCache.raw) {
    let sessions: Session[] = [];
    try {
      sessions = raw ? (JSON.parse(raw) as Session[]) : [];
    } catch {
      sessions = [];
    }
    historyCache = { raw, sessions };
  }
  return historyCache.sessions;
}

function writeHistory(sessions: Session[]) {
  try {
    if (sessions.length) localStorage.setItem(HISTORY_KEY, JSON.stringify(sessions));
    else localStorage.removeItem(HISTORY_KEY);
  } catch {
    // Storage blocked/full: keep the in-memory copy below.
  }
  historyCache = { raw: sessions.length ? JSON.stringify(sessions) : null, sessions };
  historyListeners.forEach((listener) => listener());
}

function subscribeHistory(listener: () => void) {
  historyListeners.add(listener);
  return () => {
    historyListeners.delete(listener);
  };
}

const EMPTY_HISTORY: Session[] = [];

function pickMimeType(): string | undefined {
  const candidates = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg"];
  return candidates.find((type) => MediaRecorder.isTypeSupported(type));
}

export default function AudioRecorder() {
  const [topic, setTopic] = useState<Topic>(() => randomTopic());
  const [selectedDuration, setSelectedDuration] = useState(60);
  const [timeLeft, setTimeLeft] = useState(60);
  const [isRecording, setIsRecording] = useState(false);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [recordedSeconds, setRecordedSeconds] = useState(0);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [transcript, setTranscript] = useState<string | null>(null);
  const [analysis, setAnalysis] = useState<SpeechAnalysis | null>(null);
  const [error, setError] = useState<string | null>(null);
  const history = useSyncExternalStore(subscribeHistory, readHistory, () => EMPTY_HISTORY);

  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const blobRef = useRef<Blob | null>(null);
  const startedAtRef = useRef(0);
  const audioUrlRef = useRef<string | null>(null);

  useEffect(() => {
    return () => {
      if (audioUrlRef.current) URL.revokeObjectURL(audioUrlRef.current);
      recorderRef.current?.stream.getTracks().forEach((track) => track.stop());
    };
  }, []);

  const stopRecording = useCallback(() => {
    if (recorderRef.current?.state === "recording") recorderRef.current.stop();
  }, []);

  useEffect(() => {
    if (!isRecording) return;
    const interval = setInterval(() => {
      const elapsed = Math.floor((Date.now() - startedAtRef.current) / 1000);
      const remaining = Math.max(selectedDuration - elapsed, 0);
      setTimeLeft(remaining);
      if (remaining === 0) stopRecording();
    }, 250);
    return () => clearInterval(interval);
  }, [isRecording, selectedDuration, stopRecording]);

  const startRecording = async () => {
    setError(null);
    setTranscript(null);
    setAnalysis(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mimeType = pickMimeType();
      const recorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);
      recorderRef.current = recorder;
      chunksRef.current = [];

      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) chunksRef.current.push(event.data);
      };
      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: recorder.mimeType || "audio/webm" });
        blobRef.current = blob;
        if (audioUrlRef.current) URL.revokeObjectURL(audioUrlRef.current);
        const url = URL.createObjectURL(blob);
        audioUrlRef.current = url;
        setAudioUrl(url);
        setRecordedSeconds(Math.max(1, Math.round((Date.now() - startedAtRef.current) / 1000)));
        setIsRecording(false);
        stream.getTracks().forEach((track) => track.stop());
      };

      if (audioUrlRef.current) URL.revokeObjectURL(audioUrlRef.current);
      audioUrlRef.current = null;
      setAudioUrl(null);
      blobRef.current = null;
      setTimeLeft(selectedDuration);
      startedAtRef.current = Date.now();
      recorder.start();
      setIsRecording(true);
    } catch {
      setError("Microphone access was blocked. Allow mic permission in your browser, then try again.");
    }
  };

  const handleAnalyze = async () => {
    if (!blobRef.current) return;
    setIsAnalyzing(true);
    setError(null);
    setTranscript(null);
    setAnalysis(null);
    try {
      const formData = new FormData();
      formData.append("audio", blobRef.current);
      const result = await processAudio(formData);
      if (result.error || !result.transcript) {
        setError(result.error ?? "Transcription failed. Please try again.");
        return;
      }
      const resultAnalysis = analyzeSpeech(result.transcript, recordedSeconds);
      setTranscript(result.transcript);
      setAnalysis(resultAnalysis);

      const session: Session = {
        id: crypto.randomUUID(),
        date: new Date().toISOString(),
        topic: topic.prompt,
        durationSeconds: recordedSeconds,
        score: resultAnalysis.score,
        wordsPerMinute: resultAnalysis.wordsPerMinute,
        fillerCount: resultAnalysis.fillerCount,
        transcript: result.transcript,
      };
      writeHistory([session, ...readHistory()].slice(0, 20));
    } catch {
      setError("Couldn't reach the server. Check your connection and try again.");
    } finally {
      setIsAnalyzing(false);
    }
  };

  const clearHistory = () => writeHistory([]);

  const bestScore = history.length ? Math.max(...history.map((s) => s.score)) : null;
  const avgScore = history.length
    ? Math.round(history.reduce((sum, s) => sum + s.score, 0) / history.length)
    : null;

  return (
    <div className="mx-auto w-full max-w-3xl">
      <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xl shadow-slate-200/60 sm:p-10 dark:border-slate-800 dark:bg-slate-900 dark:shadow-none">
        {/* Topic */}
        <div className="flex items-start justify-between gap-4">
          <div>
            <span className="inline-block rounded-full bg-indigo-100 px-3 py-1 text-xs font-semibold tracking-wide text-indigo-700 uppercase dark:bg-indigo-950 dark:text-indigo-300">
              {topic.category}
            </span>
            <p className="mt-3 text-xl leading-snug font-semibold text-slate-900 sm:text-2xl dark:text-white">
              {topic.prompt}
            </p>
          </div>
          <button
            onClick={() => setTopic((prev) => randomTopic(prev.prompt))}
            disabled={isRecording}
            className="shrink-0 rounded-full border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-40 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            ↻ New topic
          </button>
        </div>

        {/* Duration picker */}
        <div className="mt-8 flex flex-wrap items-center gap-2">
          <span className="text-sm font-medium text-slate-500 dark:text-slate-400">Time limit</span>
          {DURATIONS.map((duration) => (
            <button
              key={duration}
              disabled={isRecording}
              onClick={() => {
                setSelectedDuration(duration);
                setTimeLeft(duration);
              }}
              className={`rounded-full px-4 py-1.5 text-sm font-medium transition disabled:opacity-40 ${
                selectedDuration === duration
                  ? "bg-indigo-600 text-white"
                  : "bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              }`}
            >
              {duration < 60 ? `${duration}s` : `${duration / 60} min`}
            </button>
          ))}
        </div>

        {/* Timer */}
        <div
          className={`mt-6 text-center font-mono text-6xl font-bold tracking-wider tabular-nums sm:text-7xl ${
            isRecording ? "text-red-500" : "text-slate-900 dark:text-white"
          }`}
          aria-live="polite"
        >
          {formatTime(timeLeft)}
        </div>
        <div className="mx-auto mt-4 h-2 w-full max-w-md overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
          <div
            className={`h-full rounded-full transition-all duration-300 ${isRecording ? "bg-red-500" : "bg-indigo-500"}`}
            style={{ width: `${(timeLeft / selectedDuration) * 100}%` }}
          />
        </div>

        {/* Record controls */}
        <div className="mt-8 flex justify-center">
          {!isRecording ? (
            <button
              onClick={startRecording}
              className="rounded-full bg-indigo-600 px-8 py-3.5 text-base font-semibold text-white shadow-lg shadow-indigo-600/25 transition hover:bg-indigo-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
            >
              ● Start recording
            </button>
          ) : (
            <button
              onClick={stopRecording}
              className="animate-pulse rounded-full bg-red-500 px-8 py-3.5 text-base font-semibold text-white shadow-lg shadow-red-500/25 transition hover:bg-red-600"
            >
              ■ Stop recording
            </button>
          )}
        </div>

        {error && (
          <div
            role="alert"
            className="mt-6 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm leading-relaxed text-amber-900 dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-200"
          >
            {error}
          </div>
        )}

        {/* Playback + transcribe */}
        {audioUrl && !isRecording && (
          <div className="mt-8 flex flex-col items-center gap-4 border-t border-slate-100 pt-6 dark:border-slate-800">
            <audio src={audioUrl} controls className="w-full max-w-md" />
            <button
              onClick={handleAnalyze}
              disabled={isAnalyzing}
              className="rounded-full bg-emerald-600 px-7 py-3 font-semibold text-white shadow-lg shadow-emerald-600/25 transition hover:bg-emerald-700 disabled:cursor-wait disabled:bg-slate-400 disabled:shadow-none"
            >
              {isAnalyzing ? "Transcribing your speech…" : transcript ? "Transcribe again" : "Get my feedback"}
            </button>
            {isAnalyzing && (
              <div className="w-full max-w-md space-y-2" aria-hidden="true">
                <div className="h-3 animate-pulse rounded bg-slate-200 dark:bg-slate-800" />
                <div className="h-3 w-4/5 animate-pulse rounded bg-slate-200 dark:bg-slate-800" />
                <div className="h-3 w-3/5 animate-pulse rounded bg-slate-200 dark:bg-slate-800" />
              </div>
            )}
          </div>
        )}

        {/* Results */}
        {transcript && analysis && (
          <div className="mt-8 border-t border-slate-100 pt-6 dark:border-slate-800">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {[
                { label: "Score", value: `${analysis.score}/100` },
                { label: "Pace", value: `${analysis.wordsPerMinute} wpm`, sub: analysis.paceLabel },
                { label: "Filler words", value: String(analysis.fillerCount) },
                { label: "Words spoken", value: String(analysis.wordCount) },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="rounded-2xl bg-slate-50 p-4 text-center dark:bg-slate-800/60"
                >
                  <div className="text-2xl font-bold text-slate-900 dark:text-white">{stat.value}</div>
                  <div className="mt-1 text-xs font-medium tracking-wide text-slate-500 uppercase dark:text-slate-400">
                    {stat.label}
                  </div>
                  {stat.sub && <div className="text-xs text-slate-500 dark:text-slate-400">{stat.sub}</div>}
                </div>
              ))}
            </div>

            <h3 className="mt-6 font-semibold text-slate-900 dark:text-white">Coach&apos;s notes</h3>
            <ul className="mt-2 list-disc space-y-1.5 pl-5 text-slate-700 dark:text-slate-300">
              {analysis.tips.map((tip) => (
                <li key={tip}>{tip}</li>
              ))}
            </ul>

            <h3 className="mt-6 font-semibold text-slate-900 dark:text-white">Transcript</h3>
            <p className="mt-2 leading-relaxed text-slate-700 dark:text-slate-300">{transcript}</p>
          </div>
        )}
      </section>

      {/* History */}
      {history.length > 0 && (
        <section className="mt-8 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
              Your sessions
              <span className="ml-3 text-sm font-normal text-slate-500 dark:text-slate-400">
                {history.length} total · avg {avgScore} · best {bestScore}
              </span>
            </h2>
            <button
              onClick={clearHistory}
              className="text-sm font-medium text-slate-500 transition hover:text-red-600 dark:text-slate-400"
            >
              Clear history
            </button>
          </div>
          <ul className="mt-4 divide-y divide-slate-100 dark:divide-slate-800">
            {history.slice(0, 8).map((session) => (
              <li key={session.id} className="flex items-center gap-4 py-3">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-indigo-100 font-bold text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
                  {session.score}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-slate-800 dark:text-slate-100">
                    {session.topic}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {new Date(session.date).toLocaleDateString(undefined, {
                      day: "numeric",
                      month: "short",
                    })}{" "}
                    · {formatTime(session.durationSeconds)} · {session.wordsPerMinute} wpm ·{" "}
                    {session.fillerCount} fillers
                  </p>
                </div>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-xs text-slate-400 dark:text-slate-500">
            History is stored only in this browser — no account needed.
          </p>
        </section>
      )}
    </div>
  );
}
