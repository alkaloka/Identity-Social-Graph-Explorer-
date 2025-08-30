"use client";

import { useState } from "react";

export default function Home() {
  const [type, setType] = useState("wallet");
  const [identifier, setIdentifier] = useState("rac.eth");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [errorStatus, setErrorStatus] = useState<number | null>(null);
  const [errorPayload, setErrorPayload] = useState<any>(null);
  const [result, setResult] = useState<any>(null);
  const [aiSummary, setAiSummary] = useState<string | null>(null);
  const [aiHighlights, setAiHighlights] = useState<string[]>([]);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiLoading, setAiLoading] = useState(false);

  const normalizeIdentifier = (t: string, input: string) => {
    const raw = input.trim();
    if (t === "twitter") {
      let u = raw.replace(/^@/, "");
      const m = u.match(/(?:https?:\/\/)?(?:www\.)?(?:x\.com|twitter\.com)\/([A-Za-z0-9_]{1,15})/i);
      if (m) return m[1];
      return u;
    }
    if (t === "farcaster" || t === "lens" || t === "zora") {
      return raw.replace(/^@/, "");
    }
    return raw;
  };

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setResult(null);
    setErrorStatus(null);
    setErrorPayload(null);
    const idForQuery = normalizeIdentifier(type, identifier);
    try {
      const res = await fetch(
        `/api/memory/${encodeURIComponent(type)}/${encodeURIComponent(idForQuery)}`
      );
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error || `Request failed`);
        setErrorStatus(data?.status ?? res.status);
        setErrorPayload(data?.data ?? data);
      } else {
        setResult(data);
        // Generate AI insights
        setAiSummary(null); setAiHighlights([]); setAiError(null); setAiLoading(true);
        try {
          const aiRes = await fetch("/api/ai/summarize", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ type, id: idForQuery, data }),
          });
          const aiJson = await aiRes.json();
          if (!aiRes.ok) {
            setAiError(aiJson?.error || `AI summarization failed`);
          } else {
            setAiSummary(aiJson?.summary ?? null);
            setAiHighlights(Array.isArray(aiJson?.highlights) ? aiJson.highlights : []);
          }
        } catch (e: any) {
          setAiError(e?.message || "AI summarization error");
        } finally {
          setAiLoading(false);
        }
      }
    } catch (err: any) {
      setError(err?.message || "Unexpected error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="container">
      <section className="hero">
        <h1 className="title">Identity & Social Graph Explorer</h1>
        <p className="muted">Query Memory’s Identity Graphs securely via a server-side proxy.</p>
      </section>

      <section className="card">
        <form className="form" onSubmit={onSubmit}>
          <div className="form-row">
            <label className="label" htmlFor="type">Type</label>
            <select id="type" className="select" value={type} onChange={(e) => setType(e.target.value)}>
              <option value="wallet">wallet</option>
              <option value="ens">ens</option>
              <option value="farcaster">farcaster</option>
              <option value="lens">lens</option>
              <option value="zora">zora</option>
              <option value="twitter">twitter</option>
            </select>
          </div>

          <div className="form-row">
            <label className="label" htmlFor="identifier">Identifier</label>
            <input
              id="identifier"
              className="input"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder="e.g. rac.eth, 0xd8dA6B..., jessepollak"
              autoComplete="off"
            />
          </div>

          <div className="form-actions">
            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading ? "Loading…" : "Search"}
            </button>
          </div>
        </form>
      </section>

      {error && (
        <section className="alert alert-error" role="alert">
          <strong>Error:</strong> {error}{errorStatus ? ` (status ${errorStatus})` : ""}
          {errorPayload ? (
            <pre className="pre error-pre">
              {typeof errorPayload === "string" ? errorPayload : JSON.stringify(errorPayload, null, 2)}
            </pre>
          ) : null}
        </section>
      )}

      {aiLoading && (
        <section className="card">
          <h2 className="section-title">Result</h2>
          <p className="muted">Generating summary…</p>
        </section>
      )}

      {(aiSummary || (aiHighlights && aiHighlights.length > 0) || aiError) && (
        <section className="card">
          <h2 className="section-title">Result</h2>
          {aiError ? (
            <p className="muted">{aiError}</p>
          ) : (
            <>
              {aiSummary && <p style={{ lineHeight: 1.6 }}>{aiSummary}</p>}
              {aiHighlights && aiHighlights.length > 0 && (
                <ul style={{ marginTop: 8, paddingLeft: 18 }}>
                  {aiHighlights.map((h, i) => (
                    <li key={i}>{h}</li>
                  ))}
                </ul>
              )}
            </>
          )}
        </section>
      )}

      {result && (
        <section className="card">
          <h2 className="section-title">Raw Result</h2>
          <pre className="pre">
            {JSON.stringify(result, null, 2)}
          </pre>
        </section>
      )}
    </main>
  );
}
