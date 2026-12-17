import { handleApiRequest } from "./edge/apiHandler";
import { EdgeEnv } from "./edge/types";

export default {
  async fetch(request: Request, env: EdgeEnv): Promise<Response> {
    const url = new URL(request.url);

    // Route all API traffic through the pure Web-Standard Edge API handler
    if (url.pathname.startsWith("/api/")) {
      return handleApiRequest(request, env);
    }

    // Serve static Vite build assets with SPA fallback
    if (env.ASSETS) {
      const assetRes = await env.ASSETS.fetch(request);
      if (assetRes.status === 404 && !url.pathname.includes(".")) {
        const indexUrl = new URL("/index.html", url.origin);
        return env.ASSETS.fetch(new Request(indexUrl.toString(), request));
      }
      return assetRes;
    }

    return new Response("Static assets binding (ASSETS) not configured.", { status: 404 });
  },
};
