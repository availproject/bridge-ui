import { NextRequest, NextResponse } from "next/server";

const availPriceId = "coingecko:avail";

async function fetchAvailUsdPrice() {
  const response = await fetch(
    `https://coins.llama.fi/prices/current/${availPriceId}`,
    { cache: "no-store", signal: AbortSignal.timeout(5000) },
  );
  if (!response.ok) {
    throw new Error(`DefiLlama returned HTTP ${response.status}`);
  }

  const data: {
    coins?: Record<
      string,
      { price?: unknown; timestamp?: unknown; confidence?: unknown }
    >;
  } = await response.json();
  const quote = data?.coins?.[availPriceId];
  if (
    !quote ||
    typeof quote.price !== "number" ||
    !Number.isFinite(quote.price) ||
    quote.price <= 0 ||
    typeof quote.timestamp !== "number" ||
    !Number.isFinite(quote.timestamp) ||
    typeof quote.confidence !== "number" ||
    quote.confidence < 0.9 ||
    quote.confidence > 1
  ) {
    throw new Error("DefiLlama returned invalid AVAIL/USD price data");
  }

  const ageSeconds = Date.now() / 1000 - quote.timestamp;
  if (ageSeconds < 0 || ageSeconds > 15 * 60) {
    throw new Error("DefiLlama returned a stale or future AVAIL/USD price");
  }

  return quote.price;
}

export async function GET(req: NextRequest) {
  const { searchParams } = req.nextUrl;
  const coins = searchParams.get("coins");
  const fiats = searchParams.get("fiats");

  if (!coins || !fiats) {
    return NextResponse.json(
      { error: "coins and fiats are required" },
      { status: 400 },
    );
  }

  if (coins === "avail" && fiats === "usd") {
    try {
      const usd = await fetchAvailUsdPrice();
      return NextResponse.json(
        { price: { avail: { usd } } },
        {
          headers: {
            "X-Price-Source": "defillama",
            "Cache-Control": "public, max-age=0, s-maxage=60",
          },
        },
      );
    } catch (error) {
      console.warn("DefiLlama AVAIL/USD price unavailable", error);
    }
  }

  const query = new URLSearchParams({ ids: coins, vs_currencies: fiats });
  try {
    const { response, source } = await fetchCoinGecko(query);

    if (response.status === 429) {
      return NextResponse.json(
        { error: "Token price provider is rate limited" },
        {
          status: 429,
          headers: { "Retry-After": response.headers.get("Retry-After") ?? "60" },
        },
      );
    }
    if (!response.ok) {
      // Include CoinGecko's own message (e.g. a bad key) in the log.
      const detail = await response.text().catch(() => "");
      throw new Error(`CoinGecko returned HTTP ${response.status}: ${detail.slice(0, 200)}`);
    }

    const price: unknown = await response.json();
    if (!price || typeof price !== "object" || Array.isArray(price)) {
      throw new Error("CoinGecko returned invalid price data");
    }

    return NextResponse.json({ price }, { headers: { "X-Price-Source": source } });
  } catch (error) {
    console.error("Error fetching token price", error);
    return NextResponse.json(
      { error: "Token price provider is unavailable" },
      { status: 502 },
    );
  }
}

/**
 * CoinGecko Pro with COINGECKO_API_KEY, falling back to the free public API
 * when the key is missing or rejected. A revoked key used to turn every
 * DefiLlama miss into a 502.
 */
async function fetchCoinGecko(query: URLSearchParams) {
  const init = { signal: AbortSignal.timeout(5000), next: { revalidate: 60 } };
  const apiKey = process.env.COINGECKO_API_KEY;

  if (apiKey) {
    const response = await fetch(
      `https://pro-api.coingecko.com/api/v3/simple/price?${query}`,
      { ...init, headers: { "x-cg-pro-api-key": apiKey } },
    );
    if (response.status !== 401 && response.status !== 403) {
      return { response, source: "coingecko" };
    }
    console.error(
      `COINGECKO_API_KEY rejected (HTTP ${response.status}); using the public API`,
    );
  } else {
    console.error("Missing COINGECKO_API_KEY; using the public API");
  }

  const response = await fetch(
    `https://api.coingecko.com/api/v3/simple/price?${query}`,
    init,
  );
  return { response, source: "coingecko-public" };
}
