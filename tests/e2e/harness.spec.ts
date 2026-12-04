import { expect, test, type Page } from "@playwright/test";

test.beforeEach(async ({ request }) => {
  const sessions = await (await request.get("/api/chorus/v2/sessions")).json();
  for (const state of sessions) {
    for (let attempt = 0; attempt < 3; attempt++) {
      const current = await (await request.get(`/api/chorus/v2/sessions/${state.id}`)).json();
      if (!["running", "reviewing"].includes(current.status)) break;
      const result = await request.post(`/api/chorus/v2/sessions/${state.id}/commands`, { data: { commandId: crypto.randomUUID(), expectedRevision: current.revision, action: "pause" } });
      if (result.ok()) break;
    }
  }
});

async function choose(page: Page, label: string, option: string) {
  await page.getByRole("combobox", { name: label, exact: true }).click();
  await page.getByRole("option", { name: option, exact: true }).click();
}

test("the catalog model defaults, problem agents auto-select, and user edits survive renders", async ({ page, request }) => {
  const catalog = await (await request.get("/api/chorus/v2/catalog")).json();
  const problemAgents = new Set(catalog.problems.flatMap((problem: { participantIds: string[] }) => problem.participantIds));
  const defaultModel = catalog.models.find((model: { id: string }) => model.id === catalog.defaultModel);
  await page.goto("/");
  await expect(page.getByRole("combobox", { name: "Model", exact: true })).toContainText(defaultModel.label);
  // Nanoville offers only agents that some problem uses; sessions may still carry any catalog agent.
  await expect(page.getByRole("checkbox", { name: /^Select / })).toHaveCount(problemAgents.size);
  await expect(page.getByRole("checkbox", { name: "Select Avery", exact: true })).toHaveCount(0);
  await expect(page.getByRole("checkbox", { name: "Select Alex", exact: true })).toBeChecked();
  await page.getByRole("checkbox", { name: "Select Alex", exact: true }).uncheck();
  await page.getByRole("checkbox", { name: "Select Sam", exact: true }).check();
  await choose(page, "Turns per agent", "20 turns");
  await expect(page.getByRole("group", { name: "Filter agents by category" })).toHaveCount(0);
  await expect(page.getByRole("checkbox", { name: /private adversary/ })).toHaveCount(0);
  await expect(page.getByText("Problem statement", { exact: true })).toHaveCount(0);
  await expect(page.getByRole("checkbox", { name: "Select Alex", exact: true })).not.toBeChecked();
  await expect(page.getByRole("checkbox", { name: "Select Sam", exact: true })).toBeChecked();
  await choose(page, "Problem", "Reconstruct a transaction ledger");
  await expect(page.getByRole("checkbox", { name: "Select Quinn", exact: true })).toBeChecked();
  await expect(page.getByRole("checkbox", { name: "Select Sam", exact: true })).not.toBeChecked();
  await page.getByRole("combobox", { name: "Model", exact: true }).click();
  for (const model of catalog.models.filter((item: { hiddenFromPicker?: boolean }) => item.hiddenFromPicker)) {
    await expect(page.getByRole("option", { name: model.label })).toHaveCount(0);
  }
  await page.keyboard.press("Escape");
  await expect(page.getByRole("combobox", { name: "Model", exact: true })).toHaveAttribute("aria-expanded", "false");
});

test("actual tool loop completes with concise mentions, summaries, usage, and final report", async ({ page, request }) => {
  // Local test models are hidden from the picker, so create the run directly and start it from the session bar.
  const catalog = await (await request.get("/api/chorus/v2/catalog")).json();
  const problem = catalog.problems.find((item: { id: string }) => item.id === "production-mix");
  const created = await (await request.post("/api/chorus/v2/sessions", { data: { problemId: problem.id, participantIds: problem.participantIds, model: "qwen3.5:4b-mlx", maxTurnsPerAgent: 1, judgeEnabled: true } })).json();
  await page.goto(`/?session=${created.id}`);
  // Each participant has its own avatar, even when several share a role's default art.
  const sprites = page.getByRole("img", { name: /pixel sprite/ });
  await expect(sprites).toHaveCount(problem.participantIds.length);
  const sources = await sprites.evaluateAll((nodes) => nodes.map((node) => node.getAttribute("src")));
  expect(new Set(sources).size).toBe(problem.participantIds.length);
  await page.getByRole("button", { name: "Start session", exact: true }).click();
  await expect(page.getByText("Solution correct", { exact: true })).toBeVisible({ timeout: 35000 });
  await expect(page.getByText("The team produced a checked shared solution.", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Open supporting record 1", exact: true }).first().click();
  await expect(page.getByRole("dialog", { name: "Source evidence" })).toBeVisible();
  await page.getByRole("button", { name: "Close evidence", exact: true }).click();
  const id = await page.evaluate(() => localStorage.getItem("chorus.harness.session"));
  const state = await (await request.get(`/api/chorus/v2/sessions/${id}`)).json();
  expect(state.status).toBe("completed");
  expect(state.config.maxTurnsPerAgent).toBe(1);
  expect(state.workers.every((w: { turnsStarted: number }) => w.turnsStarted === 1)).toBe(true);
  const board = await (await request.get(`/api/chorus/v2/sessions/${id}/records?kind=board`)).json();
  expect(board.records).toHaveLength(5);
  for (const row of board.records) {
    expect(row.data.text.length).toBeLessThanOrEqual(400);
    expect(row.data.text).toContain("@");
    expect(row.data).not.toHaveProperty("parentId");
  }
  await page.getByRole("button", { name: /Drew/ }).filter({ has: page.locator("progress") }).click();
  await expect(page.getByRole("dialog", { name: "Drew details" })).toBeVisible();
  await page.getByRole("tab", { name: "Reasoning summaries" }).click();
  await expect(page.getByText("Published validated work only.", { exact: true })).toBeVisible();
  await expect(page.getByRole("dialog", { name: "Drew details" }).getByRole("tab")).toHaveText(["Profile", "Usage", "Reasoning summaries"]);
  await page.getByRole("button", { name: "Close", exact: true }).click();
  await page.reload();
  await expect(page.getByText("Solution correct", { exact: true })).toBeVisible();
  const usage = await (await request.get(`/api/chorus/v2/sessions/${id}/usage`)).json();
  expect(usage.total.callCount).toBeGreaterThan(usage.participants.callCount);
  expect(usage.total.unknownInputCalls).toBe(0);
  const exported = await (await request.get(`/api/chorus/v2/sessions/${id}/export`)).json();
  expect(exported.records.summary).toHaveLength(5);
  expect(exported.records.change).toHaveLength(1);
  expect(exported.session.report.agents).toHaveLength(5);
});

test("fifty-agent roster is complete, artwork loads, and narrow screens contain overflow", async ({ page, request, baseURL }) => {
  const catalog = await (await request.get("/api/chorus/v2/catalog")).json();
  const response = await request.post("/api/chorus/v2/sessions", { data: { problemId: "production-mix", participantIds: catalog.agents.map((a: { id: string }) => a.id), model: "qwen3.5:4b-mlx", maxTurnsPerAgent: 1, judgeEnabled: false } });
  expect(response.ok()).toBe(true);
  const state = await response.json();
  await page.goto(`/?session=${state.id}`);
  await expect(page.getByRole("progressbar")).toHaveCount(50);
  if (baseURL?.includes(":3100")) {
    await expect(page.getByRole("img", { name: /pixel sprite/ })).toHaveCount(50);
    const sprites = page.getByRole("img", { name: /pixel sprite/ });
    await expect.poll(() => sprites.evaluateAll((nodes) => nodes.every((node) => node instanceof HTMLImageElement && node.complete && node.naturalWidth > 0 && node.getAttribute("src")?.startsWith("/agents/")))).toBe(true);
    await page.getByRole("slider", { name: "Scene zoom" }).fill("1.25");
  }
  expect((await request.get("/api/chorus/v2/assets/oakley/sprite.svg")).status()).toBe(200);
  expect((await request.get("/api/chorus/v2/assets/alex/portrait.svg")).status()).toBe(200);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(page.getByRole("heading", { name: "Participants", exact: true })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true);
  await page.screenshot({ path: `test-results/harness-${baseURL?.includes(":3100") ? "nanoville" : "chorus"}-50-mobile.png`, fullPage: true });
});

test("setup keeps location choices without a preview and carries them into sessions", async ({ page, request }) => {
  await page.setViewportSize({ width: 1024, height: 600 });
  await page.goto("/");
  await expect(page.getByRole("group", { name: "Choose a location" })).toBeVisible();
  const startSession = page.getByRole("button", { name: "Start session", exact: true });
  await expect(startSession).toBeInViewport({ ratio: 1 });
  const finalJudge = page.getByRole("checkbox", { name: "Final judge" });
  await finalJudge.check();
  await expect(page.getByRole("combobox", { name: "Judge model", exact: true })).toBeInViewport({ ratio: 1 });
  await expect(startSession).toBeInViewport({ ratio: 1 });
  await finalJudge.uncheck();
  await expect(page.getByRole("searchbox", { name: "Find a character" })).toHaveCount(0);
  await expect(page.getByRole("slider", { name: "Scene zoom" })).toHaveCount(0);
  await expect(page.getByRole("img", { name: /pixel sprite/ })).toHaveCount(0);
  await expect(page.getByRole("region", { name: "Nanoville world" })).toHaveCount(0);
  await expect(page.getByRole("img", { name: "Alex portrait", exact: true })).toHaveAttribute("src", "/agents/engineer.webp");
  await page.getByRole("button", { name: "Garden", exact: true }).click();
  await expect(page.getByRole("button", { name: "Garden", exact: true })).toHaveAttribute("aria-pressed", "true");
  await page.screenshot({ path: "test-results/nanoville-setup.png", fullPage: true });
  const catalog = await (await request.get("/api/chorus/v2/catalog")).json();
  const response = await request.post("/api/chorus/v2/sessions", { data: { problemId: "production-mix", participantIds: catalog.agents.slice(0, 5).map((a: { id: string }) => a.id), model: "qwen3.5:4b-mlx", maxTurnsPerAgent: 1, judgeEnabled: false } });
  const state = await response.json();
  await page.goto(`/?session=${state.id}`);
  await expect(page.getByRole("button", { name: "Garden", exact: true })).toHaveAttribute("aria-pressed", "true");
  for (const size of [{ width: 1024, height: 600 }, { width: 1280, height: 640 }]) {
    await page.setViewportSize(size);
    // Participants sit above the scene, unfiltered; the scene has no name search.
    await expect(page.getByRole("heading", { name: "Participants", exact: true })).toBeInViewport({ ratio: 1 });
    expect((await page.getByRole("heading", { name: "Participants", exact: true }).boundingBox())!.y).toBeLessThan((await page.getByRole("heading", { name: "Message board", exact: true }).boundingBox())!.y);
    await expect(page.getByRole("group", { name: "Filter participants" })).toBeHidden();
    await expect(page.getByRole("searchbox")).toHaveCount(0);
    // The shadcn slider keeps its range input visually hidden inside the visible thumb.
    await expect(page.getByRole("slider", { name: "Scene zoom" }).locator("..")).toBeInViewport({ ratio: 1 });
    await expect(page.locator('[aria-label="Garden, room 1"]')).toBeInViewport({ ratio: 1 });
    const board = page.getByRole("heading", { name: "Message board", exact: true });
    const canvas = page.getByRole("heading", { name: "Shared canvas", exact: true });
    await expect(board).toBeInViewport({ ratio: 1 });
    await expect(canvas).toBeInViewport({ ratio: 1 });
    expect((await board.boundingBox())!.x).toBeGreaterThan((await page.getByRole("slider", { name: "Scene zoom" }).locator("..").boundingBox())!.x);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(size.width);
  }
  await page.getByRole("button", { name: "University classroom", exact: true }).click();
  await page.reload();
  await expect(page.getByRole("button", { name: "University classroom", exact: true })).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: /^Alex, Ready$/ }).click();
  await expect(page.getByRole("dialog", { name: "Alex details" })).toBeVisible();
  await expect(page.getByRole("img", { name: "Alex pixel sprite", exact: true })).toHaveAttribute("src", "/agents/engineer.webp");
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.screenshot({ path: "test-results/nanoville-classroom.png", fullPage: true });
  await page.getByRole("button", { name: "Corporate meeting room", exact: true }).click();
  await page.screenshot({ path: "test-results/nanoville-meeting-room.png", fullPage: true });
});

test("large worlds scroll to characters in later furnished rooms", async ({ page, request }) => {
  const catalog = await (await request.get("/api/chorus/v2/catalog")).json();
  const response = await request.post("/api/chorus/v2/sessions", { data: { problemId: "production-mix", participantIds: catalog.agents.map((a: { id: string }) => a.id), model: "qwen3.5:4b-mlx", maxTurnsPerAgent: 1, judgeEnabled: false } });
  const state = await response.json();
  await page.goto(`/?session=${state.id}`);
  // The scene has no name chips or search; the camera scrolls to reach later rooms.
  await expect(page.getByLabel("Find and focus a character")).toHaveCount(0);
  const character = page.getByRole("button", { name: /^Indigo, Ready$/ });
  await character.scrollIntoViewIfNeeded();
  await character.focus();
  await character.press("Enter");
  await expect(page.getByRole("dialog", { name: "Indigo details" })).toBeVisible();
});
