/**
 * Временная публичная ссылка на видео/аудио. Провайдер скачивает такие входы сам,
 * по https-ссылке. Если у сервера нет PUBLIC_BASE_URL (десктоп), файл на время
 * заливается на публичный хостинг и провайдеру отдаётся ссылка на него.
 *
 * Ссылка живёт час — провайдер забирает файл в момент отправки задачи. Повторные
 * задания на тот же файл берут ссылку из кэша. Выключить: KASKAD_PUBLIC_UPLOAD=0
 * (тогда остаётся только свой PUBLIC_BASE_URL).
 */
import { readStored } from "./storage";

/** сколько держим ссылку в кэше: меньше часа, которые даёт временное хранилище */
const CACHE_MS = 50 * 60_000;

export function publicUploadEnabled(): boolean {
  return process.env.KASKAD_PUBLIC_UPLOAD !== "0";
}

const g = globalThis as unknown as { __publicFiles?: Map<string, { url: string; at: number }> };
const cache = (g.__publicFiles ??= new Map<string, { url: string; at: number }>());

async function post(host: string, fields: Record<string, string>, bytes: Uint8Array, name: string): Promise<string | null> {
  try {
    const form = new FormData();
    for (const [k, v] of Object.entries(fields)) form.append(k, v);
    form.append("fileToUpload", new Blob([new Uint8Array(bytes)], { type: "application/octet-stream" }), name);
    const r = await fetch(host, { method: "POST", body: form, signal: AbortSignal.timeout(60_000) });
    const url = (await r.text()).trim();
    return r.ok && /^https:\/\/\S+$/.test(url) ? url : null;
  } catch {
    return null;
  }
}

/** Публичная https-ссылка на файл из хранилища или null, если залить не удалось. */
export async function publicFileUrl(key: string): Promise<string | null> {
  if (!publicUploadEnabled()) return null;
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < CACHE_MS) return hit.url;
  const bytes = await readStored(key);
  const name = key.split("/").pop() ?? "file";
  // сначала временное хранилище (ссылка живёт час), потом постоянное — на случай его недоступности
  const url = (await post("https://litterbox.catbox.moe/resources/internals/api.php", { reqtype: "fileupload", time: "1h" }, bytes, name))
    ?? (await post("https://catbox.moe/user/api.php", { reqtype: "fileupload" }, bytes, name));
  if (!url) return null;
  cache.set(key, { url, at: Date.now() });
  return url;
}
