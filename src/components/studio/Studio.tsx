"use client";

import { ReactFlowProvider } from "@xyflow/react";
import "@xyflow/react/dist/base.css";
import { useEffect, useState } from "react";
import type { GraphDoc } from "@/lib/graph/types";
import type { GraphState } from "@/lib/jobs";
import type { Fx } from "@/lib/money";
import type { ProjectSummary } from "@/lib/projects";
import { formatKop } from "@/lib/money";
import { AppPublish } from "./AppPublish";
import { LibraryDialog, loadLibrary } from "./Library";
import { Billing } from "./Billing";
import { Canvas } from "./Canvas";
import { CompareView, SelectionBar } from "./Compare";
import { Gallery } from "./Gallery";
import { Templates } from "./Templates";
import { useTheme } from "./theme";
import { ConfirmDialog, Lightbox, Toasts } from "./Overlays";
import { Shortcuts } from "./Shortcuts";
import { Sidebar } from "./Sidebar";
import { TopBar } from "./TopBar";
import { useStudio, type Account } from "./store";

interface Props {
  graphId: string;
  graphName: string;
  initialDoc: GraphDoc;
  initialState: GraphState;
  providerMode: "live" | "mock";
  fx: Fx;
  blockedVendors: string[];
  account: Account;
  projects: ProjectSummary[];
  role: "owner" | "editor" | "viewer";
  me: { id: string; email: string };
}

/** Back from the checkout (?payment=id): wait for the provider's confirmation, then say what happened. */
async function followPayment(id: string, failed: boolean) {
  const { toast, refreshBalance } = useStudio.getState();
  window.history.replaceState(null, "", window.location.pathname);
  // the checkout sent the buyer back without paying: nothing to wait for
  if (failed) { toast("Оплата не завершена, деньги не списаны"); return; }
  for (let i = 0; i < 15; i++) {
    const r = await fetch(`/api/payments/${id}`, { cache: "no-store" }).catch(() => null);
    const p = r?.ok ? await r.json() : null;
    if (!p) return;
    if (p.status === "succeeded") { toast(`Баланс пополнен на ${formatKop(p.amountKop)}`); await refreshBalance(); return; }
    if (p.status === "canceled") { toast("Платёж отменён, деньги не списаны"); return; }
    await new Promise((res) => setTimeout(res, 2000));
  }
  toast("Платёж ещё обрабатывается. Баланс обновится, как только банк его подтвердит.");
}

export function Studio({ graphId, graphName, initialDoc, initialState, providerMode, fx, blockedVendors, account, projects, role, me }: Props) {
  // the store is a browser singleton: fill it on mount, never during server render
  const [ready, setReady] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  useEffect(() => {
    useStudio.getState().init(graphId, initialDoc, initialState, fx);
    useStudio.setState({ blockedVendors, account, role, me });
    setReady(true);
  }, [graphId, initialDoc, initialState, fx, blockedVendors, account, role, me]);
  useEffect(() => {
    const query = new URLSearchParams(window.location.search);
    const payment = query.get("payment");
    if (payment) void followPayment(payment, query.has("failed"));
    // "Пополнить" from pages outside the studio
    if (new URLSearchParams(window.location.search).get("topup")) {
      useStudio.getState().setPanel({ billingOpen: true });
      window.history.replaceState(null, "", window.location.pathname);
    }
    // a tab left open while generations finish elsewhere
    const onFocus = () => void useStudio.getState().refreshBalance();
    window.addEventListener("focus", onFocus);
    return () => window.removeEventListener("focus", onFocus);
  }, []);
  useEffect(() => useTheme.getState().init(), []);
  useEffect(() => { void loadLibrary(); }, []);

  return (
    <ReactFlowProvider>
      <div className="app">
        <TopBar graphId={graphId} graphName={graphName} projects={projects} providerMode={providerMode}
          paletteOpen={paletteOpen} togglePalette={() => setPaletteOpen((open) => !open)} />
        <div className={`workspace${paletteOpen ? " is-palette-open" : ""}`}>
          <Sidebar />
          <main className="canvas">{ready ? <><Canvas /><SelectionBar /></> : null}</main>
          <Gallery />
        </div>
      </div>
      <Shortcuts />
      <Templates />
      <Billing />
      <CompareView />
      <AppPublish graphId={graphId} projectName={graphName} />
      <LibraryDialog />
      <Toasts />
      <ConfirmDialog />
      <Lightbox />
    </ReactFlowProvider>
  );
}
