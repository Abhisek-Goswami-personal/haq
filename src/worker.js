// Haq's only server part: the relay for SOS live location (see live.js). Every other address is a plain file from dist,
// served by Cloudflare without running this code (wrangler.jsonc: run_worker_first lists /live/api/* only).
import { liveApi } from "./live.js";
export { LiveBox } from "./live.js";
export default {
  fetch(req, env) {
    const url = new URL(req.url);
    return url.pathname.startsWith("/live/api/") ? liveApi(req, env, url, true) : env.ASSETS.fetch(req);
  },
};
