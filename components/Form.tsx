"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

const RE = /^[a-z\d](?:[a-z\d]|-(?=[a-z\d])){0,38}$/i;

export default function Form({ autoFocus = false, id = "wrap" }: { autoFocus?: boolean; id?: string }) {
  const router = useRouter();
  const [value, setValue] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const name = value
      .trim()
      .replace(/^@/, "")
      .replace(/^(https?:\/\/)?(www\.)?github\.com\//i, "")
      .split(/[/?#]/)[0];

    if (!name) {
      setError("type a github username first.");
      return;
    }
    if (!RE.test(name)) {
      setError(`"${name}" is not a github username. letters, digits and single hyphens only.`);
      return;
    }
    setError(null);
    start(() => router.push(`/${name}`));
  }

  return (
    <form className="form" onSubmit={submit} noValidate>
      <div className="field">
        <label className="at" htmlFor={id} aria-label="github username">
          @
        </label>
        <input
          id={id}
          name="username"
          value={value}
          onChange={(e) => {
            setValue(e.target.value);
            if (error) setError(null);
          }}
          placeholder="octocat"
          autoComplete="off"
          autoCapitalize="off"
          spellCheck={false}
          autoFocus={autoFocus}
          enterKeyHint="go"
        />
        <button className="go" type="submit" disabled={pending}>
          {pending ? "reading the log" : "wrap it"}
        </button>
      </div>
      {error ? (
        <p className="err" role="alert">
          {error}
        </p>
      ) : null}
    </form>
  );
}
