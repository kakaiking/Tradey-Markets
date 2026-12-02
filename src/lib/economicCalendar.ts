export type EconomicEvent = {
    id: string;
    title: string;
    currency: string;
    impact: "high" | "medium" | "low" | "holiday";
    time: string;
    ts: number;
    forecast: string;
    previous: string;
    actual: string;
    status: string;
};

export type EconomicCalendarResponse = {
    source: string;
    serverTime: string | null;
    generatedAt: string | null;
    count: number;
    events: EconomicEvent[];
};
