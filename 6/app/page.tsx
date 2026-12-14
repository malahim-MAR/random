"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, Check, Copy, Link2, LoaderCircle, Share2 } from "lucide-react";
import { Shell } from "./shell";
import { invoke } from "./api";

export default function Home() {
  const [link, setLink] = useState("");
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState("");

  async function generate() {
    setBusy(true);
    setError("");
    try {
      const id = await invoke("create-room", {});
      if (id) setLink(window.location.origin + "/room/" + id);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn’t create a meeting. Try again.");
    } finally {
      setBusy(false);
    }
  }

  async function copy() {
    setError("");
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      setError("Select the link above and copy it manually.");
    }
  }

  async function share() {
    setError("");
    try {
      await navigator.share({ title: "Join my Still meeting", url: link });
    } catch (e) {
      if (!(e instanceof Error && e.name === "AbortError")) setError("Couldn’t share. Try copying the link.");
    }
  }

  return <Shell>
    <section className="panel">
      <div className="landscape" aria-hidden="true"/>
      <div className="content">
        {link ? <>
          <h1>Your link is ready</h1>
          <p>Share it with the people you want to meet.</p>
          <input className="link" aria-label="Meeting link" readOnly value={link} onFocus={e => e.target.select()}/>
          <div className="row">
            <button className="btn" onClick={copy}>{copied ? <Check/> : <Copy/>}{copied ? "Copied" : "Copy link"}</button>
            {typeof navigator.share === "function" && <button className="btn" onClick={share}><Share2/>Share</button>}
          </div>
          <Link className="btn primary" href={link}>Join meeting<ArrowRight/></Link>
        </> : <>
          <h1>Start a meeting</h1>
          <p>One link. Up to 10 people. No sign-up.</p>
          <button className="btn primary" disabled={busy} onClick={generate}>
            {busy ? <><LoaderCircle className="spin"/>Creating meeting…</> : <><Link2/>Generate meeting link</>}
          </button>
        </>}
        {error && <p role="alert">{error}</p>}
      </div>
    </section>
  </Shell>;
}
