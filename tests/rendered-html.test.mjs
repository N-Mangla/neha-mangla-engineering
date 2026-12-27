import { spawn } from "node:child_process";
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
  ];

  for (const [route, expected] of routes) {
    const response = await fetch(base + route);
    assert.equal(response.status, 200, `${route} should return HTTP 200`);
    const html = await response.text();
    assert.match(html.toLowerCase(), new RegExp(expected.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, "\\$&")), `${route} should render relevant content`);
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
