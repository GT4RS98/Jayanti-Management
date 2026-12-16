import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const workerSource = await readFile(new URL("../worker.js", import.meta.url), "utf8");
const { default: worker } = await import(
  `data:text/javascript;base64,${Buffer.from(workerSource).toString("base64")}`
);

function request(path, method = "GET") {
  return new Request(`https://management.example${path}`, { method });
}

test("metrics endpoint rejects methods other than GET", async () => {
  const response = await worker.fetch(request("/api/metrics", "POST"), {});
  assert.equal(response.status, 405);
  assert.equal(response.headers.get("Allow"), "GET");
});

test("unknown API paths return JSON 404 instead of the SPA", async () => {
  const response = await worker.fetch(request("/api/not-real"), {});
  assert.equal(response.status, 404);
  assert.equal((await response.json()).message, "API endpoint not found");
});

test("metrics endpoint proxies JSON and disables caching", async () => {
  const env = {
    JAYANTI_NGINX: {
      fetch: async () => Response.json({ cpu_usage: 12 })
    }
  };
  const response = await worker.fetch(request("/api/metrics"), env);
  assert.equal(response.status, 200);
  assert.match(response.headers.get("Cache-Control"), /no-store/);
  assert.deepEqual(await response.json(), { cpu_usage: 12 });
});

test("metrics upstream failures return a controlled 502 JSON response", async () => {
  const env = {
    JAYANTI_NGINX: {
      fetch: async () => { throw new Error("upstream unavailable"); }
    }
  };
  const response = await worker.fetch(request("/api/metrics"), env);
  assert.equal(response.status, 502);
  assert.equal((await response.json()).status, "error");
});

test("all CCTV branch routes redirect to their configured HTTPS hosts", async (t) => {
  const routes = [
    ["/cctv/jatipadang/live/index.html?channel=1", "dvr.jayantiserver.my.id"],
    ["/cctv/antasari/live/index.html?channel=1", "dvr-antasari.jayantiserver.my.id"],
    ["/cctv/kalimalang/live/index.html?channel=1", "dvr-kalimalang.jayantiserver.my.id"],
    ["/cctv/tangerang/live/index.html?channel=1", "dvr-tangerang.jayantiserver.my.id"]
  ];

  for (const [path, hostname] of routes) {
    await t.test(path, async () => {
      const response = await worker.fetch(request(path), {});
      const target = new URL(response.headers.get("Location"));
      assert.equal(response.status, 308);
      assert.equal(target.protocol, "https:");
      assert.equal(target.hostname, hostname);
      assert.equal(target.pathname, "/live/index.html");
      assert.equal(target.search, "?channel=1");
    });
  }
});

test("root dashboard request is served by the private NGINX binding", async () => {
  let requestedUrl = "";
  const env = {
    JAYANTI_NGINX: {
      fetch: async (url) => {
        requestedUrl = url;
        return new Response("dashboard");
      }
    }
  };
  const response = await worker.fetch(request("/"), env);
  assert.equal(requestedUrl, "http://10.66.66.1/");
  assert.equal(await response.text(), "dashboard");
});

test("non-dashboard assets are delegated to the static asset binding", async () => {
  let requestedPath = "";
  const env = {
    ASSETS: {
      fetch: async (incomingRequest) => {
        requestedPath = new URL(incomingRequest.url).pathname;
        return new Response("asset");
      }
    }
  };
  const response = await worker.fetch(request("/favicon.ico"), env);
  assert.equal(requestedPath, "/favicon.ico");
  assert.equal(await response.text(), "asset");
});

test("Cloudflare connectivity test rejects methods other than GET", async () => {
  const response = await worker.fetch(request("/cf-test", "POST"), {});
  assert.equal(response.status, 405);
  assert.equal(response.headers.get("Allow"), "GET");
});
