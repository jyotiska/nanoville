import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { pixelArtwork, pixelSprite } from "@/components/game/agent-art";
import { assignDesigns, maxUniqueTeam, pixelDesigns } from "@/components/game/avatar-roster";

describe("Nanoville's original artwork", () => {
  it("explicitly covers every current persona with an available local pixel sprite", () => {
    const catalog = JSON.parse(readFileSync(resolve("../chorus/chorus/harness/catalog.json"), "utf8")) as { agents: { id: string }[] };
    expect(Object.keys(pixelArtwork).sort()).toEqual(catalog.agents.map((agent) => agent.id).sort());
    for (const agent of catalog.agents) {
      expect(existsSync(resolve("public", pixelSprite(agent.id).slice(1)))).toBe(true);
    }
  });
});

describe("team avatars", () => {
  const catalog = JSON.parse(readFileSync(resolve("../chorus/chorus/harness/catalog.json"), "utf8")) as { agents: { id: string }[]; problems: { participantIds: string[] }[] };

  it("covers every original design exactly once", () => {
    expect(new Set(pixelDesigns).size).toBe(maxUniqueTeam);
    expect([...new Set(Object.values(pixelArtwork))].sort()).toEqual([...pixelDesigns].sort());
    for (const design of pixelDesigns) expect(existsSync(resolve("public/agents", `${design}.webp`))).toBe(true);
  });

  it("gives every default problem team distinct avatars, keeping role art where it is free", () => {
    for (const problem of catalog.problems) {
      const designs = assignDesigns(problem.participantIds);
      expect(new Set(Object.values(designs)).size).toBe(problem.participantIds.length);
    }
    expect(assignDesigns(["alex", "casey", "rowan"]).alex).toBe("engineer");
  });

  it("is distinct for any team up to the design count and independent of order", () => {
    const team = catalog.agents.slice(0, maxUniqueTeam).map((agent) => agent.id);
    expect(new Set(Object.values(assignDesigns(team))).size).toBe(maxUniqueTeam);
    expect(assignDesigns([...team].reverse())).toEqual(assignDesigns(team));
  });
});
