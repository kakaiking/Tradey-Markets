"use client";

import dynamic from "next/dynamic";
import type { VideoLessonContentMap } from "@/lib/videoLessonContent";
import { VideosFeedSkeleton } from "@/components/VideosFeedSkeleton";

const VideosFeedClient = dynamic(
    () =>
        import("@/components/VideosFeedClient").then((m) => m.VideosFeedClient),
    { loading: () => <VideosFeedSkeleton />, ssr: true }
);

export function VideosFeedLazy({
    lessonContentBySlug,
}: {
    lessonContentBySlug: VideoLessonContentMap;
}) {
    return <VideosFeedClient lessonContentBySlug={lessonContentBySlug} />;
}
