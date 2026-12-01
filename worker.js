
/**
 * JAYANTI SERVER
 * Cloudflare Worker
 */

const ORIGIN = "http://10.66.66.1";

const API_ROUTES = new Map([
  ["/api/metrics", "/api/metrics"],
  ["/api/branches", "/api/branches"],
  ["/api/wireguard", "/api/wireguard"],
]);

function jsonResponse(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store, no-cache, must-revalidate",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

function methodNotAllowed() {
  return new Response("Method Not Allowed", {
    status: 405,
    headers: {
      "Allow": "GET, HEAD",
      "Cache-Control": "no-store",
    },
  });
}

async function proxyApi(request, env, pathname) {
  if (!["GET", "HEAD"].includes(request.method)) {
    return methodNotAllowed();
  }

  if (!env.JAYANTI_NGINX) {
    return jsonResponse({
      ok: false,
      error: "JAYANTI_NGINX binding unavailable",
    }, 503);
  }

  const target = new URL(API_ROUTES.get(pathname), ORIGIN);
  target.search = new URL(request.url).search;

  try {
    const upstream = await env.JAYANTI_NGINX.fetch(
      new Request(target.toString(), {
        method: request.method,
        headers: {
          Accept: "application/json",
          "Cache-Control": "no-cache",
        },
      })
    );

    const headers = new Headers(upstream.headers);

    headers.set(
      "Cache-Control",
      "no-store, no-cache, must-revalidate"
    );

    headers.set("X-Content-Type-Options", "nosniff");

    headers.delete("Server");
    headers.delete("Via");

    return new Response(upstream.body, {
      status: upstream.status,
      statusText: upstream.statusText,
      headers,
    });

  } catch (error) {
    console.error("Jayanti API error:", error);

    return jsonResponse({
      ok: false,
      error: "Jayanti server unreachable",
      endpoint: pathname,
    }, 502);
  }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const pathname = url.pathname.replace(/\/+$/, "") || "/";

    // API ROUTES
    if (API_ROUTES.has(pathname)) {
      return proxyApi(request, env, pathname);
    }

    // CONNECTION TEST
    if (pathname === "/cf-test") {
      if (!["GET", "HEAD"].includes(request.method)) {
        return methodNotAllowed();
      }

      if (!env.JAYANTI_NGINX) {
        return new Response(
          "JAYANTI_NGINX binding unavailable",
          { status: 503 }
        );
      }

      try {
        return await env.JAYANTI_NGINX.fetch(
          new Request(`${ORIGIN}/cf-test.html`, {
            method: request.method,
            headers: request.headers,
          })
        );

      } catch (error) {
        console.error("CF test error:", error);

        return new Response(
          "Jayanti origin unreachable",
          { status: 502 }
        );
      }
    }

    // STATIC ASSETS
    if (!env.ASSETS) {
      return new Response(
        "ASSETS binding unavailable",
        { status: 503 }
      );
    }

    return env.ASSETS.fetch(request);
  },
};
