import { Suspense } from "react";
import { VideosFeedLazy } from "@/components/VideosFeedLazy";
import { VideosFeedSkeleton } from "@/components/VideosFeedSkeleton";
import { loadVideoLessonContent } from "@/lib/videoLessonContent";

async function VideosFeed() {
    const lessonContentBySlug = await loadVideoLessonContent();
    return <VideosFeedLazy lessonContentBySlug={lessonContentBySlug} />;
}

export default function VideosPage() {
    return (
        <Suspense fallback={<VideosFeedSkeleton />}>
            <VideosFeed />
        </Suspense>
    );
}
