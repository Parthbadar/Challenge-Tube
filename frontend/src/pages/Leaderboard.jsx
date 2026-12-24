import { useEffect, useState, useCallback } from "react";
import { Link } from "react-router-dom";
import API, { extractErrorMessage } from "../services/api";
import { LoadingState, ErrorState, EmptyState } from "../components/UIStates";
import { TrophyIcon, ArrowRightIcon } from "../components/Icons";

function Leaderboard() {
    const [activeTab, setActiveTab] = useState("global");

    const [globalEntries, setGlobalEntries] = useState([]);
    const [globalCurrentUser, setGlobalCurrentUser] = useState(null);
    const [globalLoading, setGlobalLoading] = useState(true);
    const [globalError, setGlobalError] = useState("");

    const [challenges, setChallenges] = useState([]);
    const [selectedChallengeId, setSelectedChallengeId] = useState("");
    const [challengeMeta, setChallengeMeta] = useState(null);
    const [challengeEntries, setChallengeEntries] = useState([]);
    const [challengeCurrentUser, setChallengeCurrentUser] = useState(null);
    const [challengeLoading, setChallengeLoading] = useState(false);
    const [challengeError, setChallengeError] = useState("");

    const isLoggedIn = Boolean(localStorage.getItem("token"));

    const fetchGlobalLeaderboard = useCallback(async () => {
        setGlobalLoading(true);
        setGlobalError("");
        try {
            const response = await API.get("/users/leaderboard");
            const data = response.data;
            if (Array.isArray(data)) {
                setGlobalEntries(data);
                setGlobalCurrentUser(null);
            } else {
                setGlobalEntries(data.leaderboard || []);
                setGlobalCurrentUser(data.currentUser || null);
            }
        } catch (error) {
            setGlobalError(
                extractErrorMessage(error, "Failed to load leaderboard.")
            );
        } finally {
            setGlobalLoading(false);
        }
    }, []);

    const fetchChallengesList = useCallback(async () => {
        try {
            const response = await API.get("/challenges");
            const list = Array.isArray(response.data) ? response.data : [];
            setChallenges(list);
            if (list.length > 0) {
                setSelectedChallengeId((prev) => prev || list[0]._id);
            }
        } catch {
            // Silent; handled when challenge tab opens
        }
    }, []);

    const fetchChallengeLeaderboard = useCallback(async (challengeId) => {
        if (!challengeId) return;
        setChallengeLoading(true);
        setChallengeError("");
        try {
            const response = await API.get(
                `/challenges/${challengeId}/leaderboard`
            );
            const data = response.data;
            if (Array.isArray(data)) {
                setChallengeEntries(data);
                setChallengeCurrentUser(null);
                setChallengeMeta(null);
            } else {
                setChallengeEntries(data.leaderboard || []);
                setChallengeCurrentUser(data.currentUser || null);
                setChallengeMeta({
                    title: data.challengeTitle,
                    category: data.challengeCategory,
                    totalTasks: data.totalTasks,
                    totalParticipants: data.totalParticipants
                });
            }
        } catch (error) {
            setChallengeError(
                extractErrorMessage(
                    error,
                    "Failed to load challenge leaderboard."
                )
            );
        } finally {
            setChallengeLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchGlobalLeaderboard();
        fetchChallengesList();
    }, [fetchGlobalLeaderboard, fetchChallengesList]);

    useEffect(() => {
        if (activeTab === "challenge" && selectedChallengeId) {
            fetchChallengeLeaderboard(selectedChallengeId);
        }
    }, [activeTab, selectedChallengeId, fetchChallengeLeaderboard]);

    const entries = activeTab === "global" ? globalEntries : challengeEntries;
    const currentUser =
        activeTab === "global" ? globalCurrentUser : challengeCurrentUser;
    const loading = activeTab === "global" ? globalLoading : challengeLoading;
    const error = activeTab === "global" ? globalError : challengeError;

    const topThree = entries.slice(0, 3);
    const podiumOrder =
        topThree.length === 3
            ? [topThree[1], topThree[0], topThree[2]]
            : topThree;

    return (
        <div className="leaderboard-page">
            <div className="page-header">
                <div>
                    <h1>Leaderboard</h1>
                    <p>
                        Global XP standings and challenge-specific rankings across ChallengeTube.
                    </p>
                </div>
                <Link to="/challenges" className="btn-secondary">
                    Browse Challenges
                    <ArrowRightIcon size={15} />
                </Link>
            </div>

            <div className="leaderboard-tabs" role="tablist" aria-label="Leaderboard view">
                <button
                    type="button"
                    role="tab"
                    aria-selected={activeTab === "global"}
                    className={`lb-tab${activeTab === "global" ? " active" : ""}`}
                    onClick={() => setActiveTab("global")}
                >
                    Global XP Ranking
                </button>
                <button
                    type="button"
                    role="tab"
                    aria-selected={activeTab === "challenge"}
                    className={`lb-tab${activeTab === "challenge" ? " active" : ""}`}
                    onClick={() => setActiveTab("challenge")}
                >
                    Challenge Ranking
                </button>
            </div>

            {activeTab === "challenge" && (
                <div className="lb-challenge-picker">
                    <label htmlFor="lb-challenge-select">Challenge:</label>
                    <select
                        id="lb-challenge-select"
                        value={selectedChallengeId}
                        onChange={(e) => setSelectedChallengeId(e.target.value)}
                    >
                        {challenges.length === 0 ? (
                            <option value="">No challenges available</option>
                        ) : (
                            challenges.map((ch) => (
                                <option key={ch._id} value={ch._id}>
                                    {ch.title} ({ch.category})
                                </option>
                            ))
                        )}
                    </select>
                    {selectedChallengeId && (
                        <Link
                            to={`/challenges/${selectedChallengeId}`}
                            className="btn-secondary"
                        >
                            Open Challenge
                        </Link>
                    )}
                </div>
            )}

            {isLoggedIn && currentUser && !loading && !error && (
                <div className="your-position-banner">
                    <div className="your-position-left">
                        <div className="your-rank-badge tabular-nums">
                            #{currentUser.rank}
                        </div>
                        <div>
                            <span>Your Position</span>
                            <h3>{currentUser.username}</h3>
                        </div>
                    </div>

                    <div className="your-position-stats">
                        <div className="your-stat-pill">
                            <strong>{currentUser.xp || 0}</strong>
                            <span>
                                {activeTab === "global" ? "Global XP" : "Challenge XP"}
                            </span>
                        </div>
                        <div className="your-stat-pill">
                            <strong>{currentUser.points || 0}</strong>
                            <span>Points</span>
                        </div>
                        <div className="your-stat-pill">
                            <strong>{currentUser.level || 1}</strong>
                            <span>Level</span>
                        </div>
                        <div className="your-stat-pill">
                            <strong>{currentUser.completedTasks || 0}</strong>
                            <span>Tasks</span>
                        </div>
                    </div>
                </div>
            )}

            {isLoggedIn && !currentUser && activeTab === "challenge" && !loading && !error && selectedChallengeId && (
                <div className="lb-challenge-picker" style={{ justifyContent: "space-between" }}>
                    <span style={{ color: "#475569", fontSize: "14px" }}>
                        Join this challenge to appear on its ranking table.
                    </span>
                    <Link to={`/challenges/${selectedChallengeId}`} className="btn-primary">
                        Join Challenge
                    </Link>
                </div>
            )}

            {loading ? (
                <LoadingState message="Loading rankings..." />
            ) : error ? (
                <ErrorState
                    title="Could not load leaderboard"
                    message={error}
                    onRetry={() =>
                        activeTab === "global"
                            ? fetchGlobalLeaderboard()
                            : fetchChallengeLeaderboard(selectedChallengeId)
                    }
                />
            ) : entries.length === 0 ? (
                <EmptyState
                    icon={<TrophyIcon size={30} />}
                    title="No rankings yet"
                    message={
                        activeTab === "global"
                            ? "Complete tasks to earn XP and appear on the leaderboard."
                            : "No participants have joined this challenge yet."
                    }
                />
            ) : (
                <>
                    {activeTab === "challenge" && challengeMeta?.title && (
                        <p className="challenge-results-count" style={{ marginBottom: "16px" }}>
                            Showing <strong>{challengeMeta.totalParticipants}</strong> participant{challengeMeta.totalParticipants === 1 ? "" : "s"} for{" "}
                            <strong>{challengeMeta.title}</strong> ({challengeMeta.totalTasks} tasks)
                        </p>
                    )}

                    {topThree.length > 0 && (
                        <div className="podium-grid" aria-label="Top ranked learners">
                            {podiumOrder.map((user) => (
                                <div
                                    key={`${user.rank}-${user.username}`}
                                    className={`podium-card podium-${user.rank}`}
                                >
                                    <span className={`podium-rank-pill rank-${user.rank}`}>
                                        Rank #{user.rank}
                                    </span>
                                    <div className="podium-avatar">
                                        {(user.username || "?").charAt(0).toUpperCase()}
                                    </div>
                                    <h3>
                                        {user.username}
                                        {user.isCurrentUser && (
                                            <span className="you-tag">You</span>
                                        )}
                                    </h3>
                                    <p className="podium-xp">
                                        {user.xp || 0} XP
                                    </p>
                                    <p className="podium-sub tabular-nums">
                                        {user.points || 0} pts · Level {user.level || 1}
                                    </p>
                                </div>
                            ))}
                        </div>
                    )}

                    <div className="lb-table-card">
                        <table className="lb-table">
                            <thead>
                                <tr>
                                    <th>Rank</th>
                                    <th>Learner</th>
                                    <th>Level</th>
                                    <th>Tasks</th>
                                    <th>XP</th>
                                    <th>Points</th>
                                </tr>
                            </thead>
                            <tbody>
                                {entries.map((user) => (
                                    <tr
                                        key={`${user.rank}-${user.username}`}
                                        className={user.isCurrentUser ? "is-current-user" : ""}
                                    >
                                        <td className="lb-rank-cell" data-label="Rank">
                                            #{user.rank}
                                        </td>
                                        <td className="lb-user-cell" data-label="Learner">
                                            {user.username}
                                            {user.isCurrentUser && (
                                                <span className="you-tag">You</span>
                                            )}
                                        </td>
                                        <td className="tabular-nums" data-label="Level">
                                            Level {user.level || 1}
                                        </td>
                                        <td className="tabular-nums" data-label="Tasks">
                                            {user.completedTasks || 0}
                                        </td>
                                        <td data-label="XP">
                                            <span className="lb-xp-pill tabular-nums">
                                                {user.xp || 0} XP
                                            </span>
                                        </td>
                                        <td data-label="Points">
                                            <span className="lb-points-pill tabular-nums">
                                                {user.points || 0} pts
                                            </span>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </>
            )}
        </div>
    );
}

export default Leaderboard;
