export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname;

    // API METRICS
    if (path === "/api/metrics") {
      if (request.method !== "GET") {
        return Response.json(
          { status: "error", message: "Method not allowed" },
          {
            status: 405,
            headers: {
              "Allow": "GET",
              "Cache-Control": "no-store"
            }
          }
        );
      }

      try {
        const response = await env.JAYANTI_NGINX.fetch(
          "http://10.66.66.1/api/metrics",
          {
            method: "GET",
            headers: { "Accept": "application/json" }
          }
        );

        const contentType = response.headers.get("Content-Type") || "";
        if (!response.ok && contentType.toLowerCase().includes("text/html")) {
          console.error("Jayanti metrics upstream returned HTML error:", response.status);
          return Response.json(
            {
              status: "error",
              message: "Jayanti metrics service returned an upstream error",
              upstream_status: response.status
            },
            {
              status: 502,
              headers: { "Cache-Control": "no-store" }
            }
          );
        }

        const headers = new Headers(response.headers);
        headers.set("Cache-Control", "no-store, no-cache, must-revalidate");
        headers.set("X-Content-Type-Options", "nosniff");

        return new Response(response.body, {
          status: response.status,
          statusText: response.statusText,
          headers
        });
      } catch (error) {
        console.error("Jayanti metrics upstream request failed:", error);
        return Response.json(
          {
            status: "error",
            message: "Jayanti metrics service is temporarily unavailable"
          },
          {
            status: 502,
            headers: { "Cache-Control": "no-store" }
          }
        );
      }
    }

    // Unknown API endpoints must never fall through to the SPA.
    if (path.startsWith("/api/")) {
      return Response.json(
        { status: "error", message: "API endpoint not found" },
        {
          status: 404,
          headers: { "Cache-Control": "no-store" }
        }
      );
    }

    // CLOUDFLARE CONNECTION TEST
    if (path === "/cf-test") {
      if (request.method !== "GET") {
        return new Response("Method Not Allowed", {
          status: 405,
          headers: { "Allow": "GET", "Cache-Control": "no-store" }
        });
      }

      try {
        return await env.JAYANTI_NGINX.fetch(
          "http://10.66.66.1/cf-test.html"
        );
      } catch (error) {
        console.error("Jayanti NGINX connection test failed:", error);
        return new Response("NGINX connection is temporarily unavailable", {
          status: 502,
          headers: {
            "Content-Type": "text/plain; charset=utf-8",
            "Cache-Control": "no-store"
          }
        });
      }
    }

    // CCTV ROUTES
    // Keep dashboard links on the management domain and redirect to each DVR Worker.
    // Subpaths and query strings are preserved.
    const cctvRoutes = [
      { prefix: "/cctv/jatipadang", hostname: "dvr.jayantiserver.my.id" },
      { prefix: "/cctv/antasari", hostname: "dvr-antasari.jayantiserver.my.id" },
      { prefix: "/cctv/kalimalang", hostname: "dvr-kalimalang.jayantiserver.my.id" },
      { prefix: "/cctv/tangerang", hostname: "dvr-tangerang.jayantiserver.my.id" }
    ];

    const cctvRoute = cctvRoutes.find(route =>
      path === route.prefix || path.startsWith(route.prefix + "/")
    );

    if (cctvRoute) {
      const target = new URL(request.url);
      target.protocol = "https:";
      target.hostname = cctvRoute.hostname;
      target.port = "";
      target.pathname = target.pathname.slice(cctvRoute.prefix.length) || "/";
      return Response.redirect(target.toString(), 308);
    }

    // DASHBOARD DARI NGINX
    if (path === "/" && request.method === "GET") {
      return env.JAYANTI_NGINX.fetch("http://10.66.66.1/");
    }

    // STATIC ASSETS
    return env.ASSETS.fetch(request);
  }
};
