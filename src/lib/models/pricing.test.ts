import assert from "node:assert/strict";
import test from "node:test";
import { planRun } from "../graph/plan";
import { graphDoc } from "../graph/types";
import { draftParams } from "./draft";
import { estimate } from "./pricing";
import { getModel, MODELS } from "./registry";

const params = { resolution: "720p", aspect_ratio: "16:9", duration: "5" };

test("HappyWan includes measured input footage and reserves for unknown video duration", () => {
  for (const [id, base, withInput] of [
    ["alibaba/happywan", 0.5, 1],
    ["alibaba/happywan-prime", 0.7, 1.12],
  ] as const) {
    const model = getModel(id)!;
    const context = { params, inputCounts: { ref_videos: 1 } };
    assert.ok(Math.abs(estimate(model, { params, inputCounts: {} }).usd! - base) < 1e-8);
    assert.ok(Math.abs(estimate(model, { ...context, inputVideoSeconds: 5 }).usd! - withInput) < 1e-8);
    const reserve = estimate(model, context);
    assert.ok(reserve.usd! > withInput);
    assert.equal(reserve.usesMaxDuration, true);
  }
});

test("Seedance auto duration reserves for 30 seconds and bills the estimated measured duration", () => {
  const model = getModel("bytedance/seedance-2.5-flash")!;
  const auto = { params: { ...params, duration: "-1" }, inputCounts: {} };
  assert.equal(estimate(model, auto).usd, estimate(model, { ...auto, params: { ...params, duration: "30" } }).usd);
  assert.equal(estimate(model, { ...auto, outputSeconds: 5 }).usd, 0.756);
  assert.ok(Math.abs(estimate(model, { ...auto, outputSeconds: 5,
    inputVideoSeconds: 5, inputCounts: { ref_videos: 1 } }).usd! - 0.9288) < 1e-8);
});

test("retired models are available to saved nodes but absent from the model palette", () => {
  const model = getModel("alibaba/wan-2.7");
  assert.equal(model?.retired, true);
  assert.ok(model.inputs.some((port) => port.key === "references"));
  assert.ok(!MODELS.some((entry) => entry.id === model.id));
});

test("a saved output from a retired model still feeds a full run", () => {
  const doc = graphDoc.parse({
    nodes: [
      { id: "old", type: "model", position: { x: 0, y: 0 },
        data: { kind: "video", modelId: "alibaba/wan-2.7", prompt: "Video", params } },
      { id: "frame", type: "model", position: { x: 400, y: 0 },
        data: { kind: "image", modelId: "kaskad/last-frame", prompt: "", params: { which: "last" } } },
    ],
    edges: [{ id: "wire", source: "old", sourceHandle: "video", target: "frame", targetHandle: "video" }],
  });
  const options = { doc, mode: "all" as const, hasOutput: (id: string) => id === "old", isActive: () => false };
  const plan = planRun({ ...options, targets: ["frame"] });
  assert.ok(plan.ok);
  assert.deepEqual(plan.jobs.map((job) => job.nodeId), ["frame"]);
  assert.deepEqual(plan.jobs[0].input.ports.video, [{ type: "node", nodeId: "old" }]);
  assert.equal(planRun({ ...options, targets: ["old"] }).ok, false);
  assert.equal(planRun({ ...options, targets: ["frame"], hasOutput: () => false }).ok, false);
});

test("Omni draft selects 360p even when the API lists it last", () => {
  const model = getModel("google/gemini-omni-1.2-flash")!;
  assert.equal(draftParams(model, params).resolution, "360p");
});
