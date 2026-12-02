"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Compass, Search, X } from "lucide-react";
import { tradingVideos } from "@/lib/data";
import {
    CURRICULUM_CHAPTERS,
    getLessonMeta,
    groupLessonsByChapter,
} from "@/lib/curriculumChapters";

export type LearnExploreDrawerProps = {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    activeVideoId?: string | null;
    onSelectLesson: (videoId: string) => void;
};

type ExploreLesson = {
    id: string;
    slug: string;
    title: string;
    description: string;
};

const exploreLessons: ExploreLesson[] = tradingVideos.map((video) => {
    const meta = video.lessonSlug
        ? getLessonMeta(video.lessonSlug)
        : undefined;
    return {
        id: video.id,
        slug: video.lessonSlug || video.id,
        title: meta?.title || video.title,
        description: meta?.blurb || video.description,
    };
});

export function LearnExploreToggle({
    onClick,
    className = "",
}: {
    onClick: () => void;
    className?: string;
}) {
    return (
        <button
            type="button"
            onClick={onClick}
            className={[
                "history-back history-back--on-media",
                className,
            ]
                .filter(Boolean)
                .join(" ")}
            aria-label="Explore lessons"
        >
            <Compass size={24} strokeWidth={2.25} aria-hidden />
        </button>
    );
}

export function LearnExploreDrawer({
    open,
    onOpenChange,
    activeVideoId = null,
    onSelectLesson,
}: LearnExploreDrawerProps) {
    const [query, setQuery] = useState("");
    const inputRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        if (!open) {
            setQuery("");
            return;
        }
        const id = window.setTimeout(() => inputRef.current?.focus(), 180);
        return () => window.clearTimeout(id);
    }, [open]);

    useEffect(() => {
        if (!open) return;
        const onKeyDown = (event: KeyboardEvent) => {
            if (event.key === "Escape") onOpenChange(false);
        };
        window.addEventListener("keydown", onKeyDown);
        return () => window.removeEventListener("keydown", onKeyDown);
    }, [open, onOpenChange]);

    const filtered = useMemo(() => {
        const q = query.trim().toLowerCase();
        if (!q) return exploreLessons;
        return exploreLessons.filter(
            (lesson) =>
                lesson.title.toLowerCase().includes(q) ||
                lesson.description.toLowerCase().includes(q) ||
                lesson.slug.toLowerCase().includes(q)
        );
    }, [query]);

    const grouped = useMemo(() => {
        if (query.trim()) {
            return filtered.length > 0
                ? [
                      {
                          chapter: {
                              slug: "results",
                              title: "Search results",
                              blurb: "",
                              lessonSlugs: filtered.map((l) => l.slug),
                          },
                          lessons: filtered,
                      },
                  ]
                : [];
        }
        return groupLessonsByChapter(exploreLessons);
    }, [filtered, query]);

    return (
        <AnimatePresence>
            {open ? (
                <>
                    <motion.button
                        key="explore-backdrop"
                        type="button"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.2 }}
                        className="absolute inset-0 z-50 bg-black/55"
                        aria-label="Close explore"
                        onClick={() => onOpenChange(false)}
                    />
                    <motion.aside
                        key="explore-panel"
                        role="dialog"
                        aria-modal="true"
                        aria-label="Explore lessons"
                        initial={{ x: "100%" }}
                        animate={{ x: 0 }}
                        exit={{ x: "100%" }}
                        transition={{ type: "spring", damping: 28, stiffness: 280 }}
                        className="absolute inset-y-0 right-0 z-[60] flex w-[min(100%,22.5rem)] flex-col border-l border-[var(--line)] bg-[var(--raised)]"
                    >
                        <div className="shrink-0 border-b border-[var(--line)] px-4 pb-3 pt-[max(0.85rem,env(safe-area-inset-top))]">
                            <div className="mb-3 flex items-center justify-between gap-3">
                                <div className="min-w-0">
                                    <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--muted)]">
                                        Learn
                                    </p>
                                    <h2 className="font-display text-lg font-bold leading-tight text-[var(--ink)]">
                                        Explore lessons
                                    </h2>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => onOpenChange(false)}
                                    className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[var(--line)] bg-[var(--sunken)] text-[var(--ink)] transition-colors hover:bg-[color-mix(in_srgb,var(--ink)_8%,var(--sunken))]"
                                    aria-label="Close explore"
                                >
                                    <X size={16} strokeWidth={3} />
                                </button>
                            </div>

                            <label className="relative block">
                                <span className="sr-only">Search lessons</span>
                                <Search
                                    size={16}
                                    strokeWidth={2.25}
                                    className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--muted)]"
                                    aria-hidden
                                />
                                <input
                                    ref={inputRef}
                                    type="search"
                                    value={query}
                                    onChange={(e) => setQuery(e.target.value)}
                                    placeholder="Search topics…"
                                    className="w-full rounded-xl border border-[var(--line)] bg-[var(--sunken)] py-2.5 pl-9 pr-3 text-sm font-medium text-[var(--ink)] outline-none transition-colors placeholder:text-[var(--muted)] focus:border-[var(--chalk)] focus:bg-[var(--paper)]"
                                />
                            </label>
                        </div>

                        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 py-3 pb-[calc(1rem+var(--dock-h))]">
                            {grouped.length === 0 ? (
                                <p className="px-2 py-8 text-center text-sm text-[var(--muted)] font-reading">
                                    No lessons match “{query.trim()}”.
                                </p>
                            ) : (
                                <div className="space-y-5">
                                    {grouped.map(({ chapter, lessons }) => (
                                        <section key={chapter.slug}>
                                            <h3 className="mb-2 px-2 font-display text-[13px] font-bold text-[var(--ink)]">
                                                {chapter.title}
                                                <span className="ml-1.5 font-reading text-[11px] font-medium text-[var(--muted)]">
                                                    {lessons.length}
                                                </span>
                                            </h3>
                                            <ul className="space-y-1.5">
                                                {lessons.map((lesson) => {
                                                    const active =
                                                        lesson.id ===
                                                        activeVideoId;
                                                    return (
                                                        <li key={lesson.id}>
                                                            <button
                                                                type="button"
                                                                onClick={() => {
                                                                    onSelectLesson(
                                                                        lesson.id
                                                                    );
                                                                    onOpenChange(
                                                                        false
                                                                    );
                                                                }}
                                                                className={`w-full rounded-2xl border px-3 py-2.5 text-left transition-colors ${
                                                                    active
                                                                        ? "border-[var(--ink)] bg-[var(--ink)] text-[var(--paper)]"
                                                                        : "border-transparent bg-[var(--sunken)] text-[var(--ink)] hover:border-[var(--line)] hover:bg-[color-mix(in_srgb,var(--ink)_6%,var(--sunken))]"
                                                                }`}
                                                            >
                                                                <span className="block font-display text-[13px] font-bold leading-snug">
                                                                    {
                                                                        lesson.title
                                                                    }
                                                                </span>
                                                                <span
                                                                    className={`mt-0.5 block line-clamp-2 font-reading text-[12px] leading-snug ${
                                                                        active
                                                                            ? "text-[var(--paper)]/70"
                                                                            : "text-[var(--muted)]"
                                                                    }`}
                                                                >
                                                                    {
                                                                        lesson.description
                                                                    }
                                                                </span>
                                                            </button>
                                                        </li>
                                                    );
                                                })}
                                            </ul>
                                        </section>
                                    ))}
                                </div>
                            )}

                            {!query.trim() ? (
                                <p className="mt-4 px-2 text-center text-[11px] text-[var(--muted)]">
                                    {CURRICULUM_CHAPTERS.length} chapters ·{" "}
                                    {exploreLessons.length} lessons
                                </p>
                            ) : null}
                        </div>
                    </motion.aside>
                </>
            ) : null}
        </AnimatePresence>
    );
}
