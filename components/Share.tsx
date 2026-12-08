"use client";

import { useState } from "react";

export default function Share({ text, login }: { text: string; login: string }) {
  const [copied, setCopied] = useState<"bars" | "link" | null>(null);

  async function copy(value: string, which: "bars" | "link") {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(which);
      window.setTimeout(() => setCopied(null), 2200);
    } catch {
      setCopied(null);
    }
  }

  const url = typeof window === "undefined" ? "" : window.location.href;
  const tweet = `https://x.com/intent/post?text=${encodeURIComponent(text)}`;

  return (
    <div className="share">
      <h3>take it with you</h3>
      <p className="mute" style={{ margin: "8px 0 0", fontSize: 14.5 }}>
        the hook, the four numbers and the call. paste it anywhere.
      </p>
      <pre>{text}</pre>
      <div className="btnrow">
        <button className="btn solid" type="button" onClick={() => copy(text, "bars")}>
          {copied === "bars" ? "copied" : "copy the bars"}
        </button>
        <button className="btn" type="button" onClick={() => copy(url, "link")}>
          {copied === "link" ? "copied" : "copy the link"}
        </button>
        <a className="btn" href={tweet} target="_blank" rel="noreferrer">
          post it on x
        </a>
        <a className="btn" href={`https://github.com/${login}`} target="_blank" rel="noreferrer">
          open @{login} on github
        </a>
      </div>
    </div>
  );
}
