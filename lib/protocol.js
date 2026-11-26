import { protocol, net } from "electron";
import path from "node:path";
import { pathToFileURL } from "node:url";

// Next's static export references /_next/... from the root, so it's served over app:// instead of file://
const ORIGIN = "app://codebuddy";

// must run before app is ready
export const registerAppScheme = () =>
  protocol.registerSchemesAsPrivileged([{ scheme: "app", privileges: { standard: true, secure: true, supportFetchAPI: true } }]);

export const serveApp = (outDir) =>
  protocol.handle("app", (req) => {
    const file = path.normalize(path.join(outDir, decodeURIComponent(new URL(req.url).pathname)));
    if (!file.startsWith(outDir + path.sep)) return new Response("not found", { status: 404 });
    return net.fetch(pathToFileURL(file).toString());
  });

export const appUrl = (page, query = {}) => `${ORIGIN}/${page}.html?${new URLSearchParams(query)}`;
