import { BrandLogo } from "@/components/BrandLogo";
// import { HomeExplore } from "@/components/HomeExplore"; // Quick actions — restore when needed
import { HomeNewsFeed } from "@/components/HomeNewsFeed";
import { CourseHero } from "@/components/CourseHero";
import { getCoursesForRequest } from "@/lib/nextCourse";

export default async function HomePage() {
    const { courses } = await getCoursesForRequest();

    return (
        <div className="home-app">
            <div className="home-brand-row">
                <BrandLogo href={null} size="hero" className="home-brand-logo" priority />
            </div>

            <CourseHero courses={courses} />

            {/* <HomeExplore /> */}
            <HomeNewsFeed />
        </div>
    );
}
