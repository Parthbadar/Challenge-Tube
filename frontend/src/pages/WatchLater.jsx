
import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import API from "../services/api";
import "./WatchLater.css";

function WatchLater() {
    const [videos, setVideos] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [removingId, setRemovingId] = useState(null);

    const loadVideos = useCallback(async () => {
        const token = localStorage.getItem("token");

        if (!token) {
            setError("Please log in to view your Watch Later list.");
            setVideos([]);
            setLoading(false);
            return;
        }

        try {
            setLoading(true);
            setError("");

            const response = await API.get("/watch-later", {
                headers: {
                    Authorization: `Bearer ${token}`,
                },
            });

            setVideos(response.data.videos || []);
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Could not load your saved videos."
            );
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        loadVideos();
    }, [loadVideos]);

    const removeVideo = async (videoId) => {
        const token = localStorage.getItem("token");

        if (!token) {
            setError("Please log in again.");
            return;
        }

        try {
            setRemovingId(videoId);
            setError("");

            await API.delete(
                `/watch-later/${encodeURIComponent(videoId)}`,
                {
                    headers: {
                        Authorization: `Bearer ${token}`,
                    },
                }
            );

            setVideos((currentVideos) =>
                currentVideos.filter(
                    (video) => video.videoId !== videoId
                )
            );
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Could not remove this video."
            );
        } finally {
            setRemovingId(null);
        }
    };

    if (loading) {
        return <div className="watch-later-page">Loading saved videos...</div>;
    }

    return (
        <main className="watch-later-page">
            <header className="watch-later-header">
                <div>
                    <h1>📺 Watch Later</h1>
                    <p>Your saved videos, ready whenever you are.</p>
                </div>

                <span className="watch-later-count">
                    {videos.length} {videos.length === 1 ? "video" : "videos"}
                </span>
            </header>

            {error && (
                <p className="watch-later-error" role="alert">
                    {error}
                </p>
            )}

            {!error && videos.length === 0 ? (
                <section className="watch-later-empty">
                    <h2>Your list is empty</h2>
                    <p>
                        Browse Videos and save something you want to watch later.
                    </p>
                    <Link to="/videos" className="watch-later-browse">
                        Browse Videos
                    </Link>
                </section>
            ) : (
                <section className="watch-later-grid">
                    {videos.map((video) => (
                        <article
                            className="watch-later-card"
                            key={video._id}
                        >
                            <a
                                className="watch-later-thumbnail"
                                href={`https://www.youtube.com/watch?v=${encodeURIComponent(video.videoId)}`}
                                target="_blank"
                                rel="noreferrer"
                                aria-label={`Watch ${video.title} on YouTube`}
                            >
                                <img
                                    src={
                                        video.thumbnail ||
                                        `https://i.ytimg.com/vi/${encodeURIComponent(video.videoId)}/hqdefault.jpg`
                                    }
                                    alt={video.title}
                                    loading="lazy"
                                />
                            </a>

                            <div className="watch-later-details">
                                <h2>{video.title}</h2>

                                <p className="watch-later-channel">
                                    {video.channelTitle || "Unknown channel"}
                                </p>

                                <p className="watch-later-date">
                                    Added{" "}
                                    {new Date(video.createdAt).toLocaleDateString()}
                                </p>

                                <div className="watch-later-actions">
                                    <a
                                        href={`https://www.youtube.com/watch?v=${encodeURIComponent(video.videoId)}`}
                                        target="_blank"
                                        rel="noreferrer"
                                        className="watch-later-watch"
                                    >
                                        ▶ Watch Video
                                    </a>

                                    <button
                                        type="button"
                                        className="watch-later-remove"
                                        disabled={removingId === video.videoId}
                                        onClick={() => removeVideo(video.videoId)}
                                    >
                                        {removingId === video.videoId
                                            ? "Removing..."
                                            : "Remove"}
                                    </button>
                                </div>
                            </div>
                        </article>
                    ))}
                </section>
            )}
        </main>
    );
}

export default WatchLater;
