import { Suspense } from "react";
import { QuestionCardsClient } from "@/components/QuestionCardsClient";
import { getCachedQuestionCardTree } from "@/lib/catalogCache";

type CardTree = Awaited<ReturnType<typeof getCachedQuestionCardTree>>;
type GradeRow = CardTree[number];
type LessonRow = GradeRow["lessons"][number];
type SectionRow = LessonRow["sections"][number];

async function QuestionCardsDeck() {
    let grades: CardTree = [];

    try {
        grades = await getCachedQuestionCardTree();
    } catch (err) {
        console.error("Failed to query grades/lessons in QuestionCardsPage:", err);
    }

    const formattedGrades = grades.map((g: GradeRow) => ({
        id: g.id,
        title: g.title,
        lessons: (g.lessons || []).map((l: LessonRow) => ({
            id: l.id,
            slug: l.slug,
            title: l.title,
            gradeId: l.gradeId,
            sections: (l.sections || []).map((s: SectionRow) => ({
                id: s.id,
                title: s.title,
                text: s.text,
                visualType: "default",
                order: s.order,
                questionCards: s.questionCards || [],
            })),
        })),
    }));

    return <QuestionCardsClient grades={formattedGrades} />;
}

export default function QuestionCardsPage() {
    return (
        <div className="question-cards-page w-full h-full min-h-0 flex flex-col text-[var(--ink)]">
            <Suspense
                fallback={
                    <div className="w-full max-w-[620px] mx-auto text-center py-20">
                        <div className="w-12 h-12 rounded-full border border-[var(--line)] border-t-[var(--highlighter)] animate-spin mx-auto mb-4" />
                        <p className="status text-sm">Loading deck modules...</p>
                    </div>
                }
            >
                <QuestionCardsDeck />
            </Suspense>
        </div>
    );
}
