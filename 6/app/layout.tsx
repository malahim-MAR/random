import type { Metadata } from "next";
import "@livekit/components-styles";
import "./style.css";

export const metadata: Metadata = {
  title: "Still — Video meetings",
  description: "Create a meeting link and meet face to face. No account needed.",
  referrer: "no-referrer",
  robots: { index: false, follow: false },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return <html lang="en"><body>{children}</body></html>;
}
