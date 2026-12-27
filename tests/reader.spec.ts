import { test, expect } from "@playwright/test";

const story = "/story/0b7eddca-43d8-4752-9486-c6be35519b2d";

test("sample plays locally, pauses, and opens the selected language", async ({ page }) => {
  await page.goto("/");
  const player = page.locator("audio");
  for (const [label, code] of [
    ["English", "en"],
    ["हिंदी", "hi"],
    ["मराठी", "mr"],
    ["Hinglish", "hg"],
  ]) {
    await page.getByRole("button", { name: label, exact: true }).click();
    await page.getByRole("button", { name: "Play sample" }).click();
    await expect
      .poll(() => player.evaluate((el) => (el as HTMLAudioElement).currentTime))
      .toBeGreaterThan(0);
    await expect(player).toHaveAttribute("src", "/samples/" + code + "-narrator.mp3");
    await page.getByRole("button", { name: "Pause sample" }).click();
    await expect(player).toHaveJSProperty("paused", true);
  }
  await expect(page.getByRole("link", { name: "Open chapter" })).toHaveAttribute(
    "href",
    story + "?lang=hinglish",
  );
});

test("bookmark, page turns, saved highlights, and themes survive reload", async ({ page }) => {
  await page.goto(story);
  const indicator = page.getByRole("button", { name: "Highlight line 1", exact: true });
  await indicator.click();
  await expect(indicator).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: "Bookmark line 1" }).click();
  await page.getByRole("button", { name: "Next page" }).click();
  await expect(page.getByText(/^Page 2 of/)).toBeVisible();
  await page.getByRole("button", { name: "Reader settings" }).click();
  await page.getByRole("button", { name: "Dark" }).click();
  await page.getByRole("button", { name: "Back to book" }).click();
  await page.reload();
  await expect(page.locator('[data-reader-theme="dark"]')).toBeVisible();
  await expect(page.getByText(/^Page 2 of/)).toBeVisible();
  await page.getByRole("button", { name: "Saved 2" }).click();
  await page.getByRole("button", { name: /Go to bookmark/ }).click();
  await expect(indicator).toHaveAttribute("aria-pressed", "true");
  await indicator.click();
  await page.getByRole("button", { name: "Remove bookmark" }).click();
  await expect(page.getByRole("button", { name: "Saved", exact: true })).toBeVisible();
});

test("all passages on the page remain visible with the old hide-ahead preference", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("kissa:hide-ahead", "true"));
  await page.goto(story);
  await expect(page.getByRole("article", { name: "Story manuscript" })).toHaveAttribute("aria-busy", "false");
  await expect(page.getByRole("button", { name: /upcoming lines/i })).toHaveCount(0);
  await expect(page.locator(".printed-lines .passage-text").nth(1)).toBeVisible();
});

test("shared line, asking, recall and card review", async ({ page }) => {
  await page.route("**/api/ask", (route) =>
    route.fulfill({ json: { answer: "I'm in a hurry!", contextMaxIdx: 1 } }),
  );
  await page.route("**/api/recall", (route) =>
    route.fulfill({ json: { reply: "Well remembered.", remembered: ["Alice saw a rabbit."], missed: [] } }),
  );
  await page.goto(story + "?line=2");
  await expect(page.getByText(/^Line 2 of/)).toBeVisible();
  await page.getByRole("button", { name: /^Ask/ }).click();
  const sheet = page.getByRole("dialog");
  await sheet.getByRole("textbox").fill("Why are you here?");
  await sheet.getByRole("button", { name: "Send" }).click();
  await expect(sheet.getByText("I'm in a hurry!")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(sheet).toBeHidden();
  await page.getByRole("button", { name: "Start chapter recall" }).click();
  for (const action of ["Next question", "Save Memory Card"]) {
    await sheet.getByRole("textbox").fill("Alice saw a rabbit.");
    await sheet.getByRole("button", { name: "Send" }).click();
    await sheet.getByRole("button", { name: action }).click();
  }
  await page.goto("/cards");
  await expect(page.getByText("Alice saw a rabbit.").first()).toBeVisible();
  await page.getByRole("button", { name: "Got it" }).click();
  await expect(page.getByText(/1d stage/).first()).toBeVisible();
});

test("library search recovers from zero results and opens the reader", async ({ page }) => {
  await page.goto("/listen");
  const input = page.getByRole("searchbox");
  await input.fill("zzzmissing");
  await page.getByRole("button", { name: "Clear search and filters" }).click();
  await input.fill("Carroll");
  await page.locator('a[href^="/story/"]').first().click();
  await expect(page.getByRole("button", { name: "Play story" })).toBeVisible();
});

test("source switching keeps drafts separate and validates before creating", async ({ page }) => {
  await page.goto("/create");
  await page.getByRole("button", { name: "Paste text" }).click();
  const draft = page.getByLabel("Book or chapter text");
  await draft.fill("Too short");
  const submit = page.getByRole("button", { name: "Create audiobook", exact: true });
  await expect(submit).toBeDisabled();
  const value = "Alice was beginning to get very tired of sitting by her sister on the bank. ".repeat(2);
  await draft.fill(value);
  await page.getByRole("button", { name: "Sample", exact: true }).click();
  await expect(submit).toHaveCount(0);
  await page.getByRole("button", { name: "Paste text" }).click();
  await expect(draft).toHaveValue(value);
  await page.route("**/api/ingest", (route) =>
    route.fulfill({ status: 503, json: { error: "Please retry later." } }),
  );
  await submit.click();
  await expect(page.getByText("Please retry later.")).toBeVisible();
  await expect(draft).toHaveValue(value);
});

test("switching language keeps the same line and uses that language for recall", async ({ page }) => {
  const { story: book } = await (await page.request.get("/api/stories/" + story.split("/").pop())).json();
  await page.route("**/api/translate-story", (route) =>
    route.fulfill({
      json: {
        segments: (route.request().postDataJSON().scope === "questions"
          ? book.recallQuestions
          : book.segments
        ).map(({ id }: { id: string }, index: number) => ({ id, text: "हिंदी " + (index + 1) })),
      },
    }),
  );
  await page.route("**/api/recall", (route) =>
    route.fulfill({ json: { reply: "ठीक है", remembered: [], missed: [] } }),
  );
  await page.goto(story + "?line=2");
  await expect(page.getByText(/^Line 2 of/)).toBeVisible();
  await page.getByRole("button", { name: /Listening language/ }).click();
  await page.getByRole("button", { name: /हिंदी/ }).click();
  await expect(page.locator(".passage-text[aria-current=true]")).toContainText("हिंदी 2");
  await page.getByRole("button", { name: "Start chapter recall" }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByText("हिंदी 1")).toBeVisible();
  await dialog.getByRole("textbox").fill("उत्तर");
  const request = page.waitForRequest("**/api/recall");
  await dialog.getByRole("button", { name: "Send" }).click();
  expect((await request).postData()).toMatch(/name="language"\s+hi-IN/);
});

test("sample PDF can be edited and generated in the chosen language", async ({ page }) => {
  const sample = "Alice sat by her sister on the bank. ".repeat(5);
  await page.route("**/api/scan", (route) => route.fulfill({ json: { text: sample } }));
  await page.route("**/api/ingest", (route) =>
    route.fulfill({
      json: {
        storyId: story.split("/").pop(),
        title: "Alice",
        language: "en-IN",
        segmentCount: 10,
        characterNames: ["Alice"],
      },
    }),
  );
  await page.goto("/create");
  await page.getByRole("button", { name: "Sample", exact: true }).click();
  await page.getByRole("button", { name: "Extract text" }).click();
  await page.getByLabel(/Extracted text/).fill(sample + "Edited.");
  await page.getByRole("button", { name: /मराठी/ }).click();
  const request = page.waitForRequest("**/api/ingest");
  await page.getByRole("button", { name: "Create audiobook", exact: true }).click();
  expect((await request).postDataJSON()).toMatchObject({ language: "mr-IN", text: sample + "Edited." });
  await expect(page).toHaveURL(story);
});

test("the paper folds in both directions while the player and bookmark stay in place", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto(story);
  const ribbon = page.locator(".open-volume .book-ribbon");
  await expect(ribbon).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  const before = await ribbon.boundingBox();
  const layer = page.locator(".turn-layer");
  for (const direction of ["Next", "Previous"]) {
    await page.getByRole("button", { name: direction + " page" }).click();
    await expect(layer.locator(".leaf-back")).toHaveCount(1);
    await expect(layer).toHaveAttribute("aria-hidden", "true");
    await expect(layer.locator("[id]")).toHaveCount(0);
    await expect(layer).toBeEmpty();
    expect(await ribbon.boundingBox()).toEqual(before);
    await expect(page.getByRole("button", { name: "Play story" })).toBeInViewport();
  }
  await expect(page.getByText(/^Page 1 of/)).toBeVisible();
});

test("page controls stay above audio at short heights and the shared line does not reset progress", async ({
  page,
}) => {
  const width = page.viewportSize()!.width;
  await page.setViewportSize({ width, height: width < 500 ? 667 : 720 });
  await page.goto(story + "?line=2");
  await expect(page.getByText(/^Line 2 of/)).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  const next = page.getByRole("button", { name: "Next page" });
  const dock = page.locator(".player-dock");
  const counter = page.locator(".page-navigation [aria-live]");
  const currentPage = Number((await counter.innerText()).split(" ")[1]);
  await next.focus();
  await page.keyboard.press("PageDown");
  await expect(counter).toContainText("Page " + (currentPage + 1) + " of");
  await expect(page.locator(".turn-layer")).toBeEmpty();
  const button = await next.boundingBox();
  expect(button!.height + button!.y).toBeLessThanOrEqual((await dock.boundingBox())!.y);
  const line = await page.locator(".player-meta span").innerText();
  await page.reload();
  await expect(page.locator(".player-meta span")).toHaveText(line);
  await page.keyboard.press("PageUp");
  await expect(counter).toContainText("Page " + currentPage + " of");
});

test("turning while listening keeps narration playing and back navigation pauses it", async ({ page }) => {
  await page.route("**/audio/*.mp3", (route) =>
    route.fulfill({ path: "public/samples/en-narrator.mp3", contentType: "audio/mpeg" }),
  );
  await page.goto(story);
  const play = page.getByRole("button", { name: "Play story" });
  await play.click();
  const sweep = page.locator('.paper-stack > .paper-face .ink-stroke[data-active="true"]');
  await expect(sweep).toBeVisible();
  await page.getByRole("button", { name: "Next page" }).click();
  await expect(page.getByText(/^Page 2 of/)).toBeVisible();
  await expect(sweep).toBeVisible();
  await page.getByRole("link", { name: "Back to library" }).click();
  await expect(page.getByRole("searchbox")).toBeVisible();
  await page.goBack();
  await expect(play).toBeVisible();
  await expect(sweep).toHaveCount(0);
});

test("a selected phrase stays highlighted after changing text size and returning in E-ink", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto(story);
  const current = page.locator(".paper-stack > .paper-face .passage-text[aria-current=true]");
  await expect(current).toContainText("Alice was beginning");
  await page.evaluate(() => document.fonts.ready);
  await current.evaluate((element) => {
    const text = element.querySelector(".ink-stroke")!.firstChild!;
    const range = document.createRange();
    range.setStart(text, 6);
    range.setEnd(text, 19);
    window.getSelection()!.removeAllRanges();
    window.getSelection()!.addRange(range);
  });
  const highlighter = page.getByRole("button", { name: "Highlight line 1", exact: true });
  if (await page.evaluate(() => navigator.maxTouchPoints > 0)) await highlighter.tap();
  else await highlighter.click();
  await expect(current.locator(".saved-ink")).toHaveText("was beginning");
  await page.getByRole("button", { name: "Reader settings" }).click();
  await page.getByRole("button", { name: "E-ink" }).click();
  await page.getByLabel("Larger text").check();
  await page.getByRole("button", { name: "Back to book" }).click();
  await page.getByRole("button", { name: "Next page" }).click();
  await expect(page.getByText(/^Page 2 of/)).toBeVisible();
  await expect(page.locator(".turn-layer")).toBeEmpty();
  await page.getByRole("button", { name: "Previous page" }).click();
  await expect(current.locator(".saved-ink")).toHaveText("was beginning");
});

test("hear both casts, direct one line, and keep that choice across visits", async ({ page }) => {
  const { story: book } = await (await page.request.get("/api/stories/" + story.split("/").pop())).json();
  const line = book.segments[3];
  expect(line.direction).toBe("urgent");
  expect(line.expressiveUrl).toMatch(/^\/audio\/.+\.mp3$/);
  expect(line.audioUrl).not.toBe(line.expressiveUrl);

  const calls: { segmentId: string; delivery: string }[] = [];
  await page.route("**/api/tts", (route) => {
    calls.push(route.request().postDataJSON());
    return route.fulfill({ json: { audioUrl: "/samples/en-rabbit.mp3" } });
  });
  await page.route(line.audioUrl, (route) =>
    route.fulfill({ path: "public/samples/en-narrator.mp3", contentType: "audio/mpeg" }),
  );
  await page.goto(story + "?line=4");
  const open = page.getByRole("button", { name: "Reader settings" });
  const panel = page.getByRole("region", { name: "Performance" });
  const delivery = panel.getByRole("combobox", { name: "Delivery for this line" });
  const play = panel.getByRole("button", { name: "Preview line" });
  const stop = panel.getByRole("button", { name: "Stop preview" });
  await open.click();
  await expect(panel.getByRole("button", { name: "Expressive" })).toHaveAttribute("aria-pressed", "true");
  await expect(panel).toContainText("Oh dear!");
  await expect(delivery.locator("option:checked")).toContainText("urgent");
  await expect(page.locator("#voice-rabbit")).toHaveValue("deven_en_conversation");
  const expressiveRequest = page.waitForRequest("**" + line.expressiveUrl);
  await play.click();
  await expressiveRequest;
  await expect(stop).toBeVisible();
  await panel.getByRole("button", { name: "Original" }).click();
  await expect(stop).toBeHidden();
  await expect(delivery).toBeHidden();
  await expect(page.locator("#voice-rabbit")).toHaveValue("rustom_en_suspense");
  const originalRequest = page.waitForRequest(line.audioUrl);
  await play.click();
  await originalRequest;
  await expect(stop).toBeVisible();
  expect(calls).toHaveLength(0);

  await panel.getByRole("button", { name: "Expressive" }).click();
  await delivery.selectOption("tense");
  await play.click();
  await expect(stop).toBeVisible();
  expect(calls).toEqual([{ segmentId: line.id, delivery: "tense" }]);
  await stop.click();
  await page.getByRole("button", { name: "Back to book" }).click();
  await page.getByRole("button", { name: "Play story" }).click();
  await expect(page.getByRole("button", { name: "Pause story" })).toBeVisible();
  await open.click();
  expect(calls).toHaveLength(1);
  await page.reload();
  await open.click();
  await expect(delivery).toHaveValue("tense");
  await page.getByRole("button", { name: "Reset", exact: true }).click();
  await expect(delivery).toHaveValue("");
  await expect(panel.locator("option:checked")).toContainText("urgent");
});

test("the bundled Hindi scene uses the directed take without a live generation", async ({ request }) => {
  const result = await request.get("/api/stories/6c6a48ac-2030-47ca-b226-d3e257f64992");
  const { story: book } = await result.json();
  const line = book.segments[9];
  expect(line.direction).toBe("tender");
  const response = await request.post("/api/tts", {
    data: { segmentId: line.id, delivery: line.direction },
  });
  expect(await response.json()).toMatchObject({ audioUrl: line.expressiveUrl, cacheHit: true });
  const invalid = await request.post("/api/tts", { data: { segmentId: line.id, delivery: "made-up" } });
  expect(invalid.status()).toBe(400);
});

test("a failed reading can resume on the original line without losing its direction", async ({ page }) => {
  const { story: book } = await (await page.request.get("/api/stories/" + story.split("/").pop())).json();
  const line = book.segments[3];
  let attempted = 0;
  await page.route("**/api/tts", (route) => {
    attempted++;
    return route.fulfill({ status: 503, json: { error: "Live audio is paused." } });
  });
  await page.route(line.audioUrl, (route) =>
    route.fulfill({ path: "public/samples/en-rabbit.mp3", contentType: "audio/mpeg" }),
  );
  await page.goto(story + "?line=4");
  const settings = page.getByRole("button", { name: "Reader settings" });
  const dialog = page.getByRole("dialog");
  const delivery = dialog.getByRole("combobox", { name: "Delivery for this line" });
  await settings.click();
  await delivery.selectOption("tense");
  await dialog.getByRole("button", { name: "Back to book" }).click();
  await page.getByRole("button", { name: "Play story" }).click();
  const error = page.locator(".player-dock").getByRole("alert");
  await expect(error).toHaveText("Live audio is paused.");
  const recording = page.waitForRequest(line.audioUrl);
  await page.getByRole("button", { name: "Play original", exact: true }).click();
  await recording;
  await expect(page.getByRole("button", { name: "Pause story" })).toBeVisible();
  await expect(page.getByText(/^Line 4 of/)).toBeVisible();
  await expect(error).toHaveCount(0);
  await settings.click();
  await expect(dialog.getByRole("button", { name: "Original" })).toHaveAttribute("aria-pressed", "true");
  await dialog.getByRole("button", { name: "Expressive" }).click();
  await expect(delivery).toHaveValue("tense");
  expect(attempted).toBe(1);
});
