import { useState } from "react";

function ProgressCharts({ weeklyData = [], monthlyData = [] }) {
    const [mode, setMode] = useState("weekly");
    const [hoveredIndex, setHoveredIndex] = useState(null);

    const data = mode === "weekly" ? weeklyData : monthlyData;
    const width = 680;
    const height = 240;
    const padLeft = 44;
    const padRight = 44;
    const padTop = 26;
    const padBottom = 38;
    const innerW = width - padLeft - padRight;
    const innerH = height - padTop - padBottom;

    const maxSub = Math.max(
        1,
        ...data.map((d) => Number(d.submissions) || 0)
    );
    const maxXp = Math.max(
        10,
        ...data.map((d) => Number(d.xpEarned) || 0)
    );

    const totalSubmissions = data.reduce(
        (sum, d) => sum + (Number(d.submissions) || 0),
        0
    );
    const totalXp = data.reduce(
        (sum, d) => sum + (Number(d.xpEarned) || 0),
        0
    );

    const stepX = data.length > 0 ? innerW / data.length : innerW;
    const barW = Math.min(44, Math.max(18, stepX * 0.44));

    const xpPoints = data.map((d, i) => {
        const cx = padLeft + stepX * i + stepX / 2;
        const val = Number(d.xpEarned) || 0;
        const cy = padTop + innerH - (val / maxXp) * innerH;
        return { cx, cy, val };
    });

    const polylineStr = xpPoints
        .map((p) => `${p.cx.toFixed(1)},${p.cy.toFixed(1)}`)
        .join(" ");

    const areaPath =
        xpPoints.length > 0
            ? `M ${xpPoints[0].cx.toFixed(1)},${(padTop + innerH).toFixed(1)} ` +
              xpPoints
                  .map((p) => `L ${p.cx.toFixed(1)},${p.cy.toFixed(1)}`)
                  .join(" ") +
              ` L ${xpPoints[xpPoints.length - 1].cx.toFixed(1)},${(padTop + innerH).toFixed(1)} Z`
            : "";

    const activeItem =
        hoveredIndex !== null && data[hoveredIndex] ? data[hoveredIndex] : null;

    return (
        <section className="dash-panel">
            <div className="dash-panel-header">
                <div>
                    <h2>Progress Analytics</h2>
                    <p>
                        {mode === "weekly" ? "Last 7 days" : "Last 6 months"}:{" "}
                        <strong>{totalSubmissions}</strong> approved task(s) ·{" "}
                        <strong>{totalXp} XP</strong> earned
                    </p>
                </div>

                <div className="chart-toggle" role="tablist" aria-label="Chart range">
                    <button
                        type="button"
                        role="tab"
                        aria-selected={mode === "weekly"}
                        className={mode === "weekly" ? "active" : ""}
                        onClick={() => {
                            setMode("weekly");
                            setHoveredIndex(null);
                        }}
                    >
                        Weekly
                    </button>
                    <button
                        type="button"
                        role="tab"
                        aria-selected={mode === "monthly"}
                        className={mode === "monthly" ? "active" : ""}
                        onClick={() => {
                            setMode("monthly");
                            setHoveredIndex(null);
                        }}
                    >
                        Monthly
                    </button>
                </div>
            </div>

            {data.length === 0 ? (
                <p className="profile-empty">
                    No activity data yet. Complete tasks to see your progress chart!
                </p>
            ) : (
                <div className="progress-chart-wrap">
                    <svg
                        viewBox={`0 0 ${width} ${height}`}
                        className="progress-chart-svg"
                        role="img"
                        aria-label={`${mode} progress chart showing approved submissions and XP earned`}
                    >
                        <defs>
                            <linearGradient id="ctBarGrad" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="0%" stopColor="#4f46e5" />
                                <stop offset="100%" stopColor="#818cf8" stopOpacity="0.75" />
                            </linearGradient>
                            <linearGradient id="ctAreaGrad" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="0%" stopColor="#06b6d4" stopOpacity="0.22" />
                                <stop offset="100%" stopColor="#06b6d4" stopOpacity="0.01" />
                            </linearGradient>
                        </defs>

                        {/* Horizontal grid lines */}
                        {[0, 0.25, 0.5, 0.75, 1].map((t) => {
                            const y = padTop + innerH * (1 - t);
                            const subTick = Math.round(maxSub * t);
                            const xpTick = Math.round(maxXp * t);
                            return (
                                <g key={t}>
                                    <line
                                        x1={padLeft}
                                        y1={y}
                                        x2={width - padRight}
                                        y2={y}
                                        stroke="#e2e8f0"
                                        strokeDasharray={t === 0 ? "none" : "4 4"}
                                    />
                                    <text
                                        x={padLeft - 8}
                                        y={y + 4}
                                        textAnchor="end"
                                        fontSize="11"
                                        fill="#64748b"
                                    >
                                        {subTick}
                                    </text>
                                    <text
                                        x={width - padRight + 8}
                                        y={y + 4}
                                        textAnchor="start"
                                        fontSize="11"
                                        fill="#0891b2"
                                    >
                                        {xpTick}
                                    </text>
                                </g>
                            );
                        })}

                        {/* Axis headers */}
                        <text x={padLeft} y={14} fontSize="10.5" fill="#4f46e5" fontWeight="700">
                            Tasks
                        </text>
                        <text
                            x={width - padRight}
                            y={14}
                            textAnchor="end"
                            fontSize="10.5"
                            fill="#0891b2"
                            fontWeight="700"
                        >
                            XP
                        </text>

                        {/* XP area under line */}
                        {areaPath && <path d={areaPath} fill="url(#ctAreaGrad)" />}

                        {/* Submission bars */}
                        {data.map((d, i) => {
                            const subVal = Number(d.submissions) || 0;
                            const barH = (subVal / maxSub) * innerH;
                            const x = padLeft + stepX * i + (stepX - barW) / 2;
                            const y = padTop + innerH - barH;
                            const isHovered = hoveredIndex === i;

                            return (
                                <g
                                    key={d.date || d.monthKey || i}
                                    onMouseEnter={() => setHoveredIndex(i)}
                                    onMouseLeave={() => setHoveredIndex(null)}
                                    onClick={() =>
                                        setHoveredIndex((prev) =>
                                            prev === i ? null : i
                                        )
                                    }
                                    style={{ cursor: "pointer" }}
                                >
                                    {/* Hover zone */}
                                    <rect
                                        x={padLeft + stepX * i}
                                        y={padTop}
                                        width={stepX}
                                        height={innerH + 24}
                                        fill={
                                            isHovered
                                                ? "rgba(79, 70, 229, 0.06)"
                                                : "transparent"
                                        }
                                        rx="6"
                                    />
                                    <rect
                                        x={x}
                                        y={subVal > 0 ? y : padTop + innerH - 2}
                                        width={barW}
                                        height={subVal > 0 ? barH : 2}
                                        rx="6"
                                        fill={
                                            subVal > 0
                                                ? isHovered
                                                    ? "#4338ca"
                                                    : "url(#ctBarGrad)"
                                                : "#cbd5e1"
                                        }
                                    />
                                    <text
                                        x={padLeft + stepX * i + stepX / 2}
                                        y={height - 14}
                                        textAnchor="middle"
                                        fontSize="11.5"
                                        fontWeight={isHovered ? "700" : "600"}
                                        fill={isHovered ? "#0f172a" : "#64748b"}
                                    >
                                        {d.label}
                                    </text>
                                </g>
                            );
                        })}

                        {/* XP Trend Line */}
                        {xpPoints.length > 1 && (
                            <polyline
                                points={polylineStr}
                                fill="none"
                                stroke="#06b6d4"
                                strokeWidth="2.5"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                            />
                        )}

                        {/* XP Dots */}
                        {xpPoints.map((p, i) => (
                            <circle
                                key={`dot-${i}`}
                                cx={p.cx}
                                cy={p.cy}
                                r={hoveredIndex === i ? 6 : 4}
                                fill="#ffffff"
                                stroke="#06b6d4"
                                strokeWidth="2.5"
                                pointerEvents="none"
                            />
                        ))}
                    </svg>
                </div>
            )}

            <div
                style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    flexWrap: "wrap",
                    gap: "12px",
                    marginTop: "10px"
                }}
            >
                <div className="chart-legend" style={{ marginTop: 0 }}>
                    <span className="chart-legend-item">
                        <span className="legend-dot" style={{ background: "#4f46e5" }} />
                        Approved Tasks
                    </span>
                    <span className="chart-legend-item">
                        <span className="legend-dot" style={{ background: "#06b6d4" }} />
                        XP Earned
                    </span>
                </div>

                <div
                    aria-live="polite"
                    style={{
                        fontSize: "13px",
                        color: "#334155",
                        fontWeight: 600,
                        minHeight: "20px"
                    }}
                >
                    {activeItem ? (
                        <>
                            {activeItem.fullDate || activeItem.label}:{" "}
                            <span style={{ color: "#4f46e5" }}>
                                {activeItem.submissions} task(s)
                            </span>{" "}
                            ·{" "}
                            <span style={{ color: "#0891b2" }}>
                                {activeItem.xpEarned} XP
                            </span>{" "}
                            ·{" "}
                            <span style={{ color: "#b45309" }}>
                                {activeItem.pointsEarned} pts
                            </span>
                        </>
                    ) : (
                        <span style={{ color: "#94a3b8" }}>
                            Tap or hover a bar for details
                        </span>
                    )}
                </div>
            </div>
        </section>
    );
}

export default ProgressCharts;
