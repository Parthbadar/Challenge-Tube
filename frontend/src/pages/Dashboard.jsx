import { useEffect, useState, useCallback } from "react";
import { Link } from "react-router-dom";
import API, { extractErrorMessage } from "../services/api";
import CodingActivityCalendar from "../components/CodingActivityCalendar";
import ProgressCharts from "../components/ProgressCharts";
import { LoadingState, ErrorState, EmptyState } from "../components/UIStates";
import {
    ZapIcon,
    AwardIcon,
    FlameIcon,
    CheckCircleIcon,
    TargetIcon,
    LockIcon,
    ArrowRightIcon
} from "../components/Icons";

function Dashboard() {
    const [profile, setProfile] = useState(null);
    const [challenges, setChallenges] = useState([]);
    const [analytics, setAnalytics] = useState(null);
    const [analyticsWarning, setAnalyticsWarning] = useState("");
    const [badges, setBadges] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const fetchDashboardData = useCallback(async () => {
        const token = localStorage.getItem("token");
        if (!token) {
            setError("Please sign in to view your dashboard.");
            setLoading(false);
            return;
        }

        setLoading(true);
        setError("");
        setAnalyticsWarning("");

        try {
            const results = await Promise.allSettled([
                API.get("/users/profile"),
                API.get("/challenges/my-challenges"),
                API.get("/users/achievements"),
                API.get("/users/dashboard-analytics")
            ]);

            if (results[0].status !== "fulfilled") {
                throw results[0].reason;
            }

            setProfile(results[0].value.data);
            setChallenges(
                results[1].status === "fulfilled" && Array.isArray(results[1].value.data)
                    ? results[1].value.data
                    : []
            );
            setBadges(
                results[2].status === "fulfilled" && Array.isArray(results[2].value.data?.badges)
                    ? results[2].value.data.badges
                    : []
            );

            if (results[3].status === "fulfilled") {
                setAnalytics(results[3].value.data);
            } else {
                setAnalytics(null);
                setAnalyticsWarning(
                    extractErrorMessage(
                        results[3].reason,
                        "Analytics could not be loaded."
                    )
                );
            }
        } catch (err) {
            setError(
                extractErrorMessage(err, "Failed to load dashboard data.")
            );
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchDashboardData();
    }, [fetchDashboardData]);

    if (loading) {
        return (
            <div className="dashboard-page">
                <LoadingState message="Loading dashboard..." />
            </div>
        );
    }

    if (error) {
        return (
            <div className="dashboard-page">
                <ErrorState
                    title="Dashboard Unavailable"
                    message={error}
                    onRetry={
                        localStorage.getItem("token")
                            ? fetchDashboardData
                            : undefined
                    }
                    action={
                        !localStorage.getItem("token") ? (
                            <Link to="/login" className="btn-primary">
                                Sign in
                            </Link>
                        ) : null
                    }
                />
            </div>
        );
    }

    const stats = analytics?.learningStats || {};
    const totalXP = Math.max(0, Number(profile?.xp ?? stats.totalXP) || 0);
    const currentLevel = Math.floor(totalXP / 100) + 1;
    const xpIntoLevel = totalXP % 100;
    const xpToNextLevel = 100 - xpIntoLevel;
    const unlockedBadges = badges.filter((badge) => badge.unlocked).length;
    const progressData = analytics?.challengeProgress || {};
    const achievementHistory = analytics?.achievementHistory || [];

    return (
        <div className="dashboard-page">
            {/* Hero Overview */}
            <section className="dash-hero">
                <div className="dash-hero-top">
                    <div>
                        <h1>Welcome back, {profile?.username || "Learner"}</h1>
                        <p>
                            Overview of your weekly output, coding consistency, milestones, and earned certificates.
                        </p>
                        <div className="dash-hero-actions">
                            <Link to="/challenges" className="btn-accent">
                                Browse Challenges
                                <ArrowRightIcon size={15} />
                            </Link>
                            <Link to="/certificates" className="btn-outline-light">
                                Certificates ({stats.certificatesEarned || 0})
                            </Link>
                            <Link to="/leaderboard" className="btn-outline-light">
                                Leaderboard
                            </Link>
                        </div>
                    </div>

                    <div className="dash-level-badge">
                        <strong>LEVEL {currentLevel}</strong>
                        <span className="tabular-nums">{totalXP} Total XP</span>
                    </div>
                </div>

                <div className="dash-xp-bar-wrap">
                    <div className="dash-xp-bar-labels">
                        <strong>Level {currentLevel} Progress</strong>
                        <span className="tabular-nums">
                            {xpIntoLevel} / 100 XP · {xpToNextLevel} XP remaining
                        </span>
                    </div>
                    <div
                        className="dash-xp-track"
                        role="progressbar"
                        aria-valuenow={xpIntoLevel}
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-label="Level XP progress"
                    >
                        <div
                            className="dash-xp-fill"
                            style={{ width: `${xpIntoLevel}%` }}
                        />
                    </div>
                </div>
            </section>

            {analyticsWarning && (
                <div className="form-message" role="alert" style={{ marginBottom: "20px" }}>
                    {analyticsWarning}
                </div>
            )}

            {/* Learning Statistics */}
            <section className="dashboard-stats-grid" aria-label="Learning statistics">
                <div className="stat-tile">
                    <div className="stat-tile-top">
                        <span className="stat-tile-label">Total XP</span>
                        <ZapIcon size={17} style={{ color: "#4338ca" }} />
                    </div>
                    <div className="stat-tile-value">{totalXP}</div>
                    <div className="stat-tile-sub tabular-nums">
                        Avg {stats.avgXpPerActiveDay || 0} XP / active day
                    </div>
                </div>

                <div className="stat-tile">
                    <div className="stat-tile-top">
                        <span className="stat-tile-label">Total Points</span>
                        <AwardIcon size={17} style={{ color: "#0f172a" }} />
                    </div>
                    <div className="stat-tile-value">{profile?.points || 0}</div>
                    <div className="stat-tile-sub tabular-nums">
                        {stats.approvedSubmissions || 0} approved submissions
                    </div>
                </div>

                <div className="stat-tile">
                    <div className="stat-tile-top">
                        <span className="stat-tile-label">Current Streak</span>
                        <FlameIcon size={17} style={{ color: "#b45309" }} />
                    </div>
                    <div className="stat-tile-value">{stats.currentStreak || 0}d</div>
                    <div className="stat-tile-sub tabular-nums">
                        Longest: {stats.longestStreak || 0} days
                    </div>
                </div>

                <div className="stat-tile">
                    <div className="stat-tile-top">
                        <span className="stat-tile-label">Approval Rate</span>
                        <CheckCircleIcon size={17} style={{ color: "#059669" }} />
                    </div>
                    <div className="stat-tile-value">{stats.approvalRate || 0}%</div>
                    <div className="stat-tile-sub tabular-nums">
                        {stats.pendingSubmissions || 0} pending · {stats.totalSubmissions || 0} total
                    </div>
                </div>

                <div className="stat-tile">
                    <div className="stat-tile-top">
                        <span className="stat-tile-label">Challenges</span>
                        <TargetIcon size={17} style={{ color: "#475569" }} />
                    </div>
                    <div className="stat-tile-value">{challenges.length}</div>
                    <div className="stat-tile-sub tabular-nums">
                        {stats.completedChallenges || 0} completed
                    </div>
                </div>

                <div className="stat-tile">
                    <div className="stat-tile-top">
                        <span className="stat-tile-label">Certificates</span>
                        <AwardIcon size={17} style={{ color: "#b48f1f" }} />
                    </div>
                    <div className="stat-tile-value">{stats.certificatesEarned || 0}</div>
                    <div className="stat-tile-sub">PDF export available</div>
                </div>
            </section>

            {/* Weekly & Monthly Charts */}
            <ProgressCharts
                weeklyData={analytics?.weeklyProgress || []}
                monthlyData={analytics?.monthlyProgress || []}
            />

            {/* Coding Activity + Achievement History */}
            <div className="dash-two-col">
                <div className="dash-panel" style={{ marginBottom: 0 }}>
                    <CodingActivityCalendar
                        activities={analytics?.codingActivities || []}
                    />
                </div>

                <section className="dash-panel" style={{ marginBottom: 0 }}>
                    <div className="dash-panel-header">
                        <div>
                            <h2>Achievement History</h2>
                            <p>Certificates, badges, and approved milestones</p>
                        </div>
                    </div>

                    {achievementHistory.length === 0 ? (
                        <p className="profile-empty">
                            Complete tasks and challenges to populate your milestone timeline.
                        </p>
                    ) : (
                        <div className="history-timeline">
                            {achievementHistory.map((item) => (
                                <div className="history-item" key={item.id}>
                                    <div className="history-item-icon" style={{ color: "#0f172a" }}>
                                        {item.category === "certificate" ? (
                                            <AwardIcon size={17} />
                                        ) : item.category === "badge" ? (
                                            <ZapIcon size={17} />
                                        ) : (
                                            <CheckCircleIcon size={17} style={{ color: "#059669" }} />
                                        )}
                                    </div>
                                    <div className="history-item-body">
                                        <strong>{item.title}</strong>
                                        <p>{item.description}</p>
                                        <small>
                                            {item.date
                                                ? new Date(item.date).toLocaleDateString(
                                                      "en-US",
                                                      {
                                                          month: "short",
                                                          day: "numeric",
                                                          year: "numeric"
                                                      }
                                                  )
                                                : "Recent"}
                                        </small>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </section>
            </div>

            {/* Active Challenges */}
            <section className="dash-panel">
                <div className="dash-panel-header">
                    <div>
                        <h2>Enrolled Challenges</h2>
                        <p>Track completion progress across active tracks</p>
                    </div>
                    <Link to="/challenges" className="btn-secondary">
                        Browse All
                    </Link>
                </div>

                {challenges.length === 0 ? (
                    <EmptyState
                        icon={<TargetIcon size={30} />}
                        title="No enrolled challenges"
                        message="Enroll in a challenge to begin submitting tasks and earning XP."
                        action={
                            <Link to="/challenges" className="btn-primary">
                                Browse Challenges
                            </Link>
                        }
                    />
                ) : (
                    challenges.map((challenge) => {
                        const progress = progressData[challenge._id];
                        const pct = Math.min(
                            100,
                            Math.max(0, Number(progress?.progressPercentage) || 0)
                        );
                        const isComplete =
                            progress?.totalTasks > 0 && pct >= 100;

                        return (
                            <div className="my-challenge-card" key={challenge._id}>
                                <div className="my-challenge-card-head">
                                    <div>
                                        <span className="category">
                                            {challenge.category}
                                        </span>
                                        <h3>{challenge.title}</h3>
                                        <p>{challenge.description}</p>
                                    </div>
                                    <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                                        {isComplete && (
                                            <Link to="/certificates" className="btn-accent">
                                                View Certificate
                                            </Link>
                                        )}
                                        <Link
                                            to={`/challenges/${challenge._id}`}
                                            className="btn-secondary"
                                        >
                                            Open
                                            <ArrowRightIcon size={14} />
                                        </Link>
                                    </div>
                                </div>

                                {progress && (
                                    <div style={{ marginTop: "14px" }}>
                                        <div className="progress-info">
                                            <span className="tabular-nums">
                                                {progress.completedTasks} /{" "}
                                                {progress.totalTasks} tasks approved
                                            </span>
                                            <strong className="tabular-nums">{pct}%</strong>
                                        </div>
                                        <div className="progress-bar">
                                            <div
                                                className="progress-fill"
                                                style={{ width: `${pct}%` }}
                                            />
                                        </div>
                                    </div>
                                )}
                            </div>
                        );
                    })
                )}
            </section>

            {/* Milestones / Badges */}
            <section className="dash-panel">
                <div className="dash-panel-header">
                    <div>
                        <h2>Milestones &amp; Badges</h2>
                        <p className="tabular-nums">
                            {unlockedBadges} of {badges.length} unlocked
                        </p>
                    </div>
                </div>

                {badges.length === 0 ? (
                    <p className="profile-empty">No badges available yet.</p>
                ) : (
                    <div className="achievements-grid">
                        {badges.map((badge) => {
                            const progressPct = Math.min(
                                100,
                                Math.max(
                                    0,
                                    (badge.progress / badge.requirement) * 100
                                )
                            );
                            return (
                                <div
                                    className={`achievement-card ${
                                        badge.unlocked ? "unlocked" : "locked"
                                    }`}
                                    key={badge.id}
                                >
                                    <div
                                        className="pro-icon-box"
                                        style={{
                                            margin: "0 auto 12px",
                                            color: badge.unlocked ? "#0f172a" : "#64748b",
                                            background: badge.unlocked ? "#f1f5f9" : "#ffffff"
                                        }}
                                    >
                                        {badge.unlocked ? (
                                            <AwardIcon size={20} />
                                        ) : (
                                            <LockIcon size={18} />
                                        )}
                                    </div>
                                    <h3>{badge.name}</h3>
                                    <p>{badge.description}</p>
                                    <div className="progress-bar" style={{ height: "6px", margin: "12px 0" }}>
                                        <div
                                            className="progress-fill"
                                            style={{
                                                width: `${progressPct}%`,
                                                background: badge.unlocked
                                                    ? "#0f172a"
                                                    : "#94a3b8"
                                            }}
                                        />
                                    </div>
                                    <p className="tabular-nums" style={{ fontWeight: 600, fontSize: "12px", color: badge.unlocked ? "#059669" : "#64748b" }}>
                                        {badge.unlocked
                                            ? "Unlocked"
                                            : `${badge.progress} / ${badge.requirement} ${badge.type === "xp" ? "XP" : "tasks"}`}
                                    </p>
                                </div>
                            );
                        })}
                    </div>
                )}
            </section>
        </div>
    );
}

export default Dashboard;
