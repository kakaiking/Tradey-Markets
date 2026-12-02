"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { useSession } from "@/lib/sessionContext";

type AuthGateLinkProps = {
    href: string;
    className?: string;
    children: ReactNode;
};

export function AuthGateLink({ href, className, children }: AuthGateLinkProps) {
    const { signedIn, ready } = useSession();

    // Before session is ready, keep the destination href so SSR/hydration match.
    // Once ready and logged out, point at sign-in (prefetchable, no await).
    const targetHref =
        ready && !signedIn
            ? `/account/signin?next=${encodeURIComponent(href)}`
            : href;

    return (
        <Link href={targetHref} className={className}>
            {children}
        </Link>
    );
}
