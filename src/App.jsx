import React, { useCallback, useEffect, useRef, useState } from "react";
import HeaderBar from "./components/HeaderBar";
import Waveform from "./components/Waveform";
import Transcripts from "./components/Transcripts";
import { createRealtimeClient } from "./lib/realtimeClient";

const API_KEY_STORAGE = "realtime-translation:apiKey";
const LANG_STORAGE = "realtime-translation:lang";

function upsertItem(list, id, delta, { done = false } = {}) {
  const idx = list.findIndex((i) => i.id === id);
  if (idx === -1) {
    return [...list, { id, text: delta, partial: !done }];
  }
  const next = list.slice();
  next[idx] = {
    ...next[idx],
    text: done ? delta || next[idx].text : next[idx].text + delta,
    partial: !done,
  };
  return next;
}

export default function App() {
  const [apiKey, setApiKey] = useState(
    () => localStorage.getItem(API_KEY_STORAGE) || ""
  );
  const [language, setLanguage] = useState(
    () => localStorage.getItem(LANG_STORAGE) || "English"
  );
  const [connected, setConnected] = useState(false);
  const [connecting, setConnecting] = useState(false);
  const [sessionId, setSessionId] = useState(null);
  const [analysers, setAnalysers] = useState({ input: null, output: null });
  const [inputItems, setInputItems] = useState([]);
  const [outputItems, setOutputItems] = useState([]);
  const [error, setError] = useState(null);
  const [startedAt, setStartedAt] = useState(null);
  const [elapsedMs, setElapsedMs] = useState(null);
  const [hasStream, setHasStream] = useState(false);

  const clientRef = useRef(null);
  const tickRef = useRef(0);

  useEffect(() => {
    localStorage.setItem(API_KEY_STORAGE, apiKey);
  }, [apiKey]);

  useEffect(() => {
    localStorage.setItem(LANG_STORAGE, language);
    if (clientRef.current && connected) {
      clientRef.current.updateLanguage(language);
    }
  }, [language, connected]);

  useEffect(() => {
    if (!startedAt) return;
    const id = setInterval(() => {
      setElapsedMs(Date.now() - startedAt);
    }, 100);
    tickRef.current = id;
    return () => clearInterval(id);
  }, [startedAt]);

  const handleConnect = useCallback(async () => {
    if (!apiKey) return;
    setError(null);
    setConnecting(true);
    setInputItems([]);
    setOutputItems([]);
    setHasStream(false);

    const client = createRealtimeClient({
      onOpen: () => {
        setConnected(true);
        setConnecting(false);
        setStartedAt(Date.now());
      },
      onSessionId: (id) => setSessionId(id),
      onAnalysers: (a) => setAnalysers(a),
      onInputDelta: (id, delta) => {
        setHasStream(true);
        setInputItems((items) => upsertItem(items, id, delta));
      },
      onInputDone: (id, transcript) => {
        setInputItems((items) =>
          upsertItem(items, id, transcript, { done: true })
        );
      },
      onOutputDelta: (id, delta) => {
        setHasStream(true);
        setOutputItems((items) => upsertItem(items, id, delta));
      },
      onOutputDone: (id, transcript) => {
        setOutputItems((items) =>
          upsertItem(items, id, transcript, { done: true })
        );
      },
      onError: (msg) => setError(msg),
    });

    clientRef.current = client;
    try {
      await client.connect({ apiKey, language });
    } catch (err) {
      setError(err.message || String(err));
      setConnecting(false);
      setConnected(false);
      try {
        client.disconnect();
      } catch {}
      clientRef.current = null;
    }
  }, [apiKey, language]);

  const handleDisconnect = useCallback(() => {
    clientRef.current?.disconnect();
    clientRef.current = null;
    setConnected(false);
    setConnecting(false);
    setSessionId(null);
    setAnalysers({ input: null, output: null });
    setStartedAt(null);
    setElapsedMs(null);
  }, []);

  useEffect(() => {
    return () => {
      clientRef.current?.disconnect();
    };
  }, []);

  const status = connected
    ? "connected"
    : connecting
    ? "connecting"
    : error
    ? "error"
    : "idle";
  const micState = connected ? "streaming" : "inactive";

  return (
    <div className="flex h-full min-h-screen flex-col bg-ink-50">
      <HeaderBar
        status={status}
        micState={micState}
        elapsedMs={connected ? elapsedMs : null}
        apiKey={apiKey}
        onApiKeyChange={setApiKey}
        language={language}
        onLanguageChange={setLanguage}
        connected={connected}
        connecting={connecting}
        onConnect={handleConnect}
        onDisconnect={handleDisconnect}
      />

      {error && (
        <div className="mx-auto w-full max-w-7xl px-6 pt-3">
          <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
            {error}
          </div>
        </div>
      )}

      <Waveform
        analysers={analysers}
        active={connected}
        awaitingStream={!hasStream}
        onReplay={() => {
          /* Replay is not yet wired — the demo focuses on live streaming. */
        }}
        replayDisabled
      />

      <Transcripts
        input={inputItems}
        output={outputItems}
        sessionId={sessionId}
      />
    </div>
  );
}
