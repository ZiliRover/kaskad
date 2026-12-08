/**
 * Pre-run cost estimates from OpenRouter's published pricing.
 * Providers bill in different units (seconds, video tokens, megapixels, image tokens),
 * so some estimates are approximate. Prefer the provider's `usage.cost` when available.
 */
import type { ModelSpec, ParamValue, PricingLine } from "./types";

export interface Estimate {
  usd: number | null;   // null = cannot estimate, show "price after run"
  approx: boolean;
  usesMaxDuration?: boolean;
}

export interface EstimateContext {
  params: Record<string, ParamValue>;
  /** number of inputs connected per port */
  inputCounts: Record<string, number>;
  /** prompt length in characters, for text models */
  promptChars?: number;
  inputVideoSeconds?: number;
  outputSeconds?: number;
}

const SHORT_SIDE: Record<string, number> = {
  "360p": 360, "480p": 480, "720p": 720, "768p": 768, "1080p": 1080, "1024p": 1024, "1k": 1080, "2k": 1440, "4k": 2160,
};

/** Total billable input length, in seconds, for the current video and audio routes. */
export function inputVideoLimit(spec: ModelSpec): number | undefined {
  const { pricing } = spec;
  if (pricing.type === "audio-seconds") return pricing.maxSeconds;
  if (pricing.type !== "video") return undefined;
  const keys = Object.keys(pricing.skus);
  if (keys.some((key) => key.startsWith("input_video_seconds"))) return 45; // HappyWan
  if (keys.some((key) => key.endsWith("_with_video_input"))) return spec.id.startsWith("bytedance/seedance-2.5") ? 30 : 15;
  return undefined;
}

function ratio(ar: string | undefined): number {
  const m = /^(\d+(?:\.\d+)?):(\d+(?:\.\d+)?)$/.exec(ar ?? "");
  if (!m) return 16 / 9;
  const a = Number(m[1]), b = Number(m[2]);
  return Math.max(a, b) / Math.min(a, b);
}

function videoEstimate(spec: ModelSpec, skus: Record<string, string>, ctx: EstimateContext): Estimate {
  // price depends on the length/size of a video we only see at run time (edit, upscale)
  if (spec.caps.sourceVideo && ctx.params.duration === undefined) return { usd: null, approx: true };
  const res = String(ctx.params.resolution ?? "720p").toLowerCase();
  const requested = Number(ctx.params.duration ?? 5);
  const auto = requested === -1;
  const durationParam = spec.params.find((p) => p.key === "duration");
  const maxDuration = durationParam?.type === "enum" ? Math.max(...durationParam.options.map((o) => Number(o.value))) : 0;
  const dur = ctx.outputSeconds ?? (auto ? maxDuration : requested);
  if (!Number.isFinite(dur) || dur <= 0) return { usd: null, approx: true };
  const audioParam = spec.params.find((p) => p.key === "generate_audio");
  const audio = ctx.params.generate_audio ?? (audioParam?.type === "boolean" ? audioParam.default : true);
  const frames = (ctx.inputCounts.first_frame ?? 0) + (ctx.inputCounts.last_frame ?? 0);
  const hasVideo = (ctx.inputCounts.ref_videos ?? 0) + (ctx.inputCounts.source ?? 0) > 0;
  const inputMax = hasVideo ? inputVideoLimit(spec) : undefined;
  const inputSeconds = hasVideo ? ctx.inputVideoSeconds ?? inputMax ?? 0 : 0;
  const usesMaxDuration = (auto && ctx.outputSeconds === undefined) || (inputMax !== undefined && ctx.inputVideoSeconds === undefined);
  const n = (k: string) => (skus[k] !== undefined ? Number(skus[k]) : undefined);

  // BytePlus estimates tokens from both durations at the output size and 24 fps.
  // Provider usage can also reflect resolution rounding and minimum token consumption.
  if (n("video_tokens") !== undefined) {
    const short = SHORT_SIDE[res] ?? 720;
    const pixels = short * Math.round(short * ratio(String(ctx.params.aspect_ratio)));
    const tokens = (pixels * 24 * (dur + inputSeconds)) / 1024;
    // video references switch Seedance to its "with video input" rate
    const rate =
      (hasVideo ? n(`video_tokens_${res}_with_video_input`) ?? n("video_tokens_with_video_input") : undefined)
      ?? n(`video_tokens_${res}`)
      ?? (audio ? n("video_tokens") : n("video_tokens_without_audio") ?? n("video_tokens"))!;
    return { usd: tokens * rate, approx: true, usesMaxDuration };
  }

  const mode = frames > 0 ? "image_to_video" : "text_to_video";
  const audioTag = audio || !Object.keys(skus).some((k) => k.startsWith("duration_seconds_without_audio"))
    ? "with_audio" : "without_audio";
  // most specific SKU wins; audio surcharge SKUs outrank mode/resolution ones
  const references = (ctx.inputCounts.references ?? 0) + (ctx.inputCounts.ref_videos ?? 0) + (ctx.inputCounts.ref_audio ?? 0);
  const perSecond =
    (references ? n(`reference_duration_seconds_${res}`) : undefined)
    ?? n(`duration_seconds_${audioTag}_${res}`)
    ?? n(`duration_seconds_${audioTag}`)
    ?? n(`${mode}_duration_seconds_${res}`)
    ?? n(`duration_seconds_${res}`)
    ?? n("duration_seconds")
    ?? div100(n(`cents_per_second_output_${res}`) ?? n("cents_per_second_output") ?? n(`cents_per_video_output_second_${res}`));
  if (perSecond === undefined) return { usd: null, approx: true };

  let usd = perSecond * dur;
  const images = frames + (ctx.inputCounts.references ?? 0);
  usd += images * (n("reference_images") ?? n("reference_input_images") ?? div100(n("cents_per_image_input")) ?? 0);
  const inputRate = n(`input_video_seconds_${res}`) ?? n("input_video_seconds");
  if (inputRate !== undefined) usd += inputRate * inputSeconds;
  const min = div100(n("minimum_cents_per_generation"));
  if (min !== undefined) usd = Math.max(usd, min);
  return { usd, approx: usesMaxDuration, usesMaxDuration };
}

const div100 = (v: number | undefined) => (v === undefined ? undefined : v / 100);

// Output tokens per image for token-billed image models (approximate, per provider docs)
function imageTokens(modelId: string, params: Record<string, ParamValue>): number {
  if (modelId.startsWith("google/")) return String(params.resolution).toUpperCase() === "4K" ? 2000 : 1120;
  const q = String(params.quality ?? "medium");
  return q === "low" ? 300 : q === "medium" ? 1100 : 4400; // "high"/"auto": assume the upper bound
}

function megapixels(params: Record<string, ParamValue>): number {
  const tier = String(params.resolution ?? "1K").toUpperCase();
  return tier === "4K" ? 16 : tier === "2K" ? 4 : 1;
}

function imageEstimate(spec: ModelSpec, lines: PricingLine[], ctx: EstimateContext): Estimate {
  const outLines = lines.filter((l) => l.billable === "output_image");
  if (!outLines.length) return { usd: null, approx: true };
  const res = String(ctx.params.resolution ?? "").toLowerCase();
  const quality = String(ctx.params.quality ?? "").toLowerCase();
  const line =
    outLines.find((l) => l.variant === `${quality}_${res || "1k"}`)
    ?? outLines.find((l) => l.variant === res)
    ?? (res === "2k" || res === "4k" ? outLines.find((l) => l.variant === "high_resolution") : undefined)
    ?? outLines.find((l) => !l.variant)
    ?? outLines[0];

  let usd: number, approx = false;
  if (line.unit === "image") usd = line.cost_usd;
  else if (line.unit === "megapixel") { usd = line.cost_usd * megapixels(ctx.params); approx = true; }
  else { usd = line.cost_usd * imageTokens(spec.id, ctx.params); approx = true; }

  const refs = ctx.inputCounts.references ?? 0;
  const inLine = lines.find((l) => (l.billable === "input_image" || l.billable === "input_reference") && l.unit === "image");
  if (refs && inLine) usd += refs * inLine.cost_usd;
  // token-billed reference images: measured on GPT Image 2 (Sep 2026), one 768×1024 reference ≈ 3400 input tokens
  const inTokens = lines.find((l) => l.billable === "input_image" && l.unit === "token");
  if (refs && inTokens) { usd += refs * REF_IMAGE_TOKENS * inTokens.cost_usd; approx = true; }
  const perRequestRefs = lines.find((l) => l.billable === "input_reference" && l.unit === "request");
  if (refs && perRequestRefs) usd += perRequestRefs.cost_usd;
  // some models also bill the prompt itself (~4 characters per token)
  const textLine = lines.find((l) => l.billable === "input_text" && l.unit === "token");
  if (textLine) { usd += ((ctx.promptChars ?? 400) / 4) * textLine.cost_usd; approx = true; }
  return { usd, approx };
}

/** input tokens one reference image costs on token-billed image models */
const REF_IMAGE_TOKENS = 3400;

export function estimate(spec: ModelSpec, ctx: EstimateContext): Estimate {
  const p = spec.pricing;
  if (p.type === "free") return { usd: 0, approx: false };
  if (p.type === "flat") return { usd: p.usd, approx: spec.id.startsWith("kaskad/") };
  if (p.type === "chars") return { usd: Math.max(1, ctx.promptChars ?? 300) * p.usdPerChar, approx: false };
  if (p.type === "audio-seconds") {
    const video = (ctx.inputCounts.audio_video ?? 0) > 0;
    const seconds = ctx.outputSeconds ?? (video ? ctx.inputVideoSeconds : undefined);
    return { usd: (seconds ?? p.maxSeconds) * (video ? p.videoUsdPerSecond : p.usdPerSecond), approx: seconds === undefined, usesMaxDuration: seconds === undefined };
  }
  if (p.type === "video") return videoEstimate(spec, p.skus, ctx);
  if (p.type === "image") {
    // one run can return several variants, each billed
    const e = imageEstimate(spec, p.lines, ctx);
    const variants = Math.max(1, Number(ctx.params.n ?? 1));
    return e.usd === null ? e : { usd: e.usd * variants, approx: e.approx };
  }
  // text: assume ~4 chars per token in, ~600 tokens out
  const inTok = Math.max(200, (ctx.promptChars ?? 400) / 4);
  return { usd: inTok * p.prompt + 600 * p.completion, approx: true };
}

