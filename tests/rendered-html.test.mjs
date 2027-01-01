import { spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { test, after } from "node:test";
import assert from "node:assert/strict";

const port = 3107;
const base = `http://127.0.0.1:${port}`;
const server = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-H", "127.0.0.1", "-p", String(port)], {
  stdio: "ignore",
  env: { ...process.env, PORT: String(port), NODE_ENV: "production" },
});

after(() => server.kill("SIGTERM"));

async function ready() {
  for (let attempt = 0; attempt < 80; attempt += 1) {
    if (server.exitCode !== null) throw new Error("Portfolio server exited unexpectedly");
    try {
      const response = await fetch(base);
      if (response.ok) return;
    } catch {
      // Server not ready yet.
    }
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  throw new Error("Portfolio server did not become ready");
}

test("published portfolio routes render useful HTML", async () => {
  await ready();
  const routes = [
    ["/", "Complex systems."],
    ["/work/workforce-calendar", "calendar"],
    ["/work/custom-metrics-import", "metrics"],
    ["/work/coaching-effectiveness", "coaching"],
    ["/blog", "Engineering Notes"],
    ["/blog/reliable-scheduling-uis", "Why building a reliable calendar UI"],
    ["/blog/async-csv-imports", "A CSV upload is not a successful import"],
  ];

  for (const [route, expected] of routes) {
    const response = await fetch(base + route);
    assert.equal(response.status, 200, `${route} should return HTTP 200`);
    const html = await response.text();
    assert.match(html.toLowerCase(), new RegExp(expected.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, "\\$&")), `${route} should render relevant content`);
  }
});

test("the homepage preserves the original artwork and exposes one link per case study", async () => {
  await ready();
  const home = await (await fetch(base)).text();
  assert.match(home, /Complex systems\./);
  assert.match(home, /Clear experiences\./);
  assert.match(home, /hero-panel--calendar/);
  for (const slug of ["workforce-calendar", "custom-metrics-import", "coaching-effectiveness"]) {
    const link = `href="/work/${slug}"`;
    assert.equal(home.split(link).length - 1, 1, `${slug} should have one card link`);
    assert.match(home, new RegExp(`aria-labelledby="project-${slug}-title"`));
  }
});

test("the homepage portrait serves responsive optimized images", async () => {
  await ready();
  const home = await (await fetch(base)).text();
  const portrait = home.match(/<img\b[^>]*class="about-intro__image"[^>]*>/)?.[0];
  assert.ok(portrait, "portrait image should be present");
  assert.match(portrait, /alt="Neha Mangla, Senior Full Stack Engineer"/);
  assert.match(portrait, /width="460"/);
  assert.match(portrait, /height="460"/);

  const srcSet = portrait.match(/srcset="([^"]+)"/i)?.[1];
  assert.ok(srcSet, "portrait should offer responsive image candidates");
  const candidates = srcSet.split(", ").map((candidate) => {
    const [url, width] = candidate.split(" ");
    return { url: url.replaceAll("&amp;", "&"), width: Number.parseInt(width, 10) };
  });
  const original = await fetch(base + "/neha-mangla.png");
  assert.equal(original.status, 200);
  const originalBytes = (await original.arrayBuffer()).byteLength;

  const small = candidates.find(({ width }) => width >= 320 && width < 460);
  const full = candidates.find(({ width }) => width >= 460);
  assert.ok(small && full, "portrait should offer small-screen and full-size candidates");

  for (const candidate of [small, full]) {
    const response = await fetch(base + candidate.url, { headers: { Accept: "image/webp" } });
    assert.equal(response.status, 200);
    assert.equal(response.headers.get("content-type"), "image/webp");
    assert.ok((await response.arrayBuffer()).byteLength < originalBytes, "optimized portrait should be smaller than the original PNG");
  }
});

test("unknown pages return HTTP 404", async () => {
  await ready();
  const response = await fetch(base + "/not-a-real-portfolio-page");
  assert.equal(response.status, 404);
});

test("illustrative product visuals are identified and KPI movement is consistent", async () => {
  await ready();
  const home = await (await fetch(base)).text();
  assert.match(home, /Illustrative interface · sample data/);
  assert.match(home, /Sample trend/);
  assert.match(home, /5\.6 points of change/);
  assert.doesNotMatch(home, /8\.6 pts after coaching|\+12\.4%/);

  for (const route of ["/work/workforce-calendar", "/work/custom-metrics-import", "/work/coaching-effectiveness"]) {
    const html = await (await fetch(base + route)).text();
    assert.match(html, /Illustrative interface · sample data/, route);
  }

  const coaching = await (await fetch(base + "/work/coaching-effectiveness")).text();
  assert.match(coaching, /sample KPI values, not measured production results/);
  assert.match(coaching, /78\.6/);
  assert.match(coaching, /84\.2/);
  assert.match(coaching, /\+7\.1%/);
});

test("both engineering notes have distinct articles and social previews", async () => {
  await ready();
  const home = await (await fetch(base)).text();
  assert.match(home, /href="\/blog\/async-csv-imports"/);

  const index = await (await fetch(base + "/blog")).text();
  const newer = index.indexOf('href="/blog/async-csv-imports"');
  const older = index.indexOf('href="/blog/reliable-scheduling-uis"');
  assert.ok(newer !== -1 && older > newer, "newest article should appear first");

  const sitemap = await (await fetch(base + "/sitemap.xml")).text();
  const articles = [
    ["async-csv-imports", "A CSV upload is not a successful import", "28 December 2026"],
    ["reliable-scheduling-uis", "Why building a reliable calendar UI is harder than it looks", "23 October 2026"],
  ];

  const previewHashes = new Set();
  for (const [slug, title, date] of articles) {
    const path = "/blog/" + slug;
    const response = await fetch(base + path);
    const html = await response.text();
    assert.equal(response.status, 200);
    assert.ok(html.includes(title));
    assert.ok(html.includes(date));
    assert.ok(html.includes('rel="canonical"'));
    assert.ok(sitemap.includes(path));

    const og = await fetch(base + path + "/opengraph-image");
    assert.equal(og.status, 200, path + " social image");
    assert.equal(og.headers.get("content-type"), "image/png");
    const image = Buffer.from(await og.arrayBuffer());
    assert.ok(image.byteLength > 1000);
    previewHashes.add(createHash("sha256").update(image).digest("hex"));
  }

  assert.equal(previewHashes.size, articles.length, "each article needs a distinct social image");

  const missing = await fetch(base + "/blog/not-an-article");
  assert.equal(missing.status, 404);
});
