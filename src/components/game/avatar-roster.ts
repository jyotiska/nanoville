"use client";

import { createContext, useContext, useMemo, useSyncExternalStore } from "react";
import { pixelArtwork } from "./agent-art";

/** The fifteen original designs, in the order fallbacks are handed out. */
export const pixelDesigns = [
  "engineer", "data-scientist", "devops-engineer", "security-analyst", "business-analyst",
  "operations-manager", "designer", "product-manager", "finance-controller", "people-leader",
  "marketer", "customer-success", "sales-executive", "founder", "investor",
] as const;

/** A team can only have distinct avatars while it is no larger than the design set. */
export const maxUniqueTeam = pixelDesigns.length;

/**
 * Give each agent in a team its own design. Agents keep their role-based design
 * when it is still free; the rest take the first unused design. IDs are sorted so
 * setup and the live session agree regardless of roster order. Teams larger than
 * the design set reuse designs only after every design is taken.
 */
export function assignDesigns(ids: readonly string[]): Record<string, string> {
  const result: Record<string, string> = {};
  const used = new Set<string>();
  const deferred: string[] = [];
  for (const id of [...ids].sort()) {
    const preferred = pixelArtwork[id] ?? "engineer";
    if (used.has(preferred)) deferred.push(id);
    else { result[id] = preferred; used.add(preferred); }
  }
  for (const id of deferred) {
    const free = pixelDesigns.find((design) => !used.has(design));
    result[id] = free ?? pixelArtwork[id] ?? "engineer";
    if (free) used.add(free);
  }
  return result;
}

const spritePath = (design: string) => `/agents/${design}.webp`;

/** Live sessions provide their roster here; setup publishes its selection below. */
export const TeamContext = createContext<readonly string[] | null>(null);

let setupTeam: readonly string[] = [];
const listeners = new Set<() => void>();
export function publishSetupTeam(ids: readonly string[]) {
  if (ids.length === setupTeam.length && ids.every((id, index) => id === setupTeam[index])) return;
  setupTeam = ids;
  listeners.forEach((notify) => notify());
}
function subscribe(listener: () => void) { listeners.add(listener); return () => { listeners.delete(listener); }; }
const emptyTeam: readonly string[] = [];

/** Sprite for an agent within the current team; agents outside it keep their role-based art. */
export function useTeamSprite(id: string) {
  const sessionTeam = useContext(TeamContext);
  const selected = useSyncExternalStore(subscribe, () => setupTeam, () => emptyTeam);
  const team = sessionTeam ?? selected;
  const designs = useMemo(() => assignDesigns(team), [team]);
  return spritePath(designs[id] ?? pixelArtwork[id] ?? "engineer");
}

export function useTeamSprites(ids: readonly string[]) {
  return useMemo(() => {
    const designs = assignDesigns(ids);
    return (id: string) => spritePath(designs[id] ?? pixelArtwork[id] ?? "engineer");
  }, [ids]);
}
