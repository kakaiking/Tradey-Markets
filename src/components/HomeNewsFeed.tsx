"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { RefreshCw } from "lucide-react";
import type { EconomicEvent } from "@/lib/economicCalendar";

const flagMap: Record<string, string> = {
    USD: "🇺🇸",
    EUR: "🇪🇺",
    GBP: "🇬🇧",
    JPY: "🇯🇵",
    AUD: "🇦🇺",
    CAD: "🇨🇦",
    CHF: "🇨🇭",
    NZD: "🇳🇿",
    CNY: "🇨🇳",
};

const impactTips: Record<string, string> = {
    high: "High — NFP, CPI, central banks. Expect volatility.",
    medium: "Medium — Notable data; watch for moderate moves.",
    low: "Low — Usually limited reaction; safer around the print.",
    holiday: "Holiday — Markets may be closed or thinly traded.",
};

function displayValue(value: string | undefined) {
    if (!value || value === "—") return "—";
    return value;
}

function formatAbsolute(iso: string, ts: number) {
    const date = iso ? new Date(iso) : new Date(ts * 1000);
    if (Number.isNaN(date.getTime())) return "—";
    return date.toLocaleString("en-US", {
        weekday: "short",
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
    });
}

function formatRelative(iso: string, ts: number) {
    const date = iso ? new Date(iso) : new Date(ts * 1000);
    if (Number.isNaN(date.getTime())) return "—";

    const diffMs = date.getTime() - Date.now();
    const absMs = Math.abs(diffMs);
    const minutes = Math.round(absMs / 60_000);
    const hours = Math.round(absMs / 3_600_000);
    const days = Math.round(absMs / 86_400_000);

    let label: string;
    if (minutes < 1) label = "now";
    else if (minutes < 60) label = `${minutes}m`;
    else if (hours < 48) label = `${hours}h`;
    else label = `${days}d`;

    if (diffMs >= 0) return label === "now" ? "now" : `in ${label}`;
    return label === "now" ? "just now" : `${label} ago`;
}

function impactClass(impact: string) {
    if (impact === "high") return "home-news-badge is-high";
    if (impact === "medium") return "home-news-badge is-medium";
    return "home-news-badge is-low";
}

export function HomeNewsFeed() {
    const [events, setEvents] = useState<EconomicEvent[]>([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [expandedId, setExpandedId] = useState<string | null>(null);

    const load = useCallback(async (isRefresh = false) => {
        if (isRefresh) setRefreshing(true);
        else setLoading(true);
        setError(null);

        try {
            const response = await fetch("/api/calendar/economic/?days=2&impact=high,medium", {
                cache: "no-store",
            });
            if (!response.ok) throw new Error("Failed to load news");
            const data = await response.json();
            setEvents((data.events || []).slice(0, 6));
            setExpandedId(null);
        } catch {
            setError("Could not load live news.");
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, []);

    useEffect(() => {
        load();
    }, [load]);

    return (
        <section className="home-news" aria-labelledby="home-news-title">
            <div className="home-news-head">
                <h2 id="home-news-title" className="explore-title home-news-title">
                    Market news
                </h2>
                <button
                    type="button"
                    className="home-news-refresh"
                    onClick={() => load(true)}
                    disabled={refreshing || loading}
                    aria-label="Refresh market news"
                >
                    <RefreshCw size={15} className={refreshing ? "spin" : undefined} />
                    Refresh
                </button>
            </div>

            {loading ? (
                <p className="home-news-status">Loading live releases…</p>
            ) : error ? (
                <div className="home-news-status">
                    <p>{error}</p>
                    <button type="button" className="home-news-refresh" onClick={() => load(true)}>
                        Try again
                    </button>
                </div>
            ) : events.length === 0 ? (
                <p className="home-news-status">No high or medium releases right now.</p>
            ) : (
                <ul className="home-news-list">
                    {events.map((event) => {
                        const expanded = expandedId === event.id;
                        const forecast = displayValue(event.forecast);
                        const previous = displayValue(event.previous);
                        const actual = displayValue(event.actual);

                        return (
                            <li key={event.id}>
                                <article className={`home-news-item${expanded ? " is-open" : ""}`}>
                                    <div className="home-news-top">
                                        <span className="home-news-currency" aria-label={event.currency}>
                                            <span aria-hidden>{flagMap[event.currency] || "🌍"}</span>
                                            {event.currency}
                                        </span>
                                        <span className={impactClass(event.impact)}>
                                            {event.impact}
                                        </span>
                                    </div>

                                    <strong className="home-news-event-title">{event.title}</strong>

                                    <p className="home-news-when">
                                        <span className="home-news-relative">{formatRelative(event.time, event.ts)}</span>
                                        <span className="home-news-absolute">{formatAbsolute(event.time, event.ts)}</span>
                                    </p>

                                    <div className="home-news-stats" aria-label="Release figures">
                                        <div>
                                            <span className="home-news-stat-label">Forecast</span>
                                            <span className="home-news-stat-value">{forecast}</span>
                                        </div>
                                        <div>
                                            <span className="home-news-stat-label">Previous</span>
                                            <span className="home-news-stat-value">{previous}</span>
                                        </div>
                                        <div>
                                            <span className="home-news-stat-label">Actual</span>
                                            <span className="home-news-stat-value">{actual}</span>
                                        </div>
                                    </div>

                                    {expanded ? (
                                        <div className="home-news-detail">
                                            <p>
                                                <span className="home-news-stat-label">When</span>
                                                {formatAbsolute(event.time, event.ts)}
                                            </p>
                                            <p>
                                                <span className="home-news-stat-label">Status</span>
                                                {event.actual && event.actual !== "—"
                                                    ? "Released"
                                                    : event.status === "moved"
                                                      ? "Rescheduled"
                                                      : "Scheduled"}
                                            </p>
                                            <p className="home-news-tip">
                                                {impactTips[event.impact] || impactTips.low}
                                            </p>
                                            <Link href="/calendar/" className="home-news-detail-link">
                                                Open full calendar →
                                            </Link>
                                        </div>
                                    ) : null}

                                    <button
                                        type="button"
                                        className="home-news-toggle"
                                        aria-expanded={expanded}
                                        onClick={() =>
                                            setExpandedId((current) => (current === event.id ? null : event.id))
                                        }
                                    >
                                        {expanded ? "Show less" : "Read more"}
                                    </button>
                                </article>
                            </li>
                        );
                    })}
                </ul>
            )}

            <Link href="/calendar/" className="home-news-more">
                Full calendar →
            </Link>
        </section>
    );
}
