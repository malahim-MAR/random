import Link from "next/link";
import { Video } from "lucide-react";

export function Shell({ children }: { children: React.ReactNode }) {
  return <main className="shell">
    <Link className="brand" href="/"><span><Video fill="currentColor" size={21}/></span>Still</Link>
    {children}
  </main>;
}
