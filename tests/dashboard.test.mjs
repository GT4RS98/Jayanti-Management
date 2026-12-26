import test from "node:test";
import assert from "node:assert/strict";
import { readFile, access } from "node:fs/promises";

const html = await readFile(new URL("../index.html", import.meta.url), "utf8");
const css = html.match(/<style>([\s\S]*?)<\/style>/i)?.[1] ?? "";
const js = html.match(/<script>([\s\S]*?)<\/script>/i)?.[1] ?? "";
const readme = await readFile(new URL("../README.md", import.meta.url), "utf8");

test("Light Mode applies the refined glass surface to the total-storage badge", () => {
  const refinement = css.slice(css.indexOf("/* 13. Light theme refinement"));
  assert.match(refinement, /html\[data-theme="light"\] \.total-storage-badge/);
  assert.match(refinement, /html\[data-theme="light"\] \.total-storage-label/);
  assert.match(refinement, /html\[data-theme="light"\] \.total-storage-value/);
});

test("every storage volume exposes a live/stale status indicator", () => {
  for (const key of ["system", "data", "hdd", "seagate"]) {
    assert.match(html, new RegExp('id="storage-' + key + '-status"'));
  }
  assert.match(css, /\.storage-card\.is-stale/);
  assert.match(js, /function markStorageStale\(\)/);
  assert.match(js, /setStorageFreshness\(volume\.key,false\)/);
});

test("metrics polling has a bounded request timeout and preserves the one-second cadence", () => {
  assert.match(js, /const API_ENDPOINT="\/api\/metrics",REFRESH_INTERVAL=1000/);
  assert.match(js, /const REQUEST_TIMEOUT=7000/);
  assert.match(js, /new AbortController\(\)/);
  assert.match(js, /signal:controller\.signal/);
  assert.match(js, /clearTimeout\(timeoutId\)/);
  assert.match(js, /if\(isUpdating\)return/);
  assert.match(js, /setInterval\(update,REFRESH_INTERVAL\)/);
});

test("README points to the wallpaper actually used by the dashboard", async () => {
  const asset = "isometric-icons-3840x2160-25871.png";
  assert.ok(readme.includes(asset));
  await access(new URL("../" + asset, import.meta.url));
  assert.ok(!readme.includes("blue-abstract-3840x2160-25121.jpg"));
});

test("dashboard source retains the documented one-second refresh and stale-state behavior", () => {
  assert.match(readme, /7-second request timeout/i);
  assert.match(readme, /STALE/);
  assert.match(readme, /combined physical total storage/i);
});

test("premium glossy typography and cool blue surfaces are isolated to Light Theme", () => {
  const premium = css.slice(css.indexOf("/* 16. Premium Glossy Light Theme"));
  assert.ok(premium.length > 0, "premium Light Theme polish section must exist");
  assert.match(premium, /html\[data-theme="light"\] \.brand h1/);
  assert.match(premium, /html\[data-theme="light"\] \.metric-value/);
  assert.match(premium, /html\[data-theme="light"\] \.storage-fill/);
  const blackCopy = css.slice(css.indexOf("/* 17. Light Theme black dashboard headings and supporting copy. */"));
  assert.match(blackCopy, /html\[data-theme="light"\] \.brand h1,[\s\S]*?color:#000000!important/);
  assert.match(blackCopy, /html\[data-theme="light"\] \.section-heading p/);
  assert.match(blackCopy, /html\[data-theme="light"\] \.footer \.refresh/);
  assert.doesNotMatch(blackCopy, /html:not\(\[data-theme="light"\]\)/);
  assert.doesNotMatch(premium, /html:not\(\[data-theme="light"\]\)/);
  assert.doesNotMatch(premium, /(^|\n)\s*\.(?:brand h1|metric-value|storage-fill)/);
});
