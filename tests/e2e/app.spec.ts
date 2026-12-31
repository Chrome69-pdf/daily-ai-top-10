import { expect, test } from "@playwright/test";
import { cp, mkdir, rm, stat } from "node:fs/promises";
import path from "node:path";
import { LocalFileStorageAdapter } from "@/lib/storage/index";
import { publishEdition } from "@/lib/storage/editions";
import type { Article, ArticleCategory } from "@/types/article";
import type { EditionRecord } from "@/types/edition";

const STORAGE_DIR = path.resolve(process.cwd(), ".local-storage");
const BACKUP_DIR = path.resolve(process.cwd(), ".local-storage-e2e-backup");

function buildSampleArticles(): Article[] {
  const specs: Array<{ publisher: string; category: ArticleCategory; headline: string; tags: string[] }> = [
    {
      publisher: "OpenAI News",
      category: "Models",
      headline: "OpenAI Introduces Next-Gen Reasoning Architecture",
      tags: ["LLMs", "Safety"],
    },
    {
      publisher: "Google AI Blog",
      category: "Research",
      headline: "DeepMind Advances Long-Horizon Protein Simulation",
      tags: ["Research", "Multimodal"],
    },
    {
      publisher: "MIT Technology Review",
      category: "Policy",
      headline: "Global Regulators Publish Foundation Model Audit Standards",
      tags: ["Regulation", "Safety"],
    },
    {
      publisher: "TechCrunch AI",
      category: "Startups",
      headline: "Inference Infrastructure Startup Raises $65M Series B",
      tags: ["Funding", "Chips & Infra"],
    },
    {
      publisher: "The Verge AI",
      category: "Tools",
      headline: "Open-Source Agent SDK Adds Native Local Sandboxing",
      tags: ["Agents", "Open Source"],
    },
    {
      publisher: "OpenAI News",
      category: "Robotics",
      headline: "Embodied Manipulation Dataset Doubles Warehouse Accuracy",
      tags: ["Robotics"],
    },
    {
      publisher: "Google AI Blog",
      category: "Tools",
      headline: "Developer CLI Ships Structured Output Evaluation Suite",
      tags: ["Agents"],
    },
    {
      publisher: "MIT Technology Review",
      category: "Research",
      headline: "Sparse Attention Cuts Long-Context Memory Overhead by 45%",
      tags: ["LLMs", "Research"],
    },
    {
      publisher: "TechCrunch AI",
      category: "Industry",
      headline: "Enterprise AI Adoption Survey Highlights Governance Gaps",
      tags: ["Regulation"],
    },
    {
      publisher: "The Verge AI",
      category: "Models",
      headline: "Multimodal Edge Weights Run Smoothly on Laptop NPUs",
      tags: ["Open Source", "Multimodal"],
    },
  ];

  return specs.map((spec, idx) => {
    const rank = idx + 1;
    const id = `e2e00000000${rank}`.slice(-12);
    const slug = `e2e-story-${rank}-${id.slice(0, 8)}`;
    const score = 95 - idx * 3;
    const isExtractive = rank === 10;
    return {
      id,
      slug,
      rank,
      headline: spec.headline,
      originalUrl: `https://example.com/ai/story-${rank}`,
      publisher: spec.publisher,
      publishedAt: "2026-12-27T07:00:00.000Z",
      summary: `${spec.headline} — structured briefing summary for automated E2E verification.`,
      whyItMatters: isExtractive
        ? undefined
        : "Demonstrates measurable progress across production AI systems.",
      keyTakeaways: isExtractive
        ? []
        : [
            "Verified deterministic takeaway one.",
            "Verified deterministic takeaway two.",
          ],
      category: spec.category,
      tags: spec.tags,
      score,
      rankingBreakdown: {
        industryImpact: score,
        technicalSignificance: score - 2,
        sourceCredibility: 88,
        recency: 96,
        broaderInterest: 80,
        totalScore: score,
        weights: {
          industryImpact: 0.3,
          technicalSignificance: 0.25,
          sourceCredibility: 0.2,
          recency: 0.15,
          broaderInterest: 0.1,
        },
        diversityPenalty: 0,
        clusterBoost: rank === 1 ? 8 : 0,
        explanation: `Scored ${score}/100 across weighted impact and credibility signals.`,
      },
      rankingExplanation: `Scored ${score}/100 across weighted impact and credibility signals.`,
      generation: isExtractive ? "extractive" : "ai",
      clusterSize: rank === 1 ? 3 : 1,
      relatedSources:
        rank === 1
          ? [
              {
                name: "TechCrunch AI",
                url: "https://techcrunch.com/e2e-corroboration",
                publishedAt: "2026-12-27T07:30:00.000Z",
              },
            ]
          : [],
      editionDate: "2026-12-27",
    };
  });
}

let hadExistingStorage = false;

test.beforeAll(async () => {
  try {
    await stat(STORAGE_DIR);
    hadExistingStorage = true;
    await rm(BACKUP_DIR, { recursive: true, force: true });
    await cp(STORAGE_DIR, BACKUP_DIR, { recursive: true });
  } catch {
    hadExistingStorage = false;
  }

  await rm(STORAGE_DIR, { recursive: true, force: true });
  await mkdir(STORAGE_DIR, { recursive: true });

  const articles = buildSampleArticles();
  const record: EditionRecord = {
    date: "2026-12-27",
    generatedAt: new Date().toISOString(),
    status: "success",
    editorialIntro: "IST edition for 2026-12-27 covering Models, Research, Policy.",
    articles,
    sourceSummary: {
      totalSources: 5,
      activeSources: 5,
      candidatesEvaluated: 24,
      aiGeneratedCount: 10,
      extractiveCount: 0,
    },
    sourceStatistics: {
      totalFeeds: 5,
      succeededFeeds: 5,
      failedFeeds: 0,
      totalFetched: 42,
      afterFilter: 28,
      afterDedup: 24,
      feeds: [],
    },
    generationMetadata: {
      runId: "2026-12-27-e2eseed",
      durationMs: 2500,
      aiProvider: "mock",
      aiModel: "mock-model",
      aiSuccessCount: 10,
      extractiveFallbackCount: 0,
      recencyWindowHours: 36,
      schemaVersion: 2,
    },
  };

  await publishEdition(record, {}, new LocalFileStorageAdapter(STORAGE_DIR));
});

test.afterAll(async () => {
  await rm(STORAGE_DIR, { recursive: true, force: true });
  if (hadExistingStorage) {
    await cp(BACKUP_DIR, STORAGE_DIR, { recursive: true });
    await rm(BACKUP_DIR, { recursive: true, force: true });
  }
});

test.describe("Daily AI Top 10 E2E", () => {
  test("homepage renders featured story, search, category filtering, and breakdown", async ({ page }) => {
    if (process.env.CAPTURE_SCREENSHOTS === "1") {
      await page.emulateMedia({ colorScheme: "dark" });
      await page.setViewportSize({ width: 1440, height: 900 });
    }
    await page.goto("/");

    const heroRegion = page.getByRole("region", { name: "Today's AI Briefing" });
    await expect(page.getByRole("heading", { name: /Today's AI Briefing/i })).toBeVisible();
    await expect(heroRegion.getByText("#1 Lead Story")).toBeVisible();
    await expect(
      heroRegion.getByRole("heading", { name: "OpenAI Introduces Next-Gen Reasoning Architecture" })
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { name: /AI Companies & Models/i })
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { name: /Trending AI Topics/i })
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { name: /Edition History|Previous Editions/i })
    ).toBeVisible();

    if (process.env.CAPTURE_SCREENSHOTS === "1") {
      await page.screenshot({ path: "docs/screenshots/home-desktop.png" });
    }

    // Category filtering updates list & URL
    const categoryGroup = page.getByRole("group", { name: "Filter stories by category" });
    await categoryGroup.getByRole("button", { name: /^Policy/i }).click();
    await expect(page).toHaveURL(/category=Policy/);
    await expect(
      page.getByRole("heading", {
        name: "Global Regulators Publish Foundation Model Audit Standards",
      })
    ).toBeVisible();

    // Search filters across stories
    await categoryGroup.getByRole("button", { name: "All" }).click();
    const searchInput = page.getByLabel("Search AI stories");
    await searchInput.fill("Protein");
    await expect(page).toHaveURL(/q=Protein/);
    await expect(
      page.getByRole("heading", {
        name: "DeepMind Advances Long-Horizon Protein Simulation",
      })
    ).toBeVisible();
  });

  test("navigates to article detail page and archive page", async ({ page }) => {
    if (process.env.CAPTURE_SCREENSHOTS === "1") {
      await page.emulateMedia({ colorScheme: "dark" });
      await page.setViewportSize({ width: 1440, height: 900 });
    }
    await page.goto("/");
    const heroRegion = page.getByRole("region", { name: "Today's AI Briefing" });
    await heroRegion.getByRole("link", { name: "OpenAI Introduces Next-Gen Reasoning Architecture" }).click();

    await expect(page).toHaveURL(/\/article\/e2e-story-1-/);
    await expect(page.getByText("Key takeaways")).toBeVisible();
    await expect(page.getByText("Industry impact")).toBeVisible();

    if (process.env.CAPTURE_SCREENSHOTS === "1") {
      await page.screenshot({ path: "docs/screenshots/article-detail.png" });
    }

    await page.getByRole("link", { name: "Archive" }).first().click();
    await expect(page).toHaveURL(/\/archive/);
    await expect(page.getByRole("heading", { name: /Edition Archive/i })).toBeVisible();
    await expect(page.getByText("2026-12-27 (IST)")).toBeVisible();

    if (process.env.CAPTURE_SCREENSHOTS === "1") {
      await page.screenshot({ path: "docs/screenshots/archive-desktop.png" });
    }
  });

  test("mobile navigation menu works without horizontal overflow", async ({ page }) => {
    if (process.env.CAPTURE_SCREENSHOTS === "1") {
      await page.emulateMedia({ colorScheme: "dark" });
    }
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/");

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth
    );
    expect(overflow).toBe(false);

    if (process.env.CAPTURE_SCREENSHOTS === "1") {
      await page.screenshot({ path: "docs/screenshots/home-mobile.png" });
    }

    const menuButton = page.getByRole("button", { name: /Open navigation menu/i });
    await menuButton.click();
    await expect(page.locator("#mobile-primary-menu")).toBeVisible();
    await page.locator("#mobile-primary-menu").getByRole("link", { name: "Archive" }).click();
    await expect(page).toHaveURL(/\/archive/);
  });

  test("serves SEO pages, RSS/JSON feeds, manifest, security headers, ShareBar, and true HTTP 404s", async ({
    page,
    request,
  }) => {
    // 1. Unknown article, edition, and top-level routes must return true HTTP 404
    const missingArticleRes = await request.get("/article/does-not-exist-slug-999");
    expect(missingArticleRes.status()).toBe(404);

    const missingEditionRes = await request.get("/edition/1999-01-01");
    expect(missingEditionRes.status()).toBe(404);

    const missingTopLevelRes = await request.get("/nonexistent-route-999");
    expect(missingTopLevelRes.status()).toBe(404);

    // 2. RSS 2.0 & JSON Feed 1.1 & Web App Manifest validation
    const feedRes = await request.get("/feed.xml");
    expect(feedRes.status()).toBe(200);
    expect(feedRes.headers()["content-type"]).toContain("application/rss+xml");
    const feedXml = await feedRes.text();
    expect(feedXml).toContain('<rss version="2.0"');
    expect(feedXml).toContain("<channel>");
    expect(feedXml).toContain("e2e-story-1-");
    expect(feedXml).toContain('<guid isPermaLink="true">');

    const jsonFeedRes = await request.get("/feed.json");
    expect(jsonFeedRes.status()).toBe(200);
    expect(jsonFeedRes.headers()["content-type"]).toContain("application/feed+json");
    const jsonFeed = (await jsonFeedRes.json()) as { version: string; items: unknown[] };
    expect(jsonFeed.version).toBe("https://jsonfeed.org/version/1.1");
    expect(jsonFeed.items.length).toBeGreaterThan(0);

    const manifestRes = await request.get("/manifest.webmanifest");
    expect(manifestRes.status()).toBe(200);
    const manifest = (await manifestRes.json()) as { name: string; start_url: string };
    expect(manifest.name).toBe("Daily AI Top 10");
    expect(manifest.start_url).toBe("/");

    // 2b. API security headers
    const healthRes = await request.get("/api/health");
    expect(healthRes.status()).toBe(200);
    expect(healthRes.headers()["cache-control"]).toContain("no-store");
    expect(healthRes.headers()["x-content-type-options"]).toBe("nosniff");

    const editionsRes = await request.get("/api/editions");
    expect(editionsRes.status()).toBe(200);
    expect(editionsRes.headers()["x-content-type-options"]).toBe("nosniff");

    const articles = buildSampleArticles();
    const aiSlug = articles[0].slug;
    const extractiveSlug = articles[9].slug;

    // 3. Sitemap includes public routes & AI articles, excludes extractive articles
    const sitemapRes = await request.get("/sitemap.xml");
    expect(sitemapRes.status()).toBe(200);
    const sitemapXml = await sitemapRes.text();
    expect(sitemapXml).toContain("/about</loc>");
    expect(sitemapXml).toContain("/methodology</loc>");
    expect(sitemapXml).toContain("/edition/2026-12-27</loc>");
    expect(sitemapXml).toContain(`/article/${aiSlug}</loc>`);
    expect(sitemapXml).not.toContain(extractiveSlug);

    // 4. Robots.txt directives
    const robotsRes = await request.get("/robots.txt");
    expect(robotsRes.status()).toBe(200);
    const robotsTxt = await robotsRes.text();
    expect(robotsTxt).toContain("Disallow: /api/");
    expect(robotsTxt).toContain("Allow: /feed.xml");
    expect(robotsTxt).toContain("Allow: /feed.json");
    expect(robotsTxt).toContain("Allow: /manifest.webmanifest");
    expect(robotsTxt).toContain("Sitemap:");

    // 5. Article robots meta, JSON-LD semantics & ShareBar (AI indexable vs extractive noindex)
    await page.goto(`/article/${aiSlug}`);
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /index,\s*follow/);
    const jsonLdText = await page.locator('script[type="application/ld+json"]').textContent();
    expect(jsonLdText).toContain('"WebPage"');
    expect(jsonLdText).toContain('"isBasedOn"');
    expect(jsonLdText).not.toContain('"NewsArticle"');
    const articleShareRegion = page.getByRole("region", { name: "Share and cite" });
    await expect(articleShareRegion).toBeVisible();
    await expect(articleShareRegion.getByRole("button", { name: "Copy link" })).toBeVisible();
    await expect(articleShareRegion.getByRole("button", { name: "Copy Markdown" })).toBeVisible();
    await expect(articleShareRegion.getByRole("link", { name: "Hacker News" })).toBeVisible();

    await page.goto(`/article/${extractiveSlug}`);
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
      "content",
      /noindex,\s*follow/
    );
    await expect(page.getByRole("region", { name: "Share and cite" })).toBeVisible();

    // 6. Branded 404 UI check
    await page.goto("/nonexistent-route-999");
    const mainNotFound = page.locator("#main-content");
    await expect(mainNotFound.getByText("404 · Page Not Found")).toBeVisible();
    await expect(
      mainNotFound.getByRole("link", { name: /Back to Today's Top 10/i })
    ).toBeVisible();
    await expect(mainNotFound.getByRole("link", { name: "Edition Archive" })).toBeVisible();
    await expect(mainNotFound.getByRole("link", { name: "Methodology" })).toBeVisible();
    await expect(mainNotFound.getByRole("link", { name: "About" })).toBeVisible();

    // 7. About, Methodology, and Edition permalink pages render cleanly
    if (process.env.CAPTURE_SCREENSHOTS === "1") {
      await page.emulateMedia({ colorScheme: "dark" });
      await page.setViewportSize({ width: 1440, height: 900 });
    }

    await page.goto("/about");
    await expect(page.getByRole("heading", { name: /About Daily AI Top 10/i })).toBeVisible();
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", /\/about$/);

    await page.goto("/methodology");
    await expect(
      page.getByRole("heading", { name: /Ranking & Curation Methodology/i })
    ).toBeVisible();
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", /\/methodology$/);
    if (process.env.CAPTURE_SCREENSHOTS === "1") {
      await page.screenshot({ path: "docs/screenshots/methodology-desktop.png" });
    }

    await page.goto("/edition/2026-12-27");
    await expect(page.getByRole("heading", { name: /AI Briefing/i })).toBeVisible();
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
      "href",
      /\/edition\/2026-12-27$/
    );
    await expect(page.getByRole("region", { name: "Share and cite" })).toBeVisible();
    if (process.env.CAPTURE_SCREENSHOTS === "1") {
      await page.screenshot({ path: "docs/screenshots/edition-desktop.png" });
    }
  });

  test("zero horizontal overflow across viewports and single-line header", async ({ page }) => {
    const viewports = [
      { width: 320, height: 568 },
      { width: 360, height: 800 },
      { width: 375, height: 667 },
      { width: 390, height: 844 },
      { width: 412, height: 915 },
      { width: 768, height: 1024 },
      { width: 1280, height: 720 },
    ];
    const headerCheckWidths = new Set([320, 375, 768, 1280]);
    const aiSlug = buildSampleArticles()[0].slug;
    const routes = ["/", "/archive", "/about", "/methodology", `/article/${aiSlug}`];

    for (const route of routes) {
      await page.goto(route);
      for (const vp of viewports) {
        await page.setViewportSize(vp);
        await page.evaluate(
          () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))
        );

        const metrics = await page.evaluate(() => {
          const header = document.querySelector("header");
          return {
            scrollWidth: document.documentElement.scrollWidth,
            clientWidth: document.documentElement.clientWidth,
            headerHeight: header ? Math.round(header.getBoundingClientRect().height) : 0,
          };
        });

        expect(
          metrics.scrollWidth,
          `Horizontal overflow on ${route} at ${vp.width}x${vp.height}`
        ).toBeLessThanOrEqual(metrics.clientWidth);

        if (headerCheckWidths.has(vp.width)) {
          expect(
            metrics.headerHeight,
            `Header wrapped (> 72px) on ${route} at ${vp.width}px`
          ).toBeLessThanOrEqual(72);
        }
      }
    }
  });

  test("mobile inputs prevent iOS auto-zoom, PWA/viewport meta and icons are valid", async ({
    page,
    request,
  }) => {
    await page.setViewportSize({ width: 375, height: 667 });

    for (const route of ["/", "/archive"]) {
      await page.goto(route);
      const fontSizes = await page.evaluate(() => {
        const controls = Array.from(document.querySelectorAll("input, select"));
        return controls
          .filter((el) => {
            const rect = el.getBoundingClientRect();
            return rect.width > 0 && rect.height > 0;
          })
          .map((el) => ({
            tag: el.tagName.toLowerCase(),
            name: el.getAttribute("name") || el.getAttribute("id") || el.getAttribute("type") || "",
            fontSize: parseFloat(getComputedStyle(el).fontSize),
          }));
      });

      expect(fontSizes.length, `Expected inputs/selects on ${route}`).toBeGreaterThan(0);
      for (const control of fontSizes) {
        expect(
          control.fontSize,
          `Control ${control.tag}[${control.name}] on ${route} has font-size ${control.fontSize}px < 16px`
        ).toBeGreaterThanOrEqual(16);
      }
    }

    // Viewport & theme-color meta tags
    await page.goto("/");
    await expect(page.locator('meta[name="viewport"]')).toHaveAttribute(
      "content",
      /viewport-fit=cover/
    );
    const themeColorCount = await page.locator('meta[name="theme-color"]').count();
    expect(themeColorCount).toBeGreaterThan(0);

    // Manifest PNG icons (192x192 & 512x512) and /apple-icon
    const manifestRes = await request.get("/manifest.webmanifest");
    expect(manifestRes.status()).toBe(200);
    const manifest = (await manifestRes.json()) as {
      icons?: Array<{ src: string; sizes?: string; type?: string }>;
    };
    const icons = manifest.icons ?? [];
    const icon192 = icons.find(
      (i) => i.sizes?.includes("192x192") && i.type === "image/png"
    );
    const icon512 = icons.find(
      (i) => i.sizes?.includes("512x512") && i.type === "image/png"
    );
    expect(icon192, "Manifest must declare a 192x192 PNG icon").toBeTruthy();
    expect(icon512, "Manifest must declare a 512x512 PNG icon").toBeTruthy();

    for (const iconUrl of [icon192!.src, icon512!.src, "/apple-icon"]) {
      const iconRes = await request.get(iconUrl);
      expect(iconRes.status(), `Expected 200 for ${iconUrl}`).toBe(200);
      expect(iconRes.headers()["content-type"], `Expected image/png for ${iconUrl}`).toContain(
        "image/png"
      );
    }
  });

  test("theme toggle persists data-theme/meta across reload, mobile drawer closes on Escape, and ShareBar uses absolute URLs", async ({
    page,
    context,
  }) => {
    await page.emulateMedia({ colorScheme: "light" });
    await page.setViewportSize({ width: 375, height: 667 });
    await page.goto("/");

    // Theme toggle sets data-theme="dark", updates color-scheme & theme-color metas, and persists on reload
    await page.getByRole("button", { name: /Switch to dark theme/i }).click();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
    await expect(page.locator('meta[name="color-scheme"]')).toHaveAttribute("content", "dark");
    await expect(page.locator('meta[name="theme-color"]').first()).toHaveAttribute(
      "content",
      /#0a0f1d/i
    );

    await page.reload();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
    await expect(page.locator('meta[name="color-scheme"]')).toHaveAttribute("content", "dark");
    await expect(page.locator('meta[name="theme-color"]').first()).toHaveAttribute(
      "content",
      /#0a0f1d/i
    );

    // Mobile drawer closes on Escape
    await page.getByRole("button", { name: /Open navigation menu/i }).click();
    await expect(page.locator("#mobile-primary-menu")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.locator("#mobile-primary-menu")).toBeHidden();

    // Article ShareBar uses absolute URLs and gives visible copy feedback
    await context.grantPermissions(["clipboard-read", "clipboard-write"]).catch(() => {});
    const aiSlug = buildSampleArticles()[0].slug;
    await page.goto(`/article/${aiSlug}`);
    const shareRegion = page.getByRole("region", { name: "Share and cite" });
    await expect(shareRegion).toBeVisible();

    const hnHref = await shareRegion.getByRole("link", { name: "Hacker News" }).getAttribute("href");
    const liHref = await shareRegion.getByRole("link", { name: "LinkedIn" }).getAttribute("href");
    expect(hnHref).toBeTruthy();
    expect(decodeURIComponent(hnHref!)).toMatch(/u=https?:\/\/.+\/article\//);
    expect(liHref).toBeTruthy();
    expect(decodeURIComponent(liHref!)).toMatch(/url=https?:\/\/.+\/article\//);

    const copyBtn = shareRegion.getByRole("button", { name: /Copy link/i });
    await copyBtn.click();
    await expect(
      shareRegion.getByRole("button", { name: /Copied!|Copy failed/i })
    ).toBeVisible();
  });

  test("SSR renders full stories without loading skeleton, compact view toggles, mobile CategoryFilter is single-row, and FeaturedArticle breakdown starts collapsed", async ({
    page,
    request,
  }) => {
    // 1. Raw SSR HTML check
    const res = await request.get("/");
    expect(res.status()).toBe(200);
    const html = await res.text();
    expect(html).not.toContain("Loading today's AI briefing...");
    expect(html).not.toContain("Loading today&#x27;s AI briefing...");

    const articleHrefMatches = html.match(/href="\/article\/e2e-story-\d+-[^"]+"/g) ?? [];
    const uniqueArticleHrefs = new Set(articleHrefMatches);
    expect(uniqueArticleHrefs.size).toBeGreaterThanOrEqual(10);

    const sampleArticles = buildSampleArticles();
    for (const article of sampleArticles.slice(1)) {
      expect(html).toContain(article.headline);
    }

    // 2. Compact scan view toggle (Compact / Editorial)
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/");

    const viewGroup = page.getByRole("group", { name: "Story layout view" });
    const editorialBtn = viewGroup.getByRole("button", { name: "Editorial" });
    const compactBtn = viewGroup.getByRole("button", { name: "Compact" });

    await expect(editorialBtn).toHaveAttribute("aria-pressed", "true");
    await compactBtn.click();
    await expect(compactBtn).toHaveAttribute("aria-pressed", "true");

    const compactList = page.getByRole("list", { name: "Compact story list" });
    await expect(compactList).toBeVisible();
    await expect(
      compactList.getByRole("link", { name: sampleArticles[1].headline, exact: true })
    ).toBeVisible();
    await expect(
      compactList.getByRole("link", { name: sampleArticles[9].headline, exact: true })
    ).toBeVisible();

    await editorialBtn.click();
    await expect(editorialBtn).toHaveAttribute("aria-pressed", "true");
    await expect(compactList).toBeHidden();
    await expect(page.getByRole("list", { name: "Top briefings" })).toBeVisible();

    // 3. Mobile (375x667) single-row CategoryFilter without horizontal overflow & collapsed RankingBreakdownPanel
    await page.setViewportSize({ width: 375, height: 667 });
    await page.goto("/");

    const mobileMetrics = await page.evaluate(() => {
      const catEl = document.getElementById("categories");
      const buttons = catEl ? Array.from(catEl.querySelectorAll("button")) : [];
      const tops = buttons.map((b) => Math.round(b.getBoundingClientRect().top));
      return {
        scrollWidth: document.documentElement.scrollWidth,
        clientWidth: document.documentElement.clientWidth,
        catOverflowX: catEl ? getComputedStyle(catEl).overflowX : "",
        catButtonCount: buttons.length,
        uniqueButtonTops: Array.from(new Set(tops)).length,
      };
    });

    expect(mobileMetrics.scrollWidth).toBeLessThanOrEqual(mobileMetrics.clientWidth);
    expect(["auto", "scroll"]).toContain(mobileMetrics.catOverflowX);
    expect(mobileMetrics.catButtonCount).toBeGreaterThan(2);
    expect(mobileMetrics.uniqueButtonTops).toBe(1);

    const heroRegion = page.getByRole("region", { name: "Today's AI Briefing" });
    const heroDetails = heroRegion.locator("details");
    await expect(heroDetails).toHaveCount(1);
    const isDetailsOpen = await heroDetails.evaluate((el) => (el as HTMLDetailsElement).open);
    expect(isDetailsOpen).toBe(false);
  });
});
