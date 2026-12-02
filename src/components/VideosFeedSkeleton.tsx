export function VideosFeedSkeleton() {
    return (
        <div
            className="videos-feed-skeleton"
            style={{
                height: "100%",
                minHeight: "100dvh",
                background: "#0a0a0a",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
            }}
            aria-busy="true"
            aria-label="Loading videos"
        >
            <div
                style={{
                    width: 40,
                    height: 40,
                    borderRadius: "999px",
                    border: "2px solid rgba(255,255,255,0.2)",
                    borderTopColor: "rgba(255,255,255,0.85)",
                    animation: "spin 0.7s linear infinite",
                }}
            />
            <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
        </div>
    );
}
