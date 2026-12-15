"use client";

import { useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import type { ModelData } from "@/lib/graph/types";
import { fileUrl } from "../upload";
import { useStudio, type ModelNodeT } from "../store";

const fmt = (s: number) => `${s.toFixed(1).replace(".", ",")} с`;
const num = (v: unknown) => {
  const n = Number(String(v ?? "").replace(",", "."));
  return Number.isFinite(n) ? n : 0;
};
const round = (v: number) => Math.round(v * 10) / 10;

/**
 * Визуальная обрезка: ролик с прокруткой, полоса с началом и концом. Тянем по полосе —
 * смотрим момент, «Начало здесь» / «Конец здесь» ставят границы, ползунки ниже правят
 * их точно. Всё это пишется в те же параметры start / length, что читает обработчик.
 */
export function TrimEditor({ nodeId, data }: { nodeId: string; data: ModelData }) {
  const updateData = useStudio((s) => s.updateData);
  const videoUrl = useStudio((s) => {
    const e = s.edges.find((x) => x.target === nodeId && x.targetHandle === "video");
    if (!e) return null;
    const src = s.nodes.find((n) => n.id === e.source);
    if (!src) return null;
    if (src.type === "image" && src.data.fileKey) return fileUrl(src.data.fileKey);
    if (src.type === "asset" && src.data.files.length) return fileUrl(src.data.files[0]);
    if (src.type === "model") return s.state[src.id]?.output?.url ?? null;
    return null;
  });

  const videoRef = useRef<HTMLVideoElement>(null);
  const barRef = useRef<HTMLDivElement>(null);
  const [full, setFull] = useState(0);
  const [now, setNow] = useState(0);
  const [drag, setDrag] = useState<"start" | "end" | "play" | null>(null);

  const start = Math.max(0, num(data.params.start));
  const rawLen = data.params.length;
  const len = rawLen === "all" || rawLen === "" || rawLen === undefined ? null : Math.max(0.1, num(rawLen));
  const s0 = full ? Math.max(0, Math.min(start, Math.max(0, full - 0.1))) : start;
  const end = full ? Math.min(full, len === null ? full : Math.max(s0 + 0.1, s0 + len)) : 0;

  const save = (a: number, b: number) => {
    if (!full) return;
    const st = round(Math.max(0, Math.min(a, full - 0.1)));
    const en = round(Math.max(st + 0.1, Math.min(b, full)));
    updateData<ModelNodeT>(nodeId, {
      params: { ...data.params, start: String(st), length: en >= full - 0.05 ? "all" : String(round(en - st)) },
    });
  };
  const seek = (t: number) => {
    const v = videoRef.current;
    const c = Math.max(0, Math.min(t, full || 0));
    if (v) { try { v.currentTime = c; } catch { /* ещё не загрузилось */ } }
    setNow(c);
  };
  const timeAt = (clientX: number) => {
    const r = barRef.current?.getBoundingClientRect();
    if (!r || !full) return 0;
    return Math.max(0, Math.min(full, ((clientX - r.left) / r.width) * full));
  };

  const down = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!full) return;
    videoRef.current?.pause();
    const handle = (e.target as HTMLElement).closest("[data-h]")?.getAttribute("data-h") as "start" | "end" | null;
    barRef.current?.setPointerCapture(e.pointerId);
    setDrag(handle ?? "play");
    const t = timeAt(e.clientX);
    if (handle === "start") { const v = Math.min(t, Math.max(0, end - 0.1)); save(v, end); seek(v); }
    else if (handle === "end") { const v = Math.max(t, s0 + 0.1); save(s0, v); seek(v); }
    else seek(t);
  };
  const move = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!drag || !full) return;
    const t = timeAt(e.clientX);
    if (drag === "start") { const v = Math.min(t, Math.max(0, end - 0.1)); save(v, end); seek(v); }
    else if (drag === "end") { const v = Math.max(t, s0 + 0.1); save(s0, v); seek(v); }
    else seek(t);
  };
  const up = () => setDrag(null);

  if (!videoUrl) {
    return <p className="list-hint">Подключи ролик во вход «Видео» — он появится здесь: прокручивай и выбирай начало с концом.</p>;
  }

  const pct = (t: number) => `${full ? Math.max(0, Math.min(100, (t / full) * 100)) : 0}%`;

  return (
    <div className="trim nodrag nowheel">
      <video
        key={videoUrl}
        ref={videoRef}
        className="trim-video"
        src={`${videoUrl}#t=0.1`}
        controls
        playsInline
        preload="metadata"
        onLoadedMetadata={(e) => {
          const v = e.currentTarget;
          const d = Number.isFinite(v.duration) ? v.duration : 0;
          setFull(d);
          const t = Math.max(0, Math.min(start, Math.max(0, d - 0.1)));
          try { v.currentTime = t; } catch { /* ignore */ }
          setNow(t);
        }}
        onTimeUpdate={(e) => { if (!drag) setNow(e.currentTarget.currentTime); }}
      />
      <div
        ref={barRef}
        className={`trim-bar${drag ? " is-dragging" : ""}`}
        role="slider"
        aria-label="Прокрутка ролика"
        aria-valuemin={0}
        aria-valuemax={round(full)}
        aria-valuenow={round(now)}
        tabIndex={0}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
        onKeyDown={(e) => {
          if (e.key === "ArrowLeft") { e.preventDefault(); seek(now - (e.shiftKey ? 1 : 0.1)); }
          if (e.key === "ArrowRight") { e.preventDefault(); seek(now + (e.shiftKey ? 1 : 0.1)); }
        }}
      >
        {full > 0 && <span className="trim-sel" style={{ left: pct(s0), width: `${Math.max(0, ((end - s0) / full) * 100)}%` }} />}
        {full > 0 && <span className="trim-head" data-h="start" style={{ left: pct(s0) }} title="Начало" />}
        {full > 0 && <span className="trim-head" data-h="end" style={{ left: pct(end) }} title="Конец" />}
        {full > 0 && <span className="trim-now" style={{ left: pct(now) }} />}
      </div>
      <div className="trim-buttons">
        <button type="button" className="btn btn-sm" disabled={!full} onClick={() => { const v = Math.min(now, Math.max(0, end - 0.1)); save(v, end); seek(v); }}>Начало здесь</button>
        <button type="button" className="btn btn-sm" disabled={!full} onClick={() => { const v = Math.max(now, s0 + 0.1); save(s0, v); seek(v); }}>Конец здесь</button>
        <button type="button" className="btn btn-sm" disabled={!full} onClick={() => { save(0, full); seek(0); }}>Весь ролик</button>
      </div>
      <div className="trim-times">
        <span>Начало <b>{fmt(s0)}</b></span>
        <span>Конец <b>{fmt(end)}</b></span>
        <span>Длительность <b>{fmt(full ? Math.max(0, end - s0) : 0)}</b></span>
      </div>
      {full > 0 ? (
        <>
          <div className="trim-ranges">
            <label>
              <span>Начало</span>
              <input type="range" min={0} max={Math.max(0.1, round(full))} step={0.1} value={s0}
                onChange={(e) => { const v = Math.min(Number(e.target.value), Math.max(0, end - 0.1)); save(v, end); seek(v); }} />
            </label>
            <label>
              <span>Конец</span>
              <input type="range" min={0} max={Math.max(0.1, round(full))} step={0.1} value={end}
                onChange={(e) => { const v = Math.max(Number(e.target.value), s0 + 0.1); save(s0, v); seek(v); }} />
            </label>
          </div>
          <p className="trim-hint">Тяни по полосе — ролик прокручивается; маркеры на полосе — начало и конец. Всего {fmt(full)}.</p>
        </>
      ) : (
        <p className="trim-hint">Загружаю ролик…</p>
      )}
    </div>
  );
}
