import { NextRequest, NextResponse } from "next/server";
import type { EconomicEvent } from "@/lib/economicCalendar";

const SOURCE_URL = "https://showmytrades.com/api/public/calendar/v1";

type SourceEvent = {
    id?: string;
    title?: string;
    currency?: string;
    impact?: string;
    time?: string;
    ts?: number;
    forecast?: string;
    previous?: string;
    actual?: string;
    status?: string;
};

function normalizeImpact(value: string | undefined): EconomicEvent["impact"] {
    const impact = (value || "low").toLowerCase();
    if (impact === "high" || impact === "medium" || impact === "holiday") return impact;
    return "low";
}

export async function GET(request: NextRequest) {
    const { searchParams } = request.nextUrl;
    const days = Math.min(30, Math.max(1, Number(searchParams.get("days") || "14") || 14));
    const impact = searchParams.get("impact") || "high,medium,low";
    const currency = searchParams.get("currency") || "";

    const upstream = new URL(SOURCE_URL);
    upstream.searchParams.set("days", String(days));
    upstream.searchParams.set("impact", impact);
    if (currency) upstream.searchParams.set("currency", currency);

    try {
        const response = await fetch(upstream.toString(), {
            headers: { Accept: "application/json" },
            next: { revalidate: 60 },
        });

        if (!response.ok) {
            return NextResponse.json(
                { message: "Upstream calendar unavailable", status: response.status },
                { status: 502 }
            );
        }

        const payload = await response.json();
        const events: EconomicEvent[] = (payload.events || [])
            .map((event: SourceEvent) => ({
                id: event.id || `${event.currency}-${event.ts}-${event.title}`,
                title: event.title || "Untitled event",
                currency: (event.currency || "USD").toUpperCase(),
                impact: normalizeImpact(event.impact),
                time: event.time || "",
                ts: typeof event.ts === "number" ? event.ts : 0,
                forecast: event.forecast || "—",
                previous: event.previous || "—",
                actual: event.actual || "",
                status: event.status || "scheduled",
            }))
            // Latest → oldest
            .sort((a: EconomicEvent, b: EconomicEvent) => b.ts - a.ts);

        return NextResponse.json(
            {
                source: "ShowMyTrades (public economic calendar)",
                serverTime: payload.server_time_iso || null,
                generatedAt: payload.generated_at || null,
                count: events.length,
                events,
            },
            {
                headers: {
                    "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300",
                },
            }
        );
    } catch (error: unknown) {
        const message = error instanceof Error ? error.message : "Unknown error";
        console.error("Economic calendar fetch failed:", message);
        return NextResponse.json({ message: "Failed to load calendar", error: message }, { status: 500 });
    }
}
