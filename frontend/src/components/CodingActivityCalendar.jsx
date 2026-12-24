
import { useMemo, useState } from "react";
import "./CodingActivityCalendar.css";

function getDateKey(date) {
    return [
        date.getUTCFullYear(),
        String(date.getUTCMonth() + 1).padStart(2, "0"),
        String(date.getUTCDate()).padStart(2, "0"),
    ].join("-");
}

function CodingActivityCalendar({ activities = [] }) {
    const [selectedDay, setSelectedDay] = useState(null);

    const { weeks, activityMap, todayKey } = useMemo(() => {
        const map = new Map();

        activities.forEach((activity) => {
            if (activity.date) {
                map.set(
                    activity.date,
                    (map.get(activity.date) || 0) +
                        Number(activity.count || 0)
                );
            }
        });

        const today = new Date();
        const todayUTC = new Date(
            Date.UTC(
                today.getFullYear(),
                today.getMonth(),
                today.getDate()
            )
        );

        // Start on Sunday, approximately 12 months ago.
        const start = new Date(todayUTC);
        start.setUTCDate(start.getUTCDate() - 364);
        start.setUTCDate(
            start.getUTCDate() - start.getUTCDay()
        );

        const allDays = [];
        const cursor = new Date(start);

        while (cursor <= todayUTC) {
            allDays.push({
                date: getDateKey(cursor),
                count: map.get(getDateKey(cursor)) || 0,
                label: cursor.toLocaleDateString("en-IN", {
                    timeZone: "UTC",
                    day: "numeric",
                    month: "short",
                    year: "numeric",
                }),
                month: cursor.toLocaleDateString("en-IN", {
                    timeZone: "UTC",
                    month: "short",
                }),
                dayOfWeek: cursor.getUTCDay(),
            });

            cursor.setUTCDate(cursor.getUTCDate() + 1);
        }

        const groupedWeeks = [];

        for (let i = 0; i < allDays.length; i += 7) {
            groupedWeeks.push(allDays.slice(i, i + 7));
        }

        return {
            weeks: groupedWeeks,
            activityMap: map,
            todayKey: getDateKey(todayUTC),
        };
    }, [activities]);

    function getLevel(count) {
        if (count === 0) return "level-0";
        if (count === 1) return "level-1";
        if (count <= 3) return "level-2";
        if (count <= 5) return "level-3";
        return "level-4";
    }

    const totalSubmissions = [...activityMap.values()].reduce(
        (total, count) => total + count,
        0
    );

    const activeDays = [...activityMap.values()].filter(
        (count) => count > 0
    ).length;

    return (
        <section className="profile-section coding-calendar">
            <h2>Coding Activity</h2>

            <p className="calendar-description">
                Your approved task submissions over the last year.
            </p>

            <div className="calendar-summary">
                <strong>{activeDays} active days</strong>
                <span>{totalSubmissions} approved submissions</span>
            </div>

            <p className="calendar-swipe-hint" aria-hidden="true">
                ← Swipe horizontally to view the full year →
            </p>
            <div className="calendar-scroll">
                <div className="calendar-months">
                    {weeks.map((week, index) => {
                        const firstDay = week[0];

                        const showMonth =
                            index === 0 ||
                            firstDay?.date.slice(5, 7) !==
                                weeks[index - 1]?.[0]?.date.slice(5, 7);

                        return (
                            <span
                                className="calendar-month"
                                key={index}
                            >
                                {showMonth ? firstDay?.month : ""}
                            </span>
                        );
                    })}
                </div>

                <div
                    className="calendar-grid"
                    role="group"
                    aria-label="Coding activity for the last year"
                >
                    {weeks.map((week, weekIndex) => (
                        <div
                            className="calendar-week"
                            key={weekIndex}
                        >
                            {Array.from({ length: 7 }).map(
                                (_, dayIndex) => {
                                    const day = week[dayIndex];

                                    if (!day) {
                                        return (
                                            <span
                                                className="calendar-day calendar-placeholder"
                                                key={dayIndex}
                                            />
                                        );
                                    }

                                    const selected =
                                        selectedDay?.date === day.date;

                                    return (
                                        <button
                                            type="button"
                                            key={day.date}
                                            className={[
                                                "calendar-day",
                                                getLevel(day.count),
                                                selected
                                                    ? "calendar-day-selected"
                                                    : "",
                                            ].join(" ")}
                                            title={`${day.count} approved submission(s) on ${day.label}`}
                                            aria-label={`${day.count} approved submissions on ${day.label}`}
                                            aria-pressed={selected}
                                            onClick={() =>
                                                setSelectedDay(day)
                                            }
                                        />
                                    );
                                }
                            )}
                        </div>
                    ))}
                </div>
            </div>

            <div className="calendar-legend">
                <span>Less</span>
                {[0, 1, 2, 4, 6].map((count) => (
                    <span
                        key={count}
                        className={`calendar-day ${getLevel(count)}`}
                        aria-hidden="true"
                    />
                ))}
                <span>More</span>
            </div>

            <div className="calendar-selected-day" aria-live="polite">
                {selectedDay ? (
                    <p>
                        <strong>{selectedDay.label}:</strong>{" "}
                        {selectedDay.count} approved submission(s)
                    </p>
                ) : (
                    <p>Select a square to see that day's activity.</p>
                )}
            </div>
        </section>
    );
}

export default CodingActivityCalendar;
