import "@fontsource/silkscreen/400.css";
import "@fontsource/silkscreen/700.css";

// Styles
import "@/styles/main.scss";
import "./site.scss";

const SITE = "https://yasaricli.github.io/codebuddy/";
const TITLE = "CodeBuddy: pixel buddies for your Claude Code sessions";
const DESCRIPTION =
  "A free, open source macOS app for Claude Code. One pixel buddy per session walks along the bottom of your screen, shows when Claude is working or waiting for you, and opens a full Claude Code chat when you click it.";

// icon, apple-icon and the share images come from the files next to this one (Next's file conventions)
export const metadata = {
  // the origin only: Next already puts the /codebuddy base path in front of the image urls
  metadataBase: new URL("https://yasaricli.github.io"),
  title: TITLE,
  description: DESCRIPTION,
  applicationName: "CodeBuddy",
  keywords: ["Claude Code", "Claude", "macOS", "desktop pet", "pixel art", "AI coding assistant", "terminal", "Electron", "open source"],
  authors: [{ name: "yasaricli", url: "https://github.com/yasaricli" }],
  alternates: { canonical: SITE },
  openGraph: { type: "website", url: SITE, siteName: "CodeBuddy", title: TITLE, description: DESCRIPTION, locale: "en_US" },
  twitter: { card: "summary_large_image", title: TITLE, description: DESCRIPTION },
};

export const viewport = { themeColor: "#141418", colorScheme: "dark" };

// lets search engines show it as an app (free, macOS) rather than a plain page
const STRUCTURED = {
  "@context": "https://schema.org",
  "@type": "SoftwareApplication",
  name: "CodeBuddy",
  description: DESCRIPTION,
  url: SITE,
  applicationCategory: "DeveloperApplication",
  operatingSystem: "macOS",
  offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
  license: "https://opensource.org/licenses/MIT",
  codeRepository: "https://github.com/yasaricli/codebuddy",
};

const RootLayout = ({ children }) => (
  <html lang="en">
    <body>
      {children}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(STRUCTURED) }} />
    </body>
  </html>
);

export default RootLayout;
