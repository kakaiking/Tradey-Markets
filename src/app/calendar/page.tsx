"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Globe, Users, Clock, RefreshCw, SlidersHorizontal } from "lucide-react";
import { PageHead } from "@/components/layout/PageHead";
import type { EconomicEvent } from "@/lib/economicCalendar";

const currencies = ["All", "USD", "EUR", "GBP", "JPY", "AUD", "CAD", "CHF", "NZD"];
const impacts = ["All", "high", "medium", "low"] as const;
const dateFilters = ["Today", "Tomorrow", "This Week", "Next Week"] as const;

const dateFilterShort: Record<(typeof dateFilters)[number], string> = {
    Today: "Today",
    Tomorrow: "Tom",
    "This Week": "Week",
    "Next Week": "Next",
};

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

type DateFilter = (typeof dateFilters)[number];

function startOfLocalDay(date: Date) {
    return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function addDays(date: Date, days: number) {
    const next = new Date(date);
    next.setDate(next.getDate() + days);
    return next;
}

function matchesDateFilter(ts: number, filter: DateFilter) {
    if (!ts) return false;
    const eventDate = new Date(ts * 1000);
    const today = startOfLocalDay(new Date());
    const tomorrow = addDays(today, 1);
    const weekEnd = addDays(today, 7);
    const nextWeekEnd = addDays(today, 14);

    if (filter === "Today") {
        return eventDate >= today && eventDate < tomorrow;
    }
    if (filter === "Tomorrow") {
        return eventDate >= tomorrow && eventDate < addDays(tomorrow, 1);
    }
    if (filter === "This Week") {
        return eventDate >= today && eventDate < weekEnd;
    }
    return eventDate >= weekEnd && eventDate < nextWeekEnd;
}

function eventDate(iso: string, ts: number) {
    const date = iso ? new Date(iso) : new Date(ts * 1000);
    if (Number.isNaN(date.getTime())) return null;
    return date;
}

function formatEventClock(iso: string, ts: number) {
    const date = eventDate(iso, ts);
    if (!date) return "—";
    return date.toLocaleTimeString("en-US", {
        hour: "numeric",
        minute: "2-digit",
    });
}

function formatEventDay(iso: string, ts: number) {
    const date = eventDate(iso, ts);
    if (!date) return "";
    return date.toLocaleDateString("en-US", {
        weekday: "short",
        month: "short",
        day: "numeric",
    });
}

function impactBadgeClass(impact: string) {
    if (impact === "high") return "calendar-impact is-high";
    if (impact === "medium") return "calendar-impact is-medium";
    if (impact === "holiday") return "calendar-impact is-holiday";
    return "calendar-impact is-low";
}

function impactLabel(impact: string) {
    if (impact === "high") return "High";
    if (impact === "medium") return "Med";
    if (impact === "low") return "Low";
    if (impact === "holiday") return "Holiday";
    return impact;
}

export default function CalendarPage() {
    const [view, setView] = useState<"economic" | "community">("economic");
    const [activeCurrency, setActiveCurrency] = useState("All");
    const [activeImpact, setActiveImpact] = useState<(typeof impacts)[number]>("All");
    const [activeDateFilter, setActiveDateFilter] = useState<DateFilter>("Today");
    const [communityEvents, setCommunityEvents] = useState<any[]>([]);
    const [events, setEvents] = useState<EconomicEvent[]>([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [updatedAt, setUpdatedAt] = useState<string | null>(null);
    const [filtersOpen, setFiltersOpen] = useState(false);

    const loadEconomicCalendar = useCallback(async (isRefresh = false) => {
        if (isRefresh) setRefreshing(true);
        else setLoading(true);
        setError(null);

        try {
            const response = await fetch(`/api/calendar/economic/?days=14&impact=high,medium,low`, {
                cache: "no-store",
            });
            if (!response.ok) {
                throw new Error("Could not load live calendar");
            }
            const data = await response.json();
            setEvents(data.events || []);
            setUpdatedAt(data.generatedAt || data.serverTime || new Date().toISOString());
        } catch (err) {
            console.error(err);
            setError("Live calendar is unavailable right now. Try refresh.");
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, []);

    useEffect(() => {
        loadEconomicCalendar();
    }, [loadEconomicCalendar]);

    useEffect(() => {
        const fetchEvents = async () => {
            try {
                const response = await fetch("/api/admin/events");
                if (response.ok) {
                    const data = await response.json();
                    setCommunityEvents(data.events || []);
                }
            } catch (fetchError) {
                console.error("Error fetching community events:", fetchError);
            }
        };
        fetchEvents();
    }, []);

    const filtered = useMemo(() => {
        return events.filter(
            (event) =>
                matchesDateFilter(event.ts, activeDateFilter) &&
                (activeCurrency === "All" || event.currency === activeCurrency) &&
                (activeImpact === "All" || event.impact === activeImpact)
        );
    }, [events, activeCurrency, activeImpact, activeDateFilter]);

    const updatedLabel = updatedAt
        ? new Date(updatedAt).toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" })
        : null;

    const secondaryFilterCount =
        (activeImpact !== "All" ? 1 : 0) + (activeCurrency !== "All" ? 1 : 0);

    const filterSummary = [
        activeImpact !== "All" ? impactLabel(activeImpact) : null,
        activeCurrency !== "All" ? activeCurrency : null,
    ]
        .filter(Boolean)
        .join(" · ");

    return (
        <div className="calendar-page">
            <PageHead
                title="Calendar"
                trail={
                    view === "economic" ? (
                        <button
                            type="button"
                            className="calendar-refresh"
                            onClick={() => loadEconomicCalendar(true)}
                            disabled={refreshing || loading}
                            aria-label="Refresh economic calendar"
                        >
                            <RefreshCw size={16} className={refreshing ? "spin" : undefined} />
                        </button>
                    ) : null
                }
            />

            <div className="calendar-tabs" role="tablist" aria-label="Calendar mode">
                <button
                    type="button"
                    role="tab"
                    aria-selected={view === "economic"}
                    className={`calendar-tab ${view === "economic" ? "is-active" : ""}`}
                    onClick={() => setView("economic")}
                >
                    <Globe size={14} /> Economic
                </button>
                <button
                    type="button"
                    role="tab"
                    aria-selected={view === "community"}
                    className={`calendar-tab ${view === "community" ? "is-active" : ""}`}
                    onClick={() => setView("community")}
                >
                    <Users size={14} /> Community
                </button>
            </div>

            {view === "economic" ? (
                <>
                    <div className="calendar-filters">
                        <div className="calendar-filter-bar">
                            <div className="calendar-date-seg" role="group" aria-label="Date range">
                                {dateFilters.map((d) => (
                                    <button
                                        key={d}
                                        type="button"
                                        className={`calendar-date-seg-btn ${activeDateFilter === d ? "is-active" : ""}`}
                                        aria-pressed={activeDateFilter === d}
                                        aria-label={d}
                                        onClick={() => setActiveDateFilter(d)}
                                    >
                                        {dateFilterShort[d]}
                                    </button>
                                ))}
                            </div>

                            <button
                                type="button"
                                className={`calendar-filter-toggle ${filtersOpen || secondaryFilterCount > 0 ? "is-active" : ""}`}
                                aria-expanded={filtersOpen}
                                aria-controls="calendar-filter-panel"
                                onClick={() => setFiltersOpen((open) => !open)}
                            >
                                <SlidersHorizontal size={14} />
                                <span>{filterSummary || "Filter"}</span>
                                {secondaryFilterCount > 0 ? (
                                    <span className="calendar-filter-count">{secondaryFilterCount}</span>
                                ) : null}
                            </button>

                            <span className="calendar-status" title={updatedLabel ? `Updated ${updatedLabel}` : undefined}>
                                {filtered.length}
                            </span>
                        </div>

                        {filtersOpen ? (
                            <div id="calendar-filter-panel" className="calendar-filter-panel">
                                <div className="calendar-filter-row no-scrollbar" role="group" aria-label="Impact">
                                    {impacts.map((i) => (
                                        <button
                                            key={i}
                                            type="button"
                                            className={`filter-chip ${activeImpact === i ? "is-active" : ""}`}
                                            aria-pressed={activeImpact === i}
                                            onClick={() => setActiveImpact(i)}
                                        >
                                            {i === "high" ? "High" : i === "medium" ? "Med" : i === "low" ? "Low" : "All"}
                                        </button>
                                    ))}
                                </div>

                                <div className="calendar-filter-row no-scrollbar" role="group" aria-label="Currency">
                                    {currencies.map((c) => (
                                        <button
                                            key={c}
                                            type="button"
                                            className={`filter-chip ${activeCurrency === c ? "is-active" : ""}`}
                                            aria-pressed={activeCurrency === c}
                                            onClick={() => setActiveCurrency(c)}
                                        >
                                            {c !== "All" && <span aria-hidden>{flagMap[c]}</span>} {c}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        ) : null}
                    </div>

                    {loading ? (
                        <div className="card status" style={{ textAlign: "center" }}>
                            Loading…
                        </div>
                    ) : error ? (
                        <div className="card status calendar-empty">
                            <span>{error}</span>
                            <button
                                type="button"
                                className="btn secondary"
                                style={{ width: "auto", margin: "0 auto" }}
                                onClick={() => loadEconomicCalendar(true)}
                            >
                                Try again
                            </button>
                        </div>
                    ) : filtered.length === 0 ? (
                        <div className="card status" style={{ textAlign: "center" }}>
                            No events for this filter.
                        </div>
                    ) : (
                        <ul className="choice-list calendar-event-list">
                            {filtered.map((ev) => (
                                <li key={ev.id}>
                                    <div className="calendar-event" title={`${ev.impact} impact`}>
                                        <div className="calendar-event-time">
                                            <span className="calendar-event-clock">{formatEventClock(ev.time, ev.ts)}</span>
                                            <span className="calendar-event-day">{formatEventDay(ev.time, ev.ts)}</span>
                                        </div>
                                        <div className="calendar-event-main">
                                            <strong className="calendar-event-title">{ev.title}</strong>
                                            <span className="calendar-event-meta">
                                                {flagMap[ev.currency] || "🌍"} {ev.currency}
                                            </span>
                                        </div>
                                        <div className="calendar-event-stats">
                                            <div>
                                                <span className="calendar-stat-label">Fcst</span>
                                                <span className="calendar-stat-value">{ev.forecast || "—"}</span>
                                            </div>
                                            <div>
                                                <span className="calendar-stat-label">Prev</span>
                                                <span className="calendar-stat-value">{ev.previous || "—"}</span>
                                            </div>
                                            {ev.actual ? (
                                                <div>
                                                    <span className="calendar-stat-label">Act</span>
                                                    <span className="calendar-stat-value">{ev.actual}</span>
                                                </div>
                                            ) : null}
                                        </div>
                                        <span className={impactBadgeClass(ev.impact)} title={`${ev.impact} impact`}>
                                            {impactLabel(ev.impact)}
                                        </span>
                                    </div>
                                </li>
                            ))}
                        </ul>
                    )}
                </>
            ) : (
                <div className="split calendar-community">
                    <div className="card">
                        <div className="calendar-month-head">
                            <h3 className="font-display calendar-month-title">May 2026</h3>
                            <div className="calendar-month-nav">
                                <button
                                    type="button"
                                    className="btn ghost"
                                    style={{ minHeight: 36, minWidth: 36, padding: "0.25rem 0.6rem", width: "auto" }}
                                    aria-label="Previous month"
                                >
                                    ←
                                </button>
                                <button
                                    type="button"
                                    className="btn ghost"
                                    style={{ minHeight: 36, minWidth: 36, padding: "0.25rem 0.6rem", width: "auto" }}
                                    aria-label="Next month"
                                >
                                    →
                                </button>
                            </div>
                        </div>
                        <div className="calendar-weekday-row choice-meta">
                            {"SMTWTFS".split("").map((d, i) => (
                                <div key={i}>{d}</div>
                            ))}
                        </div>
                        <div className="calendar-day-grid">
                            {Array.from({ length: 31 }).map((_, i) => {
                                const day = i + 1;
                                const hasEvent = communityEvents.some((e) =>
                                    e.date?.endsWith(`-${day < 10 ? "0" + day : day}`)
                                );
                                return (
                                    <div
                                        key={i}
                                        className={hasEvent ? "badge badge-chalk calendar-day" : "calendar-day"}
                                        style={{
                                            color: hasEvent ? undefined : "var(--muted)",
                                            fontWeight: hasEvent ? 700 : 500,
                                        }}
                                    >
                                        {day}
                                    </div>
                                );
                            })}
                        </div>
                    </div>

                    <ul className="choice-list">
                        {communityEvents.length === 0 ? (
                            <li className="card status" style={{ textAlign: "center" }}>
                                No community events scheduled yet.
                            </li>
                        ) : (
                            communityEvents.map((event) => (
                                <li key={event.id}>
                                    <div className="choice-card calendar-community-card">
                                        <div className="choice-copy">
                                            <span className="choice-meta calendar-community-meta">
                                                <span
                                                    className={`badge ${
                                                        event.impact === "high"
                                                            ? "badge-pencil"
                                                            : event.impact === "medium"
                                                              ? "badge-mark"
                                                              : "badge-chalk"
                                                    }`}
                                                >
                                                    {event.type}
                                                </span>
                                                <Clock size={12} /> {event.time}
                                            </span>
                                            <strong style={{ fontSize: "1.05rem" }}>{event.title}</strong>
                                            {event.description ? (
                                                <span className="lede" style={{ fontSize: "0.9rem" }}>
                                                    {event.description}
                                                </span>
                                            ) : null}
                                            <span className="choice-meta">
                                                {event.date
                                                    ? new Date(event.date).toLocaleDateString("en-US", {
                                                          month: "long",
                                                          day: "numeric",
                                                          year: "numeric",
                                                      })
                                                    : ""}
                                            </span>
                                        </div>
                                        <button type="button" className="btn secondary">
                                            Add to Calendar
                                        </button>
                                    </div>
                                </li>
                            ))
                        )}
                    </ul>
                </div>
            )}
        </div>
    );
}
