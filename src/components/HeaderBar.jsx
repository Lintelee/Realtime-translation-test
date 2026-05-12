import React from "react";

const LANGUAGES = [
  "Chinese",
  "English",
  "French",
  "German",
  "Hindi",
  "Indonesian",
  "Italian",
  "Japanese",
  "Korean",
];

function formatTimer(ms) {
  if (ms == null) return null;
  const totalDeciseconds = Math.floor(ms / 100);
  const minutes = Math.floor(totalDeciseconds / 600);
  const seconds = Math.floor((totalDeciseconds % 600) / 10);
  const decis = totalDeciseconds % 10;
  return `${minutes}:${String(seconds).padStart(2, "0")}.${decis}`;
}

export default function HeaderBar({
  status,
  micState,
  elapsedMs,
  apiKey,
  onApiKeyChange,
  language,
  onLanguageChange,
  connected,
  connecting,
  onConnect,
  onDisconnect,
}) {
  const timer = formatTimer(elapsedMs);
  const speechLine = connected
    ? timer
      ? timer
      : "Awaiting speech"
    : "Awaiting speech";

  return (
    <header className="border-b border-ink-200 bg-white">
      <div className="mx-auto flex max-w-7xl flex-col gap-4 px-6 py-5 lg:flex-row lg:items-start lg:justify-between">
        <div className="flex flex-col">
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-semibold tracking-tight text-ink-900">
              Realtime Translation
            </h1>
            <svg
              className="h-4 w-4 text-ink-400"
              viewBox="0 0 20 20"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M11 4h5v5" />
              <path d="M16 4 9 11" />
              <path d="M14 12v3a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h3" />
            </svg>
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-ink-500">
            <span>
              Status: <span className="text-ink-700">{status}</span>
            </span>
            <span>
              Mic: <span className="text-ink-700">{micState}</span>
            </span>
            <span className="font-mono text-ink-700">{speechLine}</span>
          </div>
        </div>

        <div className="flex flex-wrap items-end gap-3">
          <div className="flex flex-col">
            <label
              htmlFor="api-key"
              className="text-[11px] font-medium uppercase tracking-wide text-ink-500"
            >
              OpenAI API key
            </label>
            <input
              id="api-key"
              type="password"
              autoComplete="off"
              spellCheck={false}
              value={apiKey}
              disabled={connected || connecting}
              onChange={(e) => onApiKeyChange(e.target.value)}
              placeholder="sk-..."
              className="mt-1 w-72 rounded-md border border-ink-200 bg-white px-3 py-2 text-sm text-ink-900 placeholder:text-ink-400 focus:border-ink-700 focus:outline-none disabled:bg-ink-50 disabled:text-ink-400"
            />
          </div>

          <div className="flex flex-col">
            <label
              htmlFor="language"
              className="text-[11px] font-medium uppercase tracking-wide text-ink-500"
            >
              Output language
            </label>
            <select
              id="language"
              value={language}
              onChange={(e) => onLanguageChange(e.target.value)}
              className="mt-1 w-44 rounded-md border border-ink-200 bg-white px-3 py-2 text-sm text-ink-900 focus:border-ink-700 focus:outline-none"
            >
              {LANGUAGES.map((lang) => (
                <option key={lang} value={lang}>
                  {lang}
                </option>
              ))}
            </select>
          </div>

          {connected ? (
            <button
              type="button"
              onClick={onDisconnect}
              className="inline-flex h-[38px] items-center gap-2 self-end rounded-md border border-ink-200 bg-white px-4 text-sm font-medium text-ink-900 transition hover:bg-ink-50"
            >
              Disconnect
            </button>
          ) : (
            <button
              type="button"
              disabled={connecting || !apiKey}
              onClick={onConnect}
              className="inline-flex h-[38px] items-center gap-2 self-end rounded-md bg-ink-900 px-4 text-sm font-medium text-white transition hover:bg-black disabled:cursor-not-allowed disabled:opacity-50"
            >
              {connecting ? "Connecting…" : "Connect"}
              {!connecting && (
                <svg
                  className="h-4 w-4"
                  viewBox="0 0 20 20"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M4 10h11" />
                  <path d="M11 6l4 4-4 4" />
                </svg>
              )}
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
