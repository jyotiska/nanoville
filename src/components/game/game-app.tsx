"use client";

import Image from "next/image";
import { useEffect, useMemo, useState } from "react";
import { HarnessApp, type RunControls, type SceneProps, type WorkspaceParts } from "@/api/chorus/harness-workspace";
import type { Persona } from "@/api/chorus/harness-client";
import { locations, type LocationId } from "@/data/scenarios";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Progress } from "@/components/ui/progress";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { ChevronRight } from "lucide-react";
import { maxUniqueTeam, publishSetupTeam, TeamContext, useTeamSprite } from "./avatar-roster";
import { GameScene } from "./game-scene";
import { HarnessSelectProvider } from "./harness-select";
import styles from "./game.module.css";

export function readLocation(key: string, fallback: LocationId = "meeting-room"): LocationId {
  try {
    const value = localStorage.getItem(key);
    return locations.find((location) => location.id === value)?.id ?? fallback;
  } catch { return fallback; }
}
function saveLocation(key: string, value: LocationId) {
  try { localStorage.setItem(key, value); } catch { /* Preferences are optional. */ }
}

// Same-browser location preference; resolved after hydration, before anything is saved.
function useLocation(key: string) {
  const [location, setLocation] = useState<LocationId>("meeting-room");
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const next = readLocation(key, readLocation("nanoville.scene.v1.setup"));
    queueMicrotask(() => { setLocation(next); setReady(true); });
  }, [key]);
  useEffect(() => { if (ready) saveLocation(key, location); }, [key, ready, location]);
  return [location, (value: LocationId) => { setLocation(value); saveLocation(key, value); }] as const;
}

function LocationPicker({ value, choose }: { value: LocationId; choose: (value: LocationId) => void }) {
  return <ToggleGroup aria-label="Choose a location" spacing={0} size="sm" className="rounded-lg bg-muted p-0.5" value={[value]} onValueChange={(next) => { const id = locations.find((item) => item.id === next[0])?.id; if (id) choose(id); }}>
    {locations.map((item) => <ToggleGroupItem key={item.id} value={item.id} aria-label={item.name} className="gap-1.5 rounded-md! px-2 text-xs aria-pressed:bg-card aria-pressed:font-semibold aria-pressed:shadow-sm">
      {item.name}
    </ToggleGroupItem>)}
  </ToggleGroup>;
}

// Setup's location card. It also publishes the selected team so setup portraits
// preview the distinct avatars that team will have in its session.
function SetupLocation({ agents }: { agents: Persona[] }) {
  const [location, choose] = useLocation("nanoville.scene.v1.setup");
  useEffect(() => { publishSetupTeam(agents.map((agent) => agent.id)); }, [agents]);
  return <section aria-label="Session location" className={styles.locationCard}>
    <h2>Location</h2>
    <ToggleGroup aria-label="Choose a location" orientation="vertical" spacing={1} className="w-full" value={[location]} onValueChange={(next) => { const id = locations.find((item) => item.id === next[0])?.id; if (id) choose(id); }}>
      {locations.map((item) => <ToggleGroupItem key={item.id} value={item.id} aria-label={item.name} className="h-auto w-full justify-start gap-3 rounded-lg! border border-transparent p-1.5 text-left aria-pressed:border-primary aria-pressed:bg-accent">
        <Image className={styles.locationPreview} src={item.image} alt="" width={72} height={48} />
        <span className="grid min-w-0 gap-0.5"><span className="text-[13px] font-semibold">{item.name}</span><span className="truncate text-[11px] font-normal text-muted-foreground">{item.detail}</span></span>
      </ToggleGroupItem>)}
    </ToggleGroup>
  </section>;
}

function PixelPortrait({ agent, className }: { agent: Persona; className: string }) {
  return <Image className={`${className} ${styles.pixelPortrait}`} src={useTeamSprite(agent.id)} alt={`${agent.name} portrait`} width={80} height={80} unoptimized />;
}

function LocationScene({ session }: { session: SceneProps }) {
  const key = `nanoville.scene.v1.${session.snapshot.id}`;
  const [location, choose] = useLocation(key);
  return <section aria-label="Nanoville world" className={styles.world}>
    <GameScene key={key} agents={session.snapshot.agents} locationId={location} session={session} picker={<LocationPicker value={location} choose={choose} />} />
  </section>;
}

const sessionStatus: Record<string, string> = { ready: "Ready", running: "Running", reviewing: "Judging", paused: "Paused", completed: "Completed", stopped: "Stopped", failed: "Failed" };

function SessionBar({ controls }: { controls: RunControls }) {
  const { snapshot, usage, busy, act, leave } = controls;
  const active = snapshot.status === "running" || snapshot.status === "reviewing";
  const cap = snapshot.config.maxTurnsPerAgent;
  const planned = snapshot.agents.length * cap;
  const completed = snapshot.workers.reduce((sum, worker) => sum + worker.turnsCompleted, 0);
  const cost = usage ? usage.total.reportedCostUSD + usage.total.estimatedCostUSD : null;
  return <header className={styles.sessionBar}>
    <Image className={styles.barLogo} src="/nanoville-logo-horizontal.png" alt="nanoville" width={120} height={40} priority />
    <div className={styles.barTitle}>
      <p className={styles.eyebrow}>Session {snapshot.id.slice(0, 8)} · {snapshot.config.model}</p>
      <h1>{snapshot.problem.title}</h1>
    </div>
    <dl className={styles.barStats}>
      <div><dt>Status</dt><dd><Badge variant="secondary" className={styles.statusBadge} data-status={snapshot.status}>{sessionStatus[snapshot.status] ?? snapshot.status}</Badge></dd></div>
      <div><dt>Turns</dt><dd><Progress aria-hidden="true" className="w-14 [&_[data-slot=progress-track]]:h-1.5" value={planned ? (completed / planned) * 100 : 0} />{completed} / {planned}</dd></div>
      <div><dt>Team</dt><dd>{snapshot.agents.length} × {cap} turns</dd></div>
      {cost !== null && <div><dt>Cost{usage && usage.total.estimatedCostUSD > 0 ? " (est.)" : ""}</dt><dd>${cost.toFixed(4)}</dd></div>}
    </dl>
    <div className={styles.barActions}>
      {snapshot.status === "ready" && <Button disabled={busy} onClick={() => void act("start")}>Start session</Button>}
      {active && <Button variant="outline" disabled={busy} onClick={() => void act("pause")}>Pause</Button>}
      {snapshot.status === "paused" && <Button disabled={busy} onClick={() => void act("resume")}>Resume</Button>}
      {!["completed", "stopped"].includes(snapshot.status) && !snapshot.endedEarly && <Button variant="outline" disabled={busy} onClick={() => void act("stop")}>Stop and evaluate</Button>}
      <Button variant="ghost" className="text-muted-foreground" disabled={busy} onClick={() => { if (active) { void act("pause").then((ok) => { if (ok) leave(); }); } else leave(); }}>Back to setup</Button>
    </div>
  </header>;
}

function GameWorkspace({ parts, controls }: { parts: WorkspaceParts; controls: RunControls }) {
  const agents = controls.snapshot.agents;
  const team = useMemo(() => agents.map((agent) => agent.id), [agents]);
  return <TeamContext.Provider value={team}><div className={styles.sessionShell}>
    <SessionBar controls={controls} />
    {parts.error}
    <div className={styles.team}>{parts.roster}</div>
    <div className={styles.workspace}>
      <div className={styles.stage}>{parts.scene}</div>
      <aside className={styles.sidebar} aria-label="Discussion and shared canvas">
        <div className={styles.sidebarInner}>
          <div className={styles.discussion}>{parts.board}</div>
          <div className={styles.canvas}>{parts.canvas}</div>
        </div>
      </aside>
    </div>
    <div className={styles.sessionDetails}>{parts.changes}{parts.report}</div>
    <Collapsible className={styles.disclosure}>
      <CollapsibleTrigger render={<Button variant="ghost" size="sm" className="group/usage -ml-2 font-semibold" />}><ChevronRight className="transition-transform group-aria-expanded/usage:rotate-90" />Session usage and costs</CollapsibleTrigger>
      <CollapsibleContent>{parts.metrics}</CollapsibleContent>
    </Collapsible>
    {parts.inspector}
  </div></TeamContext.Provider>;
}

export default function GameApp() {
  return <HarnessSelectProvider><HarnessApp mode="nanoville" presentation={{
    catalogAgents: "problems",
    className: styles.game,
    setupControls: { categoryFilter: false, adversaries: false, problemStatement: false, turnChoices: [5, 10, 20, 50, 100], maxAgents: maxUniqueTeam },
    portrait: (agent, className) => <PixelPortrait agent={agent} className={className} />,
    brand: <Image src="/nanoville-logo-horizontal.png" alt="nanoville" width={144} height={48} priority />,
    setup: (agents) => <SetupLocation agents={agents} />,
    scene: (session) => <LocationScene key={session.snapshot.id} session={session} />,
    workspace: (parts, controls) => <GameWorkspace parts={parts} controls={controls} />,
  }} /></HarnessSelectProvider>;
}
