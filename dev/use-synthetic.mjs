// Never forward dotenv or inherited bindings from Wrangler to the app. A forgotten .dev.vars
// cannot turn email, checkout, admin authentication, AI, Turnstile or the private Worker on.
function syntheticEnv(env) {
  return {
    CORE: env.CORE,
    VAULT: env.VAULT,
    RAW: env.RAW,
    PHOTO_TMP: env.PHOTO_TMP,
    RESEARCH: env.RESEARCH,
    AUDIT: env.AUDIT,
    EMAIL_PROVIDER: "disabled",
    EMAIL_FROM: "Synthetic EDS <no-reply@example.invalid>",
  };
}

export function syntheticWorker(site) {
  return {
    async fetch(req, env) {
      const url = new URL(req.url);
      if (url.hostname !== "127.0.0.1" && url.hostname !== "localhost") {
        return new Response("Synthetic EDS development only", { status: 404 });
      }
      const response = await site.fetch(req, syntheticEnv(env));
      const location = response.headers.get("location");
      if (location && [301, 302, 303, 307, 308].includes(response.status)) {
        const target = new URL(location, url);
        if (target.origin === "https://ethicaldatasource.com") {
          return Response.redirect(new URL(target.pathname + target.search + target.hash, url.origin), response.status);
        }
        if (target.origin !== url.origin) {
          return new Response("External redirect disabled in synthetic development", { status: 400 });
        }
      }
      return response;
    },
    scheduled(controller, env) {
      return site.scheduled(controller, syntheticEnv(env));
    },
  };
}
