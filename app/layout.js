import "@fontsource/silkscreen/400.css";
import "@fontsource/silkscreen/700.css";

// Styles
import "@/styles/main.scss";

export const metadata = { title: "CodeBuddy" };

const RootLayout = ({ children }) => (
  <html lang="en">
    <body>{children}</body>
  </html>
);

export default RootLayout;
