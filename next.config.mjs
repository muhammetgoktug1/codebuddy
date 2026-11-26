import path from "node:path";
import { fileURLToPath } from "node:url";

const dir = path.dirname(fileURLToPath(import.meta.url));

// static HTML/CSS/JS in out/, served to Electron over the app:// protocol (lib/protocol.js)
const nextConfig = {
  output: "export",
  images: { unoptimized: true },
  devIndicators: false,
  sassOptions: { loadPaths: [path.join(dir, "src/styles")] },
};

export default nextConfig;
