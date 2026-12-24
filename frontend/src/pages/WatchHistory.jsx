
import { useCallback, useEffect, useState } from "react";
import API from "../services/api";
import "./WatchHistory.css";

export default function WatchHistory() {
    const [history, setHistory] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const getToken = () => localStorage.getItem("token");

    const loadHistory = useCallback(async () => {
        const token = getToken();

        if (!token) {
            setError("Please log in to view your watch history.");
            setLoading(false);
            return;
        }

        try {
            setError("");

            const response = await API.get("/watch-history", {
                headers: {
                    Authorization: `Bearer ${token}`,
                },
            });

            setHistory(response.data.history || []);
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Failed to load watch history."
            );
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        loadHistory();
    }, [loadHistory]);

    const deleteHistory = async (id) => {
        try {
            const token = getToken();

            await API.delete(`/watch-history/${id}`, {
                headers: {
                    Authorization: `Bearer ${token}`,
                },
            });

            setHistory((previous) =>
                previous.filter((item) => item._id !== id)
            );
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Failed to delete history entry."
            );
        }
    };

    if (loading) return <div className="watch-history-page"><p>Loading watch history...</p></div>;

    return (
        <div className="watch-history-page">
            <h1>Watch History</h1>
            <p className="watch-history-subtitle">
                Videos you have watched on ChallengeTube
            </p>

            {error && <p className="watch-history-error">{error}</p>}

            {!error && history.length === 0 && (
                <p>You haven't watched any videos yet.</p>
            )}

            <div className="watch-history-list">
                {history.map((item) => (
                    <div className="watch-history-card" key={item._id}>
                        <img
                            src={item.thumbnail}
                            alt={item.title}
                        />

                        <div className="watch-history-info">
                            <h3>{item.title}</h3>
                            <p>{item.channelTitle}</p>
                            <small>
                                Watched:{" "}
                                {new Date(item.watchedAt).toLocaleString()}
                            </small>

                            <div className="watch-history-actions">
                                <a
                                    href={`https://www.youtube.com/watch?v=${encodeURIComponent(item.videoId)}`}
                                    target="_blank"
                                    rel="noreferrer"
                                >
                                    Watch Video
                                </a>

                                <button
                                    type="button"
                                    onClick={() => deleteHistory(item._id)}
                                >
                                    Delete
                                </button>
                            </div>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
}
