import React, { useEffect, useRef } from "react";

function TranscriptColumn({ title, placeholder, items }) {
  const scrollRef = useRef(null);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    el.scrollTop = el.scrollHeight;
  }, [items]);

  const isEmpty = items.length === 0 || items.every((i) => !i.text);

  return (
    <div className="flex min-h-0 flex-col">
      <h3 className="mb-2 text-sm font-semibold text-ink-900">{title}</h3>
      <div
        ref={scrollRef}
        className="min-h-0 flex-1 overflow-y-auto rounded-md border border-ink-200 bg-white p-4 text-sm leading-relaxed text-ink-900"
      >
        {isEmpty ? (
          <p className="text-ink-400">{placeholder}</p>
        ) : (
          <div className="space-y-3">
            {items.map((item) => (
              <p
                key={item.id}
                className={item.partial ? "text-ink-500" : "text-ink-900"}
              >
                {item.text}
                {item.partial && (
                  <span className="ml-0.5 inline-block h-3 w-1.5 translate-y-[1px] animate-pulse bg-ink-400" />
                )}
              </p>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default function Transcripts({ input, output, sessionId }) {
  return (
    <section className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-3 px-6 pb-6">
      <div className="grid min-h-[260px] flex-1 grid-cols-1 gap-4 md:grid-cols-2">
        <TranscriptColumn
          title="Input transcript"
          placeholder="Original speech will appear here."
          items={input}
        />
        <TranscriptColumn
          title="Output transcript"
          placeholder="Translated speech will appear here."
          items={output}
        />
      </div>
      <div className="text-[11px] text-ink-500">
        Session ID:{" "}
        <span className="font-mono text-ink-700">{sessionId || "none"}</span>
      </div>
    </section>
  );
}
