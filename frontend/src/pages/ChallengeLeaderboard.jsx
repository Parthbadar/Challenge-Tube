import { useEffect, useState, useCallback } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import API, { extractErrorMessage } from "../services/api";
import { LoadingState, ErrorState, EmptyState } from "../components/UIStates";
import { ArrowLeftIcon, ArrowRightIcon, UsersIcon } from "../components/Icons";

function ChallengeLeaderboard() {
    const { challengeId } = useParams();
    const navigate = useNavigate();

    const [users, setUsers] = useState([]);
    const [currentUser, setCurrentUser] = useState(null);
    const [meta, setMeta] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const fetchLeaderboard = useCallback(async () => {
        setLoading(true);
        setError("");
        try {
            const response = await API.get(
                `/challenges/${challengeId}/leaderboard`
            );
            const data = response.data;
            if (Array.isArray(data)) {
                setUsers(data);
                setCurrentUser(null);
                setMeta(null);
            } else {
                setUsers(data.leaderboard || []);
                setCurrentUser(data.currentUser || null);
                setMeta({
                    title: data.challengeTitle,
                    category: data.challengeCategory,
                    totalTasks: data.totalTasks,
                    totalParticipants: data.totalParticipants
                });
            }
        } catch (err) {
            setError(
                extractErrorMessage(err, "Failed to load challenge leaderboard.")
            );
        } finally {
            setLoading(false);
        }
    }, [challengeId]);

    useEffect(() => {
        fetchLeaderboard();
    }, [fetchLeaderboard]);

    return (
        <div className="leaderboard-page">
            <button
                type="button"
                className="btn-secondary"
                style={{ marginBottom: "20px" }}
                onClick={() => navigate(-1)}
            >
                <ArrowLeftIcon size={15} />
                Back
            </button>

            <div className="page-header">
                <div>
                    <h1>{meta?.title || "Challenge Leaderboard"}</h1>
                    <p>
                        {meta?.category ? `${meta.category} · ` : ""}
                        Rankings ordered by approved task points and XP earned.
                    </p>
                </div>
                <Link to="/leaderboard" className="btn-secondary">
                    Global Leaderboard
                    <ArrowRightIcon size={15} />
                </Link>
            </div>

            {currentUser && !loading && !error && (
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
                            <span>XP Earned</span>
                        </div>
                        <div className="your-stat-pill">
                            <strong>{currentUser.points || 0}</strong>
                            <span>Points</span>
                        </div>
                        <div className="your-stat-pill">
                            <strong>
                                {currentUser.completedTasks || 0}
                                {meta?.totalTasks ? ` / ${meta.totalTasks}` : ""}
                            </strong>
                            <span>Tasks</span>
                        </div>
                    </div>
                </div>
            )}

            {loading ? (
                <LoadingState message="Loading challenge leaderboard..." />
            ) : error ? (
                <ErrorState
                    title="Could not load leaderboard"
                    message={error}
                    onRetry={fetchLeaderboard}
                />
            ) : users.length === 0 ? (
                <EmptyState
                    icon={<UsersIcon size={30} />}
                    title="No participants yet"
                    message="Join this challenge and complete tasks to appear here."
                />
            ) : (
                <div className="lb-table-card">
                    <table className="lb-table">
                        <thead>
                            <tr>
                                <th>Rank</th>
                                <th>Participant</th>
                                <th>Level</th>
                                <th>Tasks</th>
                                <th>XP</th>
                                <th>Points</th>
                            </tr>
                        </thead>
                        <tbody>
                            {users.map((user) => (
                                <tr
                                    key={user.username}
                                    className={user.isCurrentUser ? "is-current-user" : ""}
                                >
                                    <td className="lb-rank-cell" data-label="Rank">
                                        #{user.rank}
                                    </td>
                                    <td className="lb-user-cell" data-label="Participant">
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
            )}
        </div>
    );
}

export default ChallengeLeaderboard;
