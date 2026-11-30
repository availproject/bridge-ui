import { NextRequest, NextResponse } from "next/server";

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

  const apiKey = process.env.COINGECKO_API_KEY;
  if (!apiKey) {
    console.error("Missing COINGECKO_API_KEY");
    return NextResponse.json(
      { error: "Token price provider is not configured" },
      { status: 500 },
    );
  }

  const query = new URLSearchParams({ ids: coins, vs_currencies: fiats });
  try {
    const response = await fetch(
      `https://pro-api.coingecko.com/api/v3/simple/price?${query}`,
      {
        headers: { "X-CG-Pro-API-Key": apiKey },
        next: { revalidate: 60 },
      },
    );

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
      throw new Error(`CoinGecko returned HTTP ${response.status}`);
    }

    const price: unknown = await response.json();
    if (!price || typeof price !== "object" || Array.isArray(price)) {
      throw new Error("CoinGecko returned invalid price data");
    }

    return NextResponse.json({ price });
  } catch (error) {
    console.error("Error fetching token price", error);
    return NextResponse.json(
      { error: "Token price provider is unavailable" },
      { status: 502 },
    );
  }
}
