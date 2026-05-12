import React, { useEffect, useRef, useState } from "react";

const HISTORY = 480; // columns of waveform history

function useDevicePixelCanvas(canvasRef) {
  const [size, setSize] = useState({ w: 0, h: 0, dpr: 1 });

  useEffect(() => {
    const el = canvasRef.current;
    if (!el) return;
    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const cr = entry.contentRect;
        const dpr = window.devicePixelRatio || 1;
        el.width = Math.max(1, Math.floor(cr.width * dpr));
        el.height = Math.max(1, Math.floor(cr.height * dpr));
        setSize({ w: cr.width, h: cr.height, dpr });
      }
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [canvasRef]);

  return size;
}

function rmsFromAnalyser(analyser, scratch) {
  if (!analyser) return 0;
  const buf = scratch || new Uint8Array(analyser.fftSize);
  analyser.getByteTimeDomainData(buf);
  let sum = 0;
  for (let i = 0; i < buf.length; i++) {
    const v = (buf[i] - 128) / 128;
    sum += v * v;
  }
  return Math.sqrt(sum / buf.length);
}

export default function Waveform({
  analysers,
  active,
  awaitingStream,
  onReplay,
  replayDisabled,
}) {
  const canvasRef = useRef(null);
  const size = useDevicePixelCanvas(canvasRef);
  const histInRef = useRef(new Float32Array(HISTORY));
  const histOutRef = useRef(new Float32Array(HISTORY));
  const idxRef = useRef(0);
  const rafRef = useRef(0);
  const [adminOpen, setAdminOpen] = useState(false);

  useEffect(() => {
    let inScratch = null;
    let outScratch = null;

    const draw = () => {
      const canvas = canvasRef.current;
      if (!canvas) {
        rafRef.current = requestAnimationFrame(draw);
        return;
      }
      const ctx = canvas.getContext("2d");
      const { w, h, dpr } = size;
      if (!w || !h) {
        rafRef.current = requestAnimationFrame(draw);
        return;
      }

      const inputAnalyser = analysers?.input;
      const outputAnalyser = analysers?.output;
      if (inputAnalyser && !inScratch) {
        inScratch = new Uint8Array(inputAnalyser.fftSize);
      }
      if (outputAnalyser && !outScratch) {
        outScratch = new Uint8Array(outputAnalyser.fftSize);
      }

      const inLevel = active ? rmsFromAnalyser(inputAnalyser, inScratch) : 0;
      const outLevel = active ? rmsFromAnalyser(outputAnalyser, outScratch) : 0;

      const i = idxRef.current;
      histInRef.current[i] = inLevel;
      histOutRef.current[i] = outLevel;
      idxRef.current = (i + 1) % HISTORY;

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, w, h);

      // grid
      ctx.strokeStyle = "#ececef";
      ctx.lineWidth = 1;
      const cols = 6;
      for (let c = 1; c < cols; c++) {
        const x = Math.round((c / cols) * w) + 0.5;
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
        ctx.stroke();
      }
      // outer rounded frame is drawn by container; draw two horizontal helper lines
      const baselineY = Math.round(h / 2) + 0.5;
      ctx.strokeStyle = "#d8d9de";
      ctx.beginPath();
      ctx.moveTo(0, baselineY);
      ctx.lineTo(w, baselineY);
      ctx.stroke();

      // waveform: oldest on right, newest on left? Per PRD waves flow right -> left,
      // meaning newest sample appears on the right and older samples scroll left.
      const drawSide = (history, color, direction) => {
        ctx.strokeStyle = color;
        ctx.fillStyle = color + "33"; // ~20% alpha
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        const maxAmp = direction === "up" ? baselineY - 6 : h - baselineY - 6;
        for (let k = 0; k < HISTORY; k++) {
          const sampleIdx = (idxRef.current - 1 - k + HISTORY) % HISTORY;
          const v = history[sampleIdx];
          const amp = Math.min(1, v * 3.2) * maxAmp;
          const x = w - (k / (HISTORY - 1)) * w;
          const y = direction === "up" ? baselineY - amp : baselineY + amp;
          if (k === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.lineTo(0, baselineY);
        ctx.lineTo(w, baselineY);
        ctx.closePath();
        ctx.fill();
        ctx.beginPath();
        for (let k = 0; k < HISTORY; k++) {
          const sampleIdx = (idxRef.current - 1 - k + HISTORY) % HISTORY;
          const v = history[sampleIdx];
          const amp = Math.min(1, v * 3.2) * maxAmp;
          const x = w - (k / (HISTORY - 1)) * w;
          const y = direction === "up" ? baselineY - amp : baselineY + amp;
          if (k === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      };

      drawSide(histInRef.current, "#10b981", "up");
      drawSide(histOutRef.current, "#0ea5e9", "down");

      ctx.restore();
      rafRef.current = requestAnimationFrame(draw);
    };

    rafRef.current = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafRef.current);
  }, [analysers, active, size]);

  return (
    <section className="mx-auto w-full max-w-7xl px-6 pb-6 pt-4">
      <button
        type="button"
        onClick={() => setAdminOpen((v) => !v)}
        className="mb-3 inline-flex items-center gap-1 text-xs text-ink-500 hover:text-ink-900"
      >
        <span
          className={`inline-block transition-transform ${
            adminOpen ? "rotate-90" : ""
          }`}
        >
          ›
        </span>
        Admin settings
      </button>
      {adminOpen && (
        <div className="mb-4 rounded-md border border-ink-200 bg-white p-4 text-xs text-ink-500">
          Advanced session controls are not exposed in this demo. The translator
          prompt is automatically updated when you change the output language.
        </div>
      )}

      <div className="mb-3 flex items-baseline justify-between">
        <div>
          <h2 className="text-lg font-semibold text-ink-900">
            Live translation waveform
          </h2>
          <p className="mt-1 text-xs text-ink-500">
            Input sits above the baseline. Translated output appears below it.
          </p>
        </div>
      </div>

      <div className="mb-3 flex items-center justify-between text-xs text-ink-500">
        <button
          type="button"
          onClick={onReplay}
          disabled={replayDisabled}
          className="inline-flex items-center gap-1.5 rounded-md border border-ink-200 bg-white px-2.5 py-1.5 hover:bg-ink-50 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <svg
            className="h-3.5 w-3.5"
            viewBox="0 0 20 20"
            fill="currentColor"
            aria-hidden="true"
          >
            <path d="M6 4.5v11a.5.5 0 0 0 .77.42l8-5.5a.5.5 0 0 0 0-.84l-8-5.5A.5.5 0 0 0 6 4.5z" />
          </svg>
          Replay session
        </button>

        <div className="flex items-center gap-4">
          <span>{awaitingStream ? "Awaiting stream" : "Streaming"}</span>
          <span className="inline-flex items-center gap-1.5">
            <span
              className={`h-2 w-2 rounded-full ${
                active ? "bg-emerald-500 live-dot" : "bg-ink-200"
              }`}
            />
            Live mode
          </span>
        </div>
      </div>

      <div className="relative overflow-hidden rounded-md border border-ink-200 bg-white">
        <canvas ref={canvasRef} className="block h-72 w-full" />
        <div className="pointer-events-none absolute right-3 top-3 flex items-center gap-3 text-[11px] text-ink-500">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-emerald-500" />
            Input
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-sky-500" />
            Output
          </span>
        </div>
      </div>
    </section>
  );
}
