export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === "/cf-test") {
      return env.JAYANTI_NGINX.fetch(
        "http://10.66.66.1/cf-test.html"
      );
    }

    return env.ASSETS.fetch(request);
  }
};
