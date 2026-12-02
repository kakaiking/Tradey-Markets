"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion, type PanInfo } from "framer-motion";
import { AuthGateLink } from "@/components/AuthGateLink";
import type { NextCourse } from "@/lib/nextCourse";

const SLIDE_MS = 4000;
const SWIPE_OFFSET = 60;
const SWIPE_VELOCITY = 500;
const RESUME_MS = 2500;

type CourseHeroProps = {
    courses: NextCourse[];
};

const slideVariants = {
    enter: (direction: number) => ({
        x: direction > 0 ? 48 : -48,
        opacity: 0,
    }),
    center: {
        x: 0,
        opacity: 1,
    },
    exit: (direction: number) => ({
        x: direction > 0 ? -48 : 48,
        opacity: 0,
    }),
};

export function CourseHero({ courses }: CourseHeroProps) {
    const slides = courses.length > 0 ? courses : null;
    const [active, setActive] = useState(0);
    const [direction, setDirection] = useState(0);
    const [paused, setPaused] = useState(false);
    const resumeTimer = useRef<number | null>(null);
    const reduceMotion = useReducedMotion();

    const clearResumeTimer = useCallback(() => {
        if (resumeTimer.current != null) {
            window.clearTimeout(resumeTimer.current);
            resumeTimer.current = null;
        }
    }, []);

    const pauseBriefly = useCallback(() => {
        setPaused(true);
        clearResumeTimer();
        resumeTimer.current = window.setTimeout(() => {
            setPaused(false);
            resumeTimer.current = null;
        }, RESUME_MS);
    }, [clearResumeTimer]);

    const goTo = useCallback(
        (nextIndex: number, dir: number) => {
            if (!slides) return;
            const length = slides.length;
            const wrapped = ((nextIndex % length) + length) % length;
            setDirection(dir);
            setActive(wrapped);
        },
        [slides]
    );

    useEffect(() => {
        return () => clearResumeTimer();
    }, [clearResumeTimer]);

    useEffect(() => {
        if (!slides || slides.length < 2 || paused || reduceMotion) return;

        const id = window.setInterval(() => {
            setDirection(1);
            setActive((current) => (current + 1) % slides.length);
        }, SLIDE_MS);

        return () => window.clearInterval(id);
    }, [slides, paused, reduceMotion]);

    const onDragEnd = (_: unknown, info: PanInfo) => {
        if (!slides || slides.length < 2) return;
        const { offset, velocity } = info;
        if (offset.x < -SWIPE_OFFSET || velocity.x < -SWIPE_VELOCITY) {
            goTo(active + 1, 1);
            pauseBriefly();
        } else if (offset.x > SWIPE_OFFSET || velocity.x > SWIPE_VELOCITY) {
            goTo(active - 1, -1);
            pauseBriefly();
        }
    };

    if (!slides) {
        return (
            <section className="lesson-hero" aria-labelledby="next-course-title">
                <h2 id="next-course-title">Your curriculum will show up here.</h2>
                <Link href="/quizzes" className="lesson-hero-cta">
                    Browse courses.
                </Link>
            </section>
        );
    }

    const course = slides[active] ?? slides[0];

    return (
        <section
            className="lesson-hero course-hero"
            role="region"
            aria-roledescription="carousel"
            aria-labelledby="next-course-title"
            onMouseEnter={() => {
                clearResumeTimer();
                setPaused(true);
            }}
            onMouseLeave={() => setPaused(false)}
            onFocusCapture={() => {
                clearResumeTimer();
                setPaused(true);
            }}
            onBlurCapture={(event) => {
                if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
                    setPaused(false);
                }
            }}
        >
            <div className="course-hero-viewport">
                <AnimatePresence initial={false} custom={direction} mode="wait">
                    <motion.div
                        key={course.slug}
                        className="course-hero-slide"
                        custom={direction}
                        variants={reduceMotion ? undefined : slideVariants}
                        initial={reduceMotion ? false : "enter"}
                        animate="center"
                        exit={reduceMotion ? undefined : "exit"}
                        transition={{ duration: reduceMotion ? 0 : 0.28, ease: [0.22, 1, 0.36, 1] }}
                        drag={reduceMotion || slides.length < 2 ? false : "x"}
                        dragConstraints={{ left: 0, right: 0 }}
                        dragElastic={0.18}
                        onDragStart={() => {
                            clearResumeTimer();
                            setPaused(true);
                        }}
                        onDragEnd={onDragEnd}
                        style={{ touchAction: "pan-y" }}
                    >
                        <h2 id="next-course-title">{course.title}</h2>
                        <div
                            className="course-hero-cta-wrap"
                            onPointerDown={(event) => event.stopPropagation()}
                        >
                            <AuthGateLink href={course.href} className="lesson-hero-cta">
                                {course.ctaLabel}
                            </AuthGateLink>
                        </div>
                    </motion.div>
                </AnimatePresence>
            </div>
            <ul className="lesson-ticks" aria-label="Course slides">
                {slides.map((slide, i) => (
                    <li key={slide.slug} className={i === active ? "on" : undefined}>
                        <button
                            type="button"
                            className="course-hero-dot"
                            aria-label={`Show ${slide.title}`}
                            aria-current={i === active ? "true" : undefined}
                            onClick={() => {
                                if (i === active) return;
                                goTo(i, i > active ? 1 : -1);
                                pauseBriefly();
                            }}
                        />
                    </li>
                ))}
            </ul>
        </section>
    );
}
