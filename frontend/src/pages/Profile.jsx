import { useEffect, useState, useCallback } from "react";
import { Link } from "react-router-dom";
import API, { extractErrorMessage } from "../services/api";
import CodingActivityCalendar from "../components/CodingActivityCalendar";
import { LoadingState, ErrorState } from "../components/UIStates";
import { CertificateModal } from "../components/CertificatePreview";
import { downloadCertificatePdf } from "../utils/certificatePdf";
import {
    AwardIcon,
    FlameIcon,
    CalendarIcon,
    TargetIcon,
    CheckCircleIcon,
    XCircleIcon,
    BellIcon,
    ZapIcon,
    DownloadIcon,
    EyeIcon,
    ArrowRightIcon
} from "../components/Icons";

function getArray(data, key) {
    if (Array.isArray(data)) return data;
    if (Array.isArray(data?.[key])) return data[key];
    return [];
}

function getActivityIcon(type) {
    if (type === "approved") {
        return <CheckCircleIcon size={16} style={{ color: "#059669" }} />;
    }
    if (type === "rejected") {
        return <XCircleIcon size={16} style={{ color: "#be123c" }} />;
    }
    if (type === "certificate") {
        return <AwardIcon size={16} style={{ color: "#b48f1f" }} />;
    }
    if (type === "badge") {
        return <ZapIcon size={16} style={{ color: "#4338ca" }} />;
    }
    return <BellIcon size={16} style={{ color: "#475569" }} />;
}

function Profile() {
    const [user, setUser] = useState(null);
    const [challenges, setChallenges] = useState([]);
    const [certificates, setCertificates] = useState([]);
    const [notifications, setNotifications] = useState([]);
    const [streak, setStreak] = useState({
        currentStreak: 0,
        longestStreak: 0,
        totalActiveDays: 0,
        activities: []
    });
    const [loading, setLoading] = useState(true);
    const [errors, setErrors] = useState([]);
    const [selectedCert, setSelectedCert] = useState(null);

    const fetchProfileData = useCallback(async () => {
        const token = localStorage.getItem("token");

        if (!token) {
            setErrors(["Please sign in to view your profile."]);
            setLoading(false);
            return;
        }

        setLoading(true);
        const results = await Promise.allSettled([
            API.get("/users/profile"),
            API.get("/challenges/my-challenges"),
            API.get("/notifications"),
            API.get("/streaks/me"),
            API.get("/certificates/my")
        ]);

        const messages = [];

        if (results[0].status === "fulfilled") {
            const data = results[0].value.data;
            setUser(data.user || data.profile || data);
        } else {
            messages.push(
                extractErrorMessage(
                    results[0].reason,
                    "Could not load profile details."
                )
            );
        }

        if (results[1].status === "fulfilled") {
            setChallenges(getArray(results[1].value.data, "challenges"));
        } else {
            messages.push("Could not load enrolled challenges.");
        }

        if (results[2].status === "fulfilled") {
            setNotifications(getArray(results[2].value.data, "notifications"));
        } else {
            messages.push("Could not load recent activity.");
        }

        if (results[3].status === "fulfilled") {
            const data = results[3].value.data;
            setStreak({
                currentStreak: Number(data.currentStreak) || 0,
                longestStreak: Number(data.longestStreak) || 0,
                totalActiveDays: Number(data.totalActiveDays) || 0,
                activities: Array.isArray(data.activities) ? data.activities : []
            });
        } else {
            messages.push("Could not load coding streak.");
        }

        if (results[4].status === "fulfilled") {
            setCertificates(
                Array.isArray(results[4].value.data) ? results[4].value.data : []
            );
        }

        setErrors(messages);
        setLoading(false);
    }, []);

    useEffect(() => {
        fetchProfileData();
    }, [fetchProfileData]);

    if (loading) {
        return (
            <div className="profile-page">
                <LoadingState message="Loading profile..." />
            </div>
        );
    }

    if (!user) {
        return (
            <div className="profile-page">
                <ErrorState
                    title="Profile Unavailable"
                    message={errors[0] || "Unable to load your profile."}
                    onRetry={
                        localStorage.getItem("token") ? fetchProfileData : undefined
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

    const username = user.username || user.name || "User";
    const points = user.points ?? user.totalPoints ?? user.score ?? 0;
    const totalXP = Math.max(0, Number(user.xp) || 0);
    const level = user.level || Math.floor(totalXP / 100) + 1;

    // Count completed challenges accurately using issued certificates
    const completedCount = certificates.length;

    const recentActivity = [...notifications]
        .sort(
            (a, b) =>
                new Date(b.createdAt || 0) - new Date(a.createdAt || 0)
        )
        .slice(0, 6);

    return (
        <div className="profile-page">
            {/* Profile Header */}
            <section className="profile-hero">
                <div className="profile-avatar">
                    {username.charAt(0).toUpperCase()}
                </div>

                <div className="profile-heading" style={{ flex: 1 }}>
                    <h1>{username}</h1>
                    <p>{user.email || "ChallengeTube member"}</p>
                    <p className="tabular-nums" style={{ marginTop: "6px", color: "#a5b4fc", fontWeight: 600 }}>
                        Level {level} · {totalXP} XP · Member since{" "}
                        {user.createdAt
                            ? new Date(user.createdAt).toLocaleDateString("en-US", {
                                  month: "short",
                                  day: "numeric",
                                  year: "numeric"
                              })
                            : "—"}
                    </p>
                </div>

                <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
                    <Link to="/dashboard" className="btn-outline-light">
                        Dashboard
                        <ArrowRightIcon size={14} />
                    </Link>
                    <Link to="/certificates" className="btn-accent">
                        Certificates ({completedCount})
                    </Link>
                </div>
            </section>

            {errors.length > 0 && (
                <div className="profile-notice" role="alert">
                    {errors.map((err) => (
                        <p key={err}>{err}</p>
                    ))}
                </div>
            )}

            {/* Primary Statistics */}
            <section className="dashboard-stats-grid" style={{ marginTop: "22px" }} aria-label="Profile overview statistics">
                <div className="stat-tile">
                    <div className="stat-tile-top">
                        <span className="stat-tile-label">Total Points</span>
                        <AwardIcon size={17} style={{ color: "#0f172a" }} />
                    </div>
                    <div className="stat-tile-value">{points}</div>
                    <div className="stat-tile-sub tabular-nums">{totalXP} total XP</div>
                </div>

                <div className="stat-tile">
                    <div className="stat-tile-top">
                        <span className="stat-tile-label">Completed</span>
                        <CheckCircleIcon size={17} style={{ color: "#059669" }} />
                    </div>
                    <div className="stat-tile-value">{completedCount}</div>
                    <div className="stat-tile-sub">Certificates issued</div>
                </div>

                <div className="stat-tile">
                    <div className="stat-tile-top">
                        <span className="stat-tile-label">Enrolled</span>
                        <TargetIcon size={17} style={{ color: "#4338ca" }} />
                    </div>
                    <div className="stat-tile-value">{challenges.length}</div>
                    <div className="stat-tile-sub">Active &amp; completed</div>
                </div>

                <div className="stat-tile">
                    <div className="stat-tile-top">
                        <span className="stat-tile-label">Current Streak</span>
                        <FlameIcon size={17} style={{ color: "#b45309" }} />
                    </div>
                    <div className="stat-tile-value">{streak.currentStreak}d</div>
                    <div className="stat-tile-sub tabular-nums">
                        Longest: {streak.longestStreak}d
                    </div>
                </div>

                <div className="stat-tile">
                    <div className="stat-tile-top">
                        <span className="stat-tile-label">Active Days</span>
                        <CalendarIcon size={17} style={{ color: "#475569" }} />
                    </div>
                    <div className="stat-tile-value">{streak.totalActiveDays}</div>
                    <div className="stat-tile-sub">Last 12 months</div>
                </div>
            </section>

            {/* Coding Activity Heatmap */}
            <section className="dash-panel">
                <CodingActivityCalendar activities={streak.activities} />
            </section>

            {/* Completed Challenges & Certificates */}
            <section className="dash-panel">
                <div className="dash-panel-header">
                    <div>
                        <h2>Completed Challenges</h2>
                        <p>Verified completions with downloadable PDF certificates</p>
                    </div>
                    <Link to="/certificates" className="btn-secondary">
                        All Certificates
                    </Link>
                </div>

                {certificates.length === 0 ? (
                    <p className="profile-empty">
                        No completed challenges yet. Complete all tasks in a challenge to earn a certificate.
                    </p>
                ) : (
                    <div className="profile-challenge-list">
                        {certificates.map((cert) => (
                            <div
                                className="profile-challenge-card"
                                key={cert._id}
                                style={{
                                    justifyContent: "space-between",
                                    alignItems: "center",
                                    flexWrap: "wrap"
                                }}
                            >
                                <div style={{ display: "flex", gap: "12px", alignItems: "flex-start" }}>
                                    <div className="history-item-icon" style={{ color: "#b48f1f" }}>
                                        <AwardIcon size={18} />
                                    </div>
                                    <div>
                                        <h3 style={{ fontSize: "16px", marginBottom: "3px" }}>
                                            {cert.challengeTitle}
                                        </h3>
                                        <p style={{ fontSize: "13px", color: "#64748b", margin: 0 }}>
                                            {cert.challengeCategory} · ID{" "}
                                            <span style={{ fontFamily: "ui-monospace, Consolas, monospace" }}>
                                                {cert.certificateCode}
                                            </span>{" "}
                                            · Completed{" "}
                                            {new Date(cert.completedAt).toLocaleDateString("en-US", {
                                                month: "short",
                                                day: "numeric",
                                                year: "numeric"
                                            })}
                                        </p>
                                    </div>
                                </div>

                                <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                                    <button
                                        type="button"
                                        className="btn-secondary"
                                        style={{ padding: "8px 14px", fontSize: "13px" }}
                                        onClick={() => setSelectedCert(cert)}
                                    >
                                        <EyeIcon size={14} />
                                        Preview
                                    </button>
                                    <button
                                        type="button"
                                        className="btn-primary"
                                        style={{ padding: "8px 14px", fontSize: "13px" }}
                                        onClick={() => downloadCertificatePdf(cert)}
                                    >
                                        <DownloadIcon size={14} />
                                        PDF
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </section>

            {/* Profile Details + Recent Activity */}
            <div className="dash-two-col">
                <section className="dash-panel" style={{ marginBottom: 0 }}>
                    <div className="dash-panel-header">
                        <div>
                            <h2>Account Details</h2>
                            <p>Basic member information</p>
                        </div>
                    </div>

                    <div className="profile-details">
                        <div>
                            <span>Username</span>
                            <strong>{username}</strong>
                        </div>
                        <div>
                            <span>Email</span>
                            <strong>{user.email || "Not provided"}</strong>
                        </div>
                        <div>
                            <span>Level</span>
                            <strong className="tabular-nums">Level {level}</strong>
                        </div>
                        <div>
                            <span>Member Since</span>
                            <strong>
                                {user.createdAt
                                    ? new Date(user.createdAt).toLocaleDateString("en-US", {
                                          month: "long",
                                          day: "numeric",
                                          year: "numeric"
                                      })
                                    : "Not available"}
                            </strong>
                        </div>
                    </div>
                </section>

                <section className="dash-panel" style={{ marginBottom: 0 }}>
                    <div className="dash-panel-header">
                        <div>
                            <h2>Recent Activity</h2>
                            <p>Latest approvals and milestones</p>
                        </div>
                        <Link to="/notifications" className="btn-secondary" style={{ padding: "7px 12px", fontSize: "12.5px" }}>
                            View all
                        </Link>
                    </div>

                    {recentActivity.length === 0 ? (
                        <p className="profile-empty">No recent activity yet.</p>
                    ) : (
                        <div className="history-timeline">
                            {recentActivity.map((activity) => (
                                <div className="history-item" key={activity._id}>
                                    <div className="history-item-icon">
                                        {getActivityIcon(activity.type)}
                                    </div>
                                    <div className="history-item-body">
                                        <p style={{ margin: "0 0 4px", color: "#0f172a", fontWeight: 500 }}>
                                            {activity.message}
                                        </p>
                                        <small>
                                            {activity.createdAt
                                                ? new Date(activity.createdAt).toLocaleString()
                                                : "Date unavailable"}
                                        </small>
                                    </div>
                                    {!activity.isRead && (
                                        <span className="activity-unread">New</span>
                                    )}
                                </div>
                            ))}
                        </div>
                    )}
                </section>
            </div>

            <CertificateModal
                certificate={selectedCert}
                onClose={() => setSelectedCert(null)}
            />
        </div>
    );
}

export default Profile;
