import path from "node:path";
import { fileURLToPath } from "node:url";

const dir = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(dir, "..");

// the landing page, published to GitHub Pages under /codebuddy; it borrows the app's own components from ../src
const nextConfig = {
  output: "export",
  basePath: "/codebuddy",
  images: { unoptimized: true },
  devIndicators: false,
  turbopack: { root },
  sassOptions: { loadPaths: [path.join(root, "src/styles")] },
};

export default nextConfig;
