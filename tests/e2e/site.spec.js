import { test, expect } from "@playwright/test";

const corePages = [
  ["Home", "index.html"],
  ["AI Tools", "tools.html"],
  ["Voices", "voices.html"],
  ["Studio", "studio.html"],
  ["Pricing", "pricing.html"],
  ["Text to Speech", "tts.html"],
  ["Voice Changer", "changer.html"]
];

test("core website pages load with a visible heading", async ({ page }) => {
  const pageErrors = [];
  page.on("pageerror", error => pageErrors.push(error.message));

  for (const [name, path] of corePages) {
    const response = await page.goto(path);
    expect(response, name + " returned no document response").not.toBeNull();
    expect(response.status(), name + " HTTP status").toBe(200);
    await expect(page.locator("h1").first(), name + " heading").toBeVisible();
    expect(pageErrors, name + " JavaScript runtime errors").toEqual([]);
  }
});

test("home navigation links open the correct sections", async ({ page }) => {
  await page.goto("index.html");
  const nav = page.locator('nav[aria-label="Main navigation"]');
  for (const [label, path] of corePages.slice(0, 5)) {
    await nav.getByRole("link", { name: label, exact: true }).click();
    await expect(page).toHaveURL(new RegExp(path.replace(".", "\\.") + "$"));
    await expect(page.locator("h1").first()).toBeVisible();
    await page.goto("index.html");
  }
});

test("all local links on the home page resolve", async ({ page, request }) => {
  await page.goto("index.html");
  const hrefs = await page.locator("a[href]").evaluateAll(links =>
    [...new Set(links.map(link => link.getAttribute("href")))]
  );
  const broken = [];

  for (const href of hrefs) {
    if (!href || href.startsWith("#") || /^(https?:|mailto:|tel:|javascript:)/i.test(href)) continue;
    const target = new URL(href, page.url());
    if (target.origin !== new URL(page.url()).origin) continue;
    const response = await request.get(target.href);
    if (!response.ok()) broken.push(href + " -> HTTP " + response.status());
  }

  expect(broken, "Broken local links found on home page").toEqual([]);
});

test("home generator validates empty input without navigating away", async ({ page }) => {
  await page.goto("index.html");
  await page.locator("#home-generate").click();
  await expect(page.locator("#home-script")).toBeFocused();
  await expect(page).toHaveURL(/index\.html$/);
});

test("voice library language tabs switch their selected state", async ({ page }) => {
  await page.goto("voices.html");
  const hindi = page.locator("#hindiSection");
  const english = page.locator("#englishSection");
  const gujarati = page.locator("#gujaratiSection");

  await expect(hindi).toHaveAttribute("aria-pressed", "true");
  await english.click();
  await expect(english).toHaveAttribute("aria-pressed", "true");
  await expect(hindi).toHaveAttribute("aria-pressed", "false");
  await gujarati.click();
  await expect(gujarati).toHaveAttribute("aria-pressed", "true");
});

test("text-to-speech character counter follows typed input", async ({ page }) => {
  await page.goto("tts.html");
  const text = page.locator("#ttsText");
  await text.fill("Namaste VoiceCraft");
  await expect(page.locator("#ttsChars")).toHaveText("18");
});
