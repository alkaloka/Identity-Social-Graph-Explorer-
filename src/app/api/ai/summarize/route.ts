import { NextResponse } from "next/server";

const OPENAI_API_KEY = process.env.OPENAI_API_KEY;
const OPENAI_MODEL = process.env.OPENAI_MODEL || "gpt-4o-mini";

function fallbackSummarize(input: { type: string; id: string; data: any }) {
  const { type, id, data } = input;
  let summary = "";
  const highlights: string[] = [];
  const extracted: { twitter?: string; ens?: string[]; wallets?: string[] } = {};

  const tryArray = (arr: any[]) => {
    const byPlatform = (p: string) => arr.filter((n) => n?.platform?.toLowerCase?.() === p);
    const ens = byPlatform("ens");
    const tw = byPlatform("twitter");
    const fc = byPlatform("farcaster");

    if (tw[0]) {
      const u = tw[0]?.username || tw[0]?.id;
      const f = tw[0]?.social?.followers;
      extracted.twitter = u || undefined;
      if (u) highlights.push(`Twitter: @${u}${typeof f === "number" ? ` — ${f} followers` : ""}`);
    }
    if (ens.length) {
      const list = ens.map((n) => n.id).filter(Boolean);
      if (list.length) {
        extracted.ens = list;
        highlights.push(`ENS: ${list.join(", ")}`);
      }
    }
    // Wallet heuristic: any id that looks like 0x...
    const wallets = arr.map((n) => n.id).filter((v: any) => typeof v === "string" && /^0x[a-fA-F0-9]{40}$/.test(v));
    if (wallets.length) {
      extracted.wallets = wallets;
      highlights.push(`Wallets: ${wallets.join(", ")}`);
    }

    summary = `Found ${[tw.length ? "Twitter" : null, ens.length ? "ENS" : null, fc.length ? "Farcaster" : null].filter(Boolean).join(", ") || "linked identities"} for ${type}/${id}.`;
  };

  if (data && Array.isArray(data)) {
    tryArray(data);
  } else if (data && typeof data === "object") {
    // Twitter profile shape: { data: { username, displayName, followersCount, ... } }
    const profile = data?.data?.profile || data?.data;
    if (profile?.username) {
      const tUser = profile.username;
      const followers = profile.followersCount;
      extracted.twitter = tUser;
      highlights.push(`Twitter: @${tUser}${typeof followers === "number" ? ` — ${followers} followers` : ""}`);
      const fcUser = profile?.farcaster?.username;
      if (fcUser) highlights.push(`Farcaster: ${fcUser}`);
      summary = `Twitter profile @${tUser}${profile?.displayName ? ` (${profile.displayName})` : ""}.`;
    } else {
      // If unknown object, attempt generic array extraction
      const arr = Array.isArray(data?.data) ? data.data : null;
      if (Array.isArray(arr)) tryArray(arr);
      else summary = `Result received for ${type}/${id}.`;
    }
  } else {
    summary = `No structured result for ${type}/${id}.`;
  }

  if (!highlights.length) highlights.push("No ENS or wallet addresses detected.");
  return { summary, highlights, extracted };
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { type, id, data } = body || {};
    if (!type || !id || typeof data === "undefined") {
      return NextResponse.json({ error: "Missing type, id or data in request body" }, { status: 400 });
    }

    // If OpenAI not configured, return a deterministic local summary
    if (!OPENAI_API_KEY) {
      const out = fallbackSummarize({ type, id, data });
      return NextResponse.json(out, { status: 200 });
    }

    // Use OpenAI Chat Completions API without SDK to avoid extra deps
    const system = `You are an expert at summarizing Memory API identity graph and Twitter results.
Return a concise summary (1-3 sentences) and 3-8 bullet highlights. If available, mention latest Twitter profile metrics and any ENS names or wallet addresses.
If a field is missing, omit it. Be neutral, factual, and avoid speculation.`;

    const user = {
      type,
      id,
      data,
    };

    const openaiRes = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${OPENAI_API_KEY}`,
      },
      body: JSON.stringify({
        model: OPENAI_MODEL,
        temperature: 0.2,
        messages: [
          { role: "system", content: system },
          { role: "user", content: JSON.stringify(user) },
        ],
      }),
    });

    if (!openaiRes.ok) {
      const text = await openaiRes.text();
      // Fallback locally on OpenAI error
      const out = fallbackSummarize({ type, id, data });
      return NextResponse.json({ ...out, note: `AI provider error: ${text.slice(0, 200)}` }, { status: 200 });
    }

    const json = await openaiRes.json();
    const content = json?.choices?.[0]?.message?.content?.trim?.() || "";

    // Attempt to split into summary + bullets if user returns prose
    let summary = content;
    const highlights: string[] = [];
    const parts = content.split(/\n+/).map((s: string) => s.trim()).filter(Boolean);
    if (parts.length > 1) {
      summary = parts[0];
      for (let i = 1; i < parts.length; i++) {
        const line = parts[i].replace(/^[-•\*]\s*/, "").trim();
        if (line) highlights.push(line);
      }
    }

    // If bullets are empty, fall back to heuristic
    if (highlights.length === 0) {
      const fb = fallbackSummarize({ type, id, data });
      return NextResponse.json({ summary, highlights: fb.highlights, extracted: fb.extracted }, { status: 200 });
    }

    return NextResponse.json({ summary, highlights }, { status: 200 });
  } catch (err) {
    console.error("/api/ai/summarize failed", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

