export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    // API metrics server
    if (url.pathname === "/api/metrics") {
      if (request.method !== "GET") {
        return new Response("Method Not Allowed", {
          status: 405
        });
      }

      const response = await env.JAYANTI_NGINX.fetch(
        "http://10.66.66.1/api/metrics"
      );

      return new Response(response.body, {
        status: response.status,
        headers: {
          "Content-Type": "application/json",
          "Cache-Control": "no-store"
        }
      });
    }

    // Tes koneksi server
    if (url.pathname === "/cf-test") {
      return env.JAYANTI_NGINX.fetch(
        "http://10.66.66.1/cf-test.html"
      );
    }

    return env.ASSETS.fetch(request);
  }
};
