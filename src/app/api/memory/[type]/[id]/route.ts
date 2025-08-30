import { NextResponse } from "next/server";

const BASE_URL = process.env.MEMORY_API_BASE_URL || "https://api.memoryproto.co";
const API_KEY = process.env.MEMORY_API_KEY;

export async function GET(
  _req: Request,
  context: { params: Promise<{ type: string; id: string }> }
) {
  try {
    if (!API_KEY) {
      return NextResponse.json(
        { error: "Server not configured: MEMORY_API_KEY is missing" },
        { status: 500 }
      );
    }

    const { type, id } = await context.params;
    if (!type || !id) {
      return NextResponse.json(
        { error: "Missing type or id in URL" },
        { status: 400 }
      );
    }

    // Build candidate upstream URLs based on official OpenAPI docs
    // Docs: https://api.memoryproto.co/openapi
    const typeLower = type.toLowerCase();
    const rawId = id.trim();
    const parseTwitter = (input: string) => {
      let u = input.trim().replace(/^@/, "");
      const m = u.match(/(?:https?:\/\/)?(?:www\.)?(?:x\.com|twitter\.com)\/([A-Za-z0-9_]{1,15})/i);
      if (m) return m[1];
      return u;
    };
    const stripAt = (input: string) => input.trim().replace(/^@/, "");

    const idOriginal =
      typeLower === "twitter" ? parseTwitter(rawId) :
      typeLower === "farcaster" ? stripAt(rawId) :
      typeLower === "lens" ? stripAt(rawId) :
      typeLower === "zora" ? stripAt(rawId) :
      rawId;

    const idLower = idOriginal.toLowerCase();
    const isHexAddress = /^0x[a-fA-F0-9]{40}$/.test(idOriginal);
    const isNumeric = /^\d+$/.test(idOriginal);

    const candidates: string[] = [];

    switch (typeLower) {
      case "wallet": {
        // Wallet endpoint accepts 0x addresses, ENS, and Basenames
        candidates.push(`${BASE_URL}/identities/wallet/${encodeURIComponent(idOriginal)}`);
        if (idOriginal !== idLower) {
          candidates.push(`${BASE_URL}/identities/wallet/${encodeURIComponent(idLower)}`);
        }
        break;
      }
      case "ens": {
        // Map ENS to wallet endpoint (lowercase ENS)
        candidates.push(`${BASE_URL}/identities/wallet/${encodeURIComponent(idLower)}`);
        break;
      }
      case "farcaster": {
        if (isNumeric) {
          candidates.push(`${BASE_URL}/identities/farcaster/fid/${encodeURIComponent(idOriginal)}`);
        }
        // Always try username variant too
        candidates.push(`${BASE_URL}/identities/farcaster/username/${encodeURIComponent(idOriginal)}`);
        if (idOriginal !== idLower) {
          candidates.push(`${BASE_URL}/identities/farcaster/username/${encodeURIComponent(idLower)}`);
        }
        break;
      }
      case "twitter": {
        // Try identity graph first, then plain Twitter profile as a fallback
        candidates.push(`${BASE_URL}/identities/twitter/${encodeURIComponent(idOriginal)}`);
        if (idOriginal !== idLower) {
          candidates.push(`${BASE_URL}/identities/twitter/${encodeURIComponent(idLower)}`);
        }
        candidates.push(`${BASE_URL}/twitter/${encodeURIComponent(idOriginal)}`);
        if (idOriginal !== idLower) {
          candidates.push(`${BASE_URL}/twitter/${encodeURIComponent(idLower)}`);
        }
        break;
      }
      case "lens": {
        candidates.push(`${BASE_URL}/identities/lens/${encodeURIComponent(idOriginal)}`);
        if (idOriginal !== idLower) {
          candidates.push(`${BASE_URL}/identities/lens/${encodeURIComponent(idLower)}`);
        }
        break;
      }
      case "zora": {
        candidates.push(`${BASE_URL}/identities/zora/${encodeURIComponent(idOriginal)}`);
        if (idOriginal !== idLower) {
          candidates.push(`${BASE_URL}/identities/zora/${encodeURIComponent(idLower)}`);
        }
        break;
      }
      default: {
        // Unknown type
        return NextResponse.json(
          { error: `Unsupported type '${typeLower}'. Try one of: wallet, ens, farcaster, twitter, lens, zora.` },
          { status: 400 }
        );
      }
    }

    let lastStatus = 0;
    let lastContentType = "";
    let lastPayload: any = null;

    for (const url of candidates) {
      const res = await fetch(url, {
        method: "GET",
        headers: {
          Authorization: `Bearer ${API_KEY}`,
          Accept: "application/json",
        },
        cache: "no-store",
      });

      const ct = res.headers.get("content-type") || "";
      const jsonLike = ct.includes("application/json");

      if (res.ok) {
        if (jsonLike) {
          const data = await res.json();
          return NextResponse.json(data, { status: 200 });
        }
        const text = await res.text();
        return new NextResponse(text, {
          status: 200,
          headers: { "content-type": ct || "text/plain" },
        });
      }

      // On error, capture payload and continue only on 404; on other errors, stop.
      lastStatus = res.status;
      lastContentType = ct;
      lastPayload = jsonLike ? await res.json().catch(() => null) : await res.text().catch(() => "");

      if (res.status !== 404) {
        break;
      }
    }

    console.error("Memory API upstream error", {
      status: lastStatus,
      attempted: candidates,
      contentType: lastContentType,
    });
    return NextResponse.json(
      {
        error: "Upstream error",
        status: lastStatus,
        data: lastPayload,
        attempted: candidates,
      },
      { status: lastStatus || 502 }
    );

    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
  } catch (err) {
    console.error("/api/memory proxy failed", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

