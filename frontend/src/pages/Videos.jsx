
import { useEffect, useState } from "react";
import { API_BASE_URL } from "../services/api";
import {
    ThumbsUpIcon,
    BookmarkIcon,
    MessageSquareIcon,
    SendIcon,
    EditIcon,
    TrashIcon,
    UserIcon,
    CheckCircleIcon,
    AlertTriangleIcon,
} from "../components/Icons";

const API_URL = API_BASE_URL;

function formatRelativeTime(rawDate) {
    if (!rawDate) return "";
    const date = new Date(rawDate);
    if (Number.isNaN(date.getTime())) return "";
    const diffSeconds = Math.floor((Date.now() - date.getTime()) / 1000);
    if (diffSeconds < 60) return "Just now";
    const diffMinutes = Math.floor(diffSeconds / 60);
    if (diffMinutes < 60) return `${diffMinutes}m ago`;
    const diffHours = Math.floor(diffMinutes / 60);
    if (diffHours < 24) return `${diffHours}h ago`;
    const diffDays = Math.floor(diffHours / 24);
    if (diffDays < 7) return `${diffDays}d ago`;
    return date.toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
    });
}

function getAvatarHue(name = "") {
    let hash = 0;
    for (let i = 0; i < name.length; i++) {
        hash = name.charCodeAt(i) + ((hash << 5) - hash);
    }
    const palette = [
        "#4f46e5",
        "#0891b2",
        "#059669",
        "#d97706",
        "#7c3aed",
        "#e11d48",
    ];
    return palette[Math.abs(hash) % palette.length];
}

function Videos() {
    const [query, setQuery] = useState("Java programming");
    const [videos, setVideos] = useState([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [selectedVideo, setSelectedVideo] = useState(null);
    const [activeCategory, setActiveCategory] = useState("All");

    const [interactions, setInteractions] = useState({});
    const [commentText, setCommentText] = useState("");
    const [commentLoading, setCommentLoading] = useState(false);
    const [likeLoading, setLikeLoading] = useState(false);
    const [interactionError, setInteractionError] = useState("");

    const [editingCommentId, setEditingCommentId] = useState(null);
    const [editingCommentText, setEditingCommentText] = useState("");
    const [commentActionLoading, setCommentActionLoading] = useState(false);

    // Watch Later state
    const [watchLaterStatus, setWatchLaterStatus] = useState({
        type: "",
        text: "",
    });
    const [savingVideo, setSavingVideo] = useState(false);
    const [savedVideoIds, setSavedVideoIds] = useState({});

    const categories = [
        "All",
        "Java",
        "DSA",
        "Python",
        "Web Development",
        "AI & ML",
        "Interview Preparation",
    ];

    const searches = {
        All: "Java programming",
        Java: "Java programming tutorial",
        DSA: "Data structures and algorithms tutorial",
        Python: "Python programming tutorial",
        "Web Development": "Full stack web development",
        "AI & ML": "Artificial intelligence machine learning tutorial",
        "Interview Preparation": "Programming interview preparation",
    };

    const getToken = () => localStorage.getItem("token");

    // Record video in Watch History.
    const recordWatchHistory = async (video) => {
        const token = getToken();

        if (!token || !video?.videoId) {
            return;
        }

        try {
            const response = await fetch(`${API_URL}/watch-history`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`,
                },
                body: JSON.stringify({
                    videoId: video.videoId,
                    title: video.title || "Untitled video",
                    thumbnail: video.thumbnail || "",
                    channelTitle: video.channelTitle || "",
                }),
            });

            if (!response.ok) {
                const data = await response.json().catch(() => ({}));
                throw new Error(
                    data.message || "Failed to save watch history."
                );
            }
        } catch (err) {
            console.error("Watch history error:", err.message);
        }
    };

    // Save a video to Watch Later.
    const saveToWatchLater = async (video) => {
        const token = getToken();

        if (!token) {
            setWatchLaterStatus({
                type: "error",
                text: "Please log in to save videos to Watch Later.",
            });
            return;
        }

        if (!video?.videoId || savingVideo) {
            return;
        }

        try {
            setSavingVideo(true);
            setWatchLaterStatus({ type: "", text: "" });

            const response = await fetch(`${API_URL}/watch-later`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`,
                },
                body: JSON.stringify({
                    videoId: video.videoId,
                    title: video.title || "Untitled video",
                    thumbnail: video.thumbnail || "",
                    channelTitle: video.channelTitle || "",
                    publishedAt: video.publishedAt || null,
                }),
            });

            const data = await response.json().catch(() => ({}));

            if (!response.ok) {
                throw new Error(
                    data.message || "Could not save video."
                );
            }

            setSavedVideoIds((previous) => ({
                ...previous,
                [video.videoId]: true,
            }));

            setWatchLaterStatus({
                type: "success",
                text: data.message || "Video added to Watch Later!",
            });
        } catch (err) {
            setWatchLaterStatus({
                type: "error",
                text: err.message || "Could not save video.",
            });
        } finally {
            setSavingVideo(false);
        }
    };

    // Load likes and comments for video cards.
    const loadCardInteractions = async (videoList) => {
        const token = getToken();

        const results = await Promise.all(
            videoList.map(async (video) => {
                try {
                    const response = await fetch(
                        `${API_URL}/youtube-interactions/${encodeURIComponent(
                            video.videoId
                        )}`,
                        {
                            headers: token
                                ? { Authorization: `Bearer ${token}` }
                                : {},
                        }
                    );

                    if (!response.ok) {
                        return [
                            video.videoId,
                            {
                                likesCount: 0,
                                likedByMe: false,
                                comments: [],
                            },
                        ];
                    }

                    const data = await response.json();

                    return [
                        video.videoId,
                        {
                            likesCount: data.likesCount ?? 0,
                            likedByMe: data.likedByMe ?? false,
                            comments: data.comments ?? [],
                        },
                    ];
                } catch {
                    return [
                        video.videoId,
                        {
                            likesCount: 0,
                            likedByMe: false,
                            comments: [],
                        },
                    ];
                }
            })
        );

        setInteractions((previous) => ({
            ...previous,
            ...Object.fromEntries(results),
        }));
    };

    // Search YouTube videos.
    const searchVideos = async (searchQuery = query) => {
        const trimmedQuery = searchQuery.trim();

        if (!trimmedQuery) {
            setError("Please enter a search topic.");
            return;
        }

        try {
            setLoading(true);
            setError("");

            const response = await fetch(
                `${API_URL}/youtube/search?q=${encodeURIComponent(
                    trimmedQuery
                )}`
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(
                    data.message || "Failed to load videos."
                );
            }

            if (!Array.isArray(data)) {
                throw new Error(
                    "Unexpected response from the video server."
                );
            }

            setVideos(data);
            loadCardInteractions(data);
        } catch (err) {
            setVideos([]);
            setError(
                err.message || "Unable to connect to the server."
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        searchVideos("Java programming");
    }, []);

    const handleSubmit = (e) => {
        e.preventDefault();
        searchVideos();
    };

    const chooseCategory = (category) => {
        setActiveCategory(category);

        const newQuery = searches[category] || searches.All;
        setQuery(newQuery);
        searchVideos(newQuery);
    };

    // Load interactions for the selected video.
    const loadInteractions = async (videoId) => {
        try {
            const token = getToken();

            const response = await fetch(
                `${API_URL}/youtube-interactions/${encodeURIComponent(
                    videoId
                )}`,
                {
                    headers: token
                        ? { Authorization: `Bearer ${token}` }
                        : {},
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(
                    data.message || "Failed to load comments."
                );
            }

            setInteractions((previous) => ({
                ...previous,
                [videoId]: data,
            }));

            setInteractionError("");
        } catch (err) {
            setInteractionError(
                err.message || "Unable to load interactions."
            );
        }
    };

    const openVideo = (video) => {
        setSelectedVideo(video);
        setCommentText("");
        setInteractionError("");
        setWatchLaterStatus({ type: "", text: "" });
        setEditingCommentId(null);
        setEditingCommentText("");

        loadInteractions(video.videoId);
        recordWatchHistory(video);
    };

    const closeVideo = () => {
        setSelectedVideo(null);
        setCommentText("");
        setInteractionError("");
        setWatchLaterStatus({ type: "", text: "" });
        setEditingCommentId(null);
        setEditingCommentText("");
    };

    useEffect(() => {
        if (!selectedVideo) return;
        const onKeyDown = (e) => {
            if (e.key === "Escape") {
                setSelectedVideo(null);
                setCommentText("");
                setInteractionError("");
                setWatchLaterStatus({ type: "", text: "" });
                setEditingCommentId(null);
                setEditingCommentText("");
            }
        };
        document.addEventListener("keydown", onKeyDown);
        return () => document.removeEventListener("keydown", onKeyDown);
    }, [selectedVideo]);

    // Like or unlike a video.
    const handleLike = async () => {
        if (!selectedVideo || likeLoading) return;

        const token = getToken();

        if (!token) {
            setInteractionError("Please log in to like videos.");
            return;
        }

        try {
            setLikeLoading(true);
            setInteractionError("");

            const videoId = selectedVideo.videoId;

            const response = await fetch(
                `${API_URL}/youtube-interactions/${encodeURIComponent(
                    videoId
                )}/like`,
                {
                    method: "POST",
                    headers: {
                        Authorization: `Bearer ${token}`,
                    },
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(
                    data.message || "Unable to update like."
                );
            }

            setInteractions((previous) => {
                const oldInteraction = previous[videoId] || {};

                return {
                    ...previous,
                    [videoId]: {
                        ...oldInteraction,
                        likesCount: data.likesCount,
                        likedByMe: data.likedByMe,
                    },
                };
            });
        } catch (err) {
            setInteractionError(
                err.message || "Unable to update like."
            );
        } finally {
            setLikeLoading(false);
        }
    };

    // Post a new comment.
    const handleComment = async (e) => {
        e.preventDefault();

        if (!selectedVideo || commentLoading) return;

        const token = getToken();
        const text = commentText.trim();

        if (!token) {
            setInteractionError("Please log in to post a comment.");
            return;
        }

        if (!text) {
            setInteractionError("Please enter a comment.");
            return;
        }

        try {
            setCommentLoading(true);
            setInteractionError("");

            const videoId = selectedVideo.videoId;

            const response = await fetch(
                `${API_URL}/youtube-interactions/${encodeURIComponent(
                    videoId
                )}/comments`,
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                        Authorization: `Bearer ${token}`,
                    },
                    body: JSON.stringify({ text }),
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(
                    data.message || "Unable to post comment."
                );
            }

            setCommentText("");
            await loadInteractions(videoId);
        } catch (err) {
            setInteractionError(
                err.message || "Unable to post comment."
            );
        } finally {
            setCommentLoading(false);
        }
    };

    const startEditingComment = (comment) => {
        setEditingCommentId(comment._id);
        setEditingCommentText(comment.text);
        setInteractionError("");
    };

    const cancelEditingComment = () => {
        setEditingCommentId(null);
        setEditingCommentText("");
    };

    // Save an edited comment.
    const handleEditComment = async (e, commentId) => {
        e.preventDefault();

        if (!selectedVideo || commentActionLoading) return;

        const token = getToken();
        const text = editingCommentText.trim();

        if (!token) {
            setInteractionError(
                "Please log in to edit your comment."
            );
            return;
        }

        if (!text) {
            setInteractionError("Comment cannot be empty.");
            return;
        }

        try {
            setCommentActionLoading(true);
            setInteractionError("");

            const videoId = selectedVideo.videoId;

            const response = await fetch(
                `${API_URL}/youtube-interactions/${encodeURIComponent(
                    videoId
                )}/comments/${encodeURIComponent(commentId)}`,
                {
                    method: "PUT",
                    headers: {
                        "Content-Type": "application/json",
                        Authorization: `Bearer ${token}`,
                    },
                    body: JSON.stringify({ text }),
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(
                    data.message || "Unable to edit comment."
                );
            }

            setEditingCommentId(null);
            setEditingCommentText("");

            await loadInteractions(videoId);
        } catch (err) {
            setInteractionError(
                err.message || "Unable to edit comment."
            );
        } finally {
            setCommentActionLoading(false);
        }
    };

    // Delete a comment.
    const handleDeleteComment = async (commentId) => {
        if (!selectedVideo || commentActionLoading) return;

        const confirmed = window.confirm(
            "Are you sure you want to delete this comment?"
        );

        if (!confirmed) return;

        const token = getToken();

        if (!token) {
            setInteractionError(
                "Please log in to delete your comment."
            );
            return;
        }

        try {
            setCommentActionLoading(true);
            setInteractionError("");

            const videoId = selectedVideo.videoId;

            const response = await fetch(
                `${API_URL}/youtube-interactions/${encodeURIComponent(
                    videoId
                )}/comments/${encodeURIComponent(commentId)}`,
                {
                    method: "DELETE",
                    headers: {
                        Authorization: `Bearer ${token}`,
                    },
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(
                    data.message || "Unable to delete comment."
                );
            }

            if (editingCommentId === commentId) {
                cancelEditingComment();
            }

            await loadInteractions(videoId);
        } catch (err) {
            setInteractionError(
                err.message || "Unable to delete comment."
            );
        } finally {
            setCommentActionLoading(false);
        }
    };

    const currentInteraction = selectedVideo
        ? interactions[selectedVideo.videoId]
        : null;

    return (
        <div className="ct-youtube">
            <style>{`
                .ct-youtube {
                    min-height: 100vh;
                    background: #0b0f19;
                    color: #f1f5f9;
                    font-family: "Inter", "Segoe UI", system-ui, sans-serif;
                }

                .ct-topbar {
                    min-height: 64px;
                    display: flex;
                    align-items: center;
                    justify-content: space-between;
                    gap: 20px;
                    padding: 10px 3%;
                    position: sticky;
                    top: 58px;
                    z-index: 10;
                    background: rgba(11, 15, 25, 0.96);
                    backdrop-filter: blur(10px);
                    border-bottom: 1px solid #1e293b;
                }

                .ct-brand {
                    display: flex;
                    align-items: center;
                    gap: 10px;
                    font-size: 20px;
                    font-weight: 800;
                    white-space: nowrap;
                    letter-spacing: -0.03em;
                }

                .ct-logo {
                    width: 34px;
                    height: 24px;
                    border-radius: 7px;
                    background: linear-gradient(135deg, #4f46e5, #06b6d4);
                    display: grid;
                    place-items: center;
                    color: white;
                    font-size: 13px;
                    letter-spacing: 0;
                }

                .ct-search {
                    display: flex;
                    max-width: 600px;
                    width: 100%;
                    height: 42px;
                }

                .ct-search input {
                    min-width: 0;
                    flex: 1;
                    border: 1px solid #303030;
                    border-radius: 24px 0 0 24px;
                    padding: 0 20px;
                    background: #121212;
                    color: white;
                    outline: none;
                }

                .ct-search input:focus {
                    border-color: #3e75bc;
                }

                .ct-search button {
                    width: 68px;
                    border: 1px solid #303030;
                    border-left: 0;
                    border-radius: 0 24px 24px 0;
                    background: #272727;
                    color: white;
                    font-size: 18px;
                    cursor: pointer;
                }

                .ct-main {
                    padding: 24px 3% 40px;
                }

                .ct-heading {
                    margin-bottom: 24px;
                }

                .ct-heading h1 {
                    font-size: 25px;
                    font-weight: 750;
                    margin: 0 0 8px;
                }

                .ct-heading p {
                    color: #aaa;
                    margin: 0;
                    font-size: 14px;
                }

                .ct-categories {
                    display: flex;
                    gap: 12px;
                    overflow-x: auto;
                    padding: 0 0 22px;
                    scrollbar-width: thin;
                }

                .ct-category {
                    flex: 0 0 auto;
                    border: 0;
                    border-radius: 8px;
                    padding: 9px 14px;
                    background: #272727;
                    color: #f1f1f1;
                    font-size: 14px;
                    font-weight: 600;
                    cursor: pointer;
                    white-space: nowrap;
                }

                .ct-category:hover {
                    background: #3f3f3f;
                }

                .ct-category.active {
                    background: #f1f1f1;
                    color: #0f0f0f;
                }

                .ct-grid {
                    display: grid;
                    grid-template-columns: repeat(3, minmax(0, 1fr));
                    gap: 36px 20px;
                }

                .ct-card {
                    min-width: 0;
                    cursor: pointer;
                }

                .ct-thumbnail {
                    position: relative;
                    overflow: hidden;
                    width: 100%;
                    aspect-ratio: 16 / 9;
                    border-radius: 13px;
                    background: #272727;
                }

                .ct-thumbnail img {
                    width: 100%;
                    height: 100%;
                    object-fit: cover;
                    display: block;
                    transition: transform .25s ease;
                }

                .ct-card:hover .ct-thumbnail img {
                    transform: scale(1.04);
                }

                .ct-play {
                    position: absolute;
                    inset: 0;
                    display: grid;
                    place-items: center;
                    background: rgba(0,0,0,.15);
                    opacity: 0;
                    transition: opacity .2s ease;
                }

                .ct-card:hover .ct-play {
                    opacity: 1;
                }

                .ct-play span {
                    background: rgba(0,0,0,.8);
                    padding: 13px 17px;
                    border-radius: 12px;
                    font-size: 22px;
                }

                .ct-video-info {
                    display: flex;
                    gap: 12px;
                    padding-top: 13px;
                }

                .ct-channel-icon {
                    width: 38px;
                    height: 38px;
                    border-radius: 50%;
                    background: #383838;
                    display: grid;
                    place-items: center;
                    flex-shrink: 0;
                    color: white;
                    font-weight: 700;
                    font-size: 16px;
                }

                .ct-video-text {
                    min-width: 0;
                    flex: 1;
                }

                .ct-video-text h3 {
                    margin: 0 0 8px;
                    font-size: 16px;
                    line-height: 1.4;
                    font-weight: 650;
                    color: #f1f1f1;
                    display: -webkit-box;
                    -webkit-line-clamp: 2;
                    -webkit-box-orient: vertical;
                    overflow: hidden;
                }

                .ct-video-text p {
                    color: #aaa;
                    font-size: 13px;
                    margin: 0 0 4px;
                    line-height: 1.5;
                }

                .ct-card-likes {
                    display: flex;
                    align-items: center;
                    gap: 8px;
                    flex-wrap: wrap;
                    margin-top: 9px;
                    font-size: 13px;
                }

                .ct-card-like-count {
                    color: #aaa;
                }

                .ct-card-liked {
                    color: #ff6b81;
                    font-weight: 600;
                }

                .ct-error,
                .ct-interaction-error {
                    color: #ffb0b0;
                    padding: 12px 15px;
                    background: #351919;
                    border-radius: 10px;
                    margin-bottom: 16px;
                    overflow-wrap: anywhere;
                }

                .ct-empty,
                .ct-loader {
                    padding: 40px 10px;
                    color: #aaa;
                    text-align: center;
                }

                .ct-modal {
                    position: fixed;
                    inset: 0;
                    z-index: 1000;
                    display: grid;
                    place-items: center;
                    padding: 20px;
                    background: rgba(2, 6, 23, 0.82);
                    backdrop-filter: blur(6px);
                }

                .ct-player {
                    width: min(100%, 980px);
                    max-height: 94vh;
                    overflow-y: auto;
                    background: #0f172a;
                    border: 1px solid rgba(148, 163, 184, 0.18);
                    border-radius: 16px;
                    color: #f1f5f9;
                    box-shadow: 0 24px 64px rgba(0, 0, 0, 0.55);
                }

                .ct-player-header {
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    gap: 16px;
                    padding: 16px 20px;
                    border-bottom: 1px solid rgba(148, 163, 184, 0.12);
                }

                .ct-player-header h2 {
                    margin: 0;
                    font-size: 16px;
                    font-weight: 700;
                    line-height: 1.4;
                    color: #f8fafc;
                    overflow-wrap: anywhere;
                }

                .ct-close {
                    display: inline-grid;
                    place-items: center;
                    border: 1px solid rgba(148, 163, 184, 0.2);
                    background: rgba(255, 255, 255, 0.06);
                    color: #e2e8f0;
                    border-radius: 50%;
                    width: 36px;
                    height: 36px;
                    font-size: 21px;
                    line-height: 1;
                    cursor: pointer;
                    flex-shrink: 0;
                    transition: background 0.18s ease, color 0.18s ease;
                }

                .ct-close:hover {
                    background: rgba(255, 255, 255, 0.14);
                    color: #ffffff;
                }

                .ct-iframe {
                    width: 100%;
                    aspect-ratio: 16 / 9;
                    display: block;
                    border: 0;
                    background: #020617;
                }

                .ct-interactions {
                    padding: 20px 24px 28px;
                }

                .ct-interaction-error {
                    display: flex;
                    align-items: center;
                    gap: 8px;
                    color: #fecdd3;
                    font-size: 13.5px;
                    padding: 11px 14px;
                    background: rgba(225, 29, 72, 0.14);
                    border: 1px solid rgba(251, 113, 133, 0.35);
                    border-radius: 10px;
                    margin-bottom: 16px;
                    overflow-wrap: anywhere;
                }

                .ct-like-row {
                    display: flex;
                    align-items: center;
                    justify-content: space-between;
                    gap: 14px;
                    flex-wrap: wrap;
                }

                .ct-video-meta-pill {
                    display: flex;
                    align-items: center;
                    gap: 10px;
                    min-width: 0;
                }

                .ct-channel-avatar-sm {
                    width: 36px;
                    height: 36px;
                    border-radius: 50%;
                    display: grid;
                    place-items: center;
                    font-size: 14px;
                    font-weight: 700;
                    color: #ffffff;
                    flex-shrink: 0;
                }

                .ct-meta-text {
                    min-width: 0;
                }

                .ct-meta-channel {
                    font-size: 14px;
                    font-weight: 700;
                    color: #f8fafc;
                    line-height: 1.25;
                    overflow: hidden;
                    text-overflow: ellipsis;
                    white-space: nowrap;
                }

                .ct-meta-sub {
                    font-size: 12.5px;
                    color: #94a3b8;
                    font-variant-numeric: tabular-nums;
                    margin-top: 2px;
                }

                .ct-player-actions {
                    display: flex;
                    align-items: center;
                    gap: 8px;
                    flex-wrap: wrap;
                }

                .ct-like-button,
                .ct-watch-later-button {
                    display: inline-flex;
                    align-items: center;
                    justify-content: center;
                    gap: 8px;
                    height: 40px;
                    padding: 0 16px;
                    border-radius: 999px;
                    border: 1px solid rgba(148, 163, 184, 0.24);
                    background: #1e293b;
                    color: #e2e8f0;
                    font-size: 13.5px;
                    font-weight: 600;
                    cursor: pointer;
                    white-space: nowrap;
                    transition: background 0.18s ease, border-color 0.18s ease, color 0.18s ease, transform 0.15s ease;
                }

                .ct-like-button:hover:not(:disabled),
                .ct-watch-later-button:hover:not(:disabled) {
                    background: #293548;
                    border-color: rgba(148, 163, 184, 0.4);
                    color: #ffffff;
                }

                .ct-like-button:active:not(:disabled),
                .ct-watch-later-button:active:not(:disabled) {
                    transform: scale(0.97);
                }

                .ct-like-button.liked {
                    background: rgba(79, 70, 229, 0.24);
                    border-color: #818cf8;
                    color: #e0e7ff;
                }

                .ct-like-count-pill {
                    padding-left: 8px;
                    margin-left: 2px;
                    border-left: 1px solid rgba(148, 163, 184, 0.28);
                    font-variant-numeric: tabular-nums;
                    font-weight: 700;
                    color: inherit;
                }

                .ct-watch-later-button.saved {
                    background: rgba(16, 185, 129, 0.16);
                    border-color: rgba(52, 211, 153, 0.5);
                    color: #a7f3d0;
                }

                .ct-status-banner {
                    display: flex;
                    align-items: center;
                    gap: 8px;
                    margin-top: 12px;
                    padding: 9px 13px;
                    border-radius: 10px;
                    font-size: 13px;
                    font-weight: 500;
                    overflow-wrap: anywhere;
                }

                .ct-status-banner.success {
                    background: rgba(16, 185, 129, 0.12);
                    border: 1px solid rgba(52, 211, 153, 0.35);
                    color: #6ee7b7;
                }

                .ct-status-banner.error {
                    background: rgba(225, 29, 72, 0.12);
                    border: 1px solid rgba(251, 113, 133, 0.35);
                    color: #fecdd3;
                }

                .ct-like-button:disabled,
                .ct-watch-later-button:disabled,
                .ct-post-button:disabled,
                .ct-comment-action:disabled,
                .ct-cancel-button:disabled {
                    opacity: 0.55;
                    cursor: not-allowed;
                }

                .ct-divider {
                    border: 0;
                    border-top: 1px solid rgba(148, 163, 184, 0.14);
                    margin: 20px 0;
                }

                .ct-comments-header {
                    display: flex;
                    align-items: center;
                    gap: 9px;
                    margin-bottom: 16px;
                    color: #f8fafc;
                }

                .ct-comments-title {
                    font-size: 16px;
                    font-weight: 700;
                    letter-spacing: -0.01em;
                    margin: 0;
                }

                .ct-comments-count {
                    display: inline-flex;
                    align-items: center;
                    justify-content: center;
                    min-width: 24px;
                    height: 22px;
                    padding: 0 8px;
                    border-radius: 999px;
                    background: #1e293b;
                    border: 1px solid rgba(148, 163, 184, 0.2);
                    color: #cbd5e1;
                    font-size: 12px;
                    font-weight: 700;
                    font-variant-numeric: tabular-nums;
                }

                .ct-comment-form {
                    display: flex;
                    align-items: center;
                    gap: 10px;
                    margin-bottom: 20px;
                }

                .ct-composer-avatar {
                    width: 36px;
                    height: 36px;
                    border-radius: 50%;
                    background: #1e293b;
                    border: 1px solid rgba(148, 163, 184, 0.22);
                    color: #94a3b8;
                    display: grid;
                    place-items: center;
                    flex-shrink: 0;
                }

                .ct-comment-input-wrap {
                    flex: 1;
                    min-width: 0;
                    display: flex;
                    align-items: center;
                    gap: 8px;
                    background: #0b1120;
                    border: 1px solid rgba(148, 163, 184, 0.24);
                    border-radius: 12px;
                    padding: 0 12px 0 14px;
                    transition: border-color 0.18s ease, box-shadow 0.18s ease;
                }

                .ct-comment-input-wrap:focus-within {
                    border-color: #818cf8;
                    box-shadow: 0 0 0 3px rgba(99, 102, 241, 0.18);
                }

                .ct-comment-input {
                    flex: 1;
                    min-width: 0;
                    border: 0;
                    background: transparent;
                    color: #f8fafc;
                    font-size: 14px;
                    padding: 11px 0;
                    outline: none;
                }

                .ct-comment-input::placeholder {
                    color: #64748b;
                }

                .ct-char-counter {
                    font-size: 11.5px;
                    color: #94a3b8;
                    font-variant-numeric: tabular-nums;
                    flex-shrink: 0;
                }

                .ct-char-counter.warn {
                    color: #fbbf24;
                }

                .ct-post-button {
                    display: inline-flex;
                    align-items: center;
                    justify-content: center;
                    gap: 7px;
                    height: 42px;
                    border: 0;
                    border-radius: 10px;
                    padding: 0 18px;
                    background: #4f46e5;
                    color: #ffffff;
                    font-size: 13.5px;
                    font-weight: 600;
                    cursor: pointer;
                    white-space: nowrap;
                    flex-shrink: 0;
                    transition: background 0.18s ease, transform 0.15s ease;
                }

                .ct-post-button:hover:not(:disabled) {
                    background: #4338ca;
                }

                .ct-post-button:active:not(:disabled) {
                    transform: scale(0.97);
                }

                .ct-comments-empty {
                    display: flex;
                    flex-direction: column;
                    align-items: center;
                    justify-content: center;
                    text-align: center;
                    gap: 6px;
                    padding: 32px 20px;
                    background: rgba(30, 41, 59, 0.45);
                    border: 1px dashed rgba(148, 163, 184, 0.24);
                    border-radius: 12px;
                    color: #94a3b8;
                }

                .ct-comments-empty-icon {
                    width: 42px;
                    height: 42px;
                    border-radius: 50%;
                    background: rgba(99, 102, 241, 0.14);
                    color: #a5b4fc;
                    display: grid;
                    place-items: center;
                    margin-bottom: 4px;
                }

                .ct-comments-empty strong {
                    font-size: 14.5px;
                    font-weight: 700;
                    color: #e2e8f0;
                }

                .ct-comments-empty span {
                    font-size: 13px;
                    color: #94a3b8;
                }

                .ct-comments-skeleton {
                    display: flex;
                    flex-direction: column;
                    gap: 14px;
                    padding: 6px 0;
                }

                .ct-skeleton-row {
                    display: flex;
                    gap: 12px;
                    align-items: flex-start;
                }

                .ct-skeleton-avatar {
                    width: 34px;
                    height: 34px;
                    border-radius: 50%;
                    background: #1e293b;
                    flex-shrink: 0;
                    animation: ct-pulse 1.4s ease-in-out infinite;
                }

                .ct-skeleton-lines {
                    flex: 1;
                    display: flex;
                    flex-direction: column;
                    gap: 7px;
                    padding-top: 3px;
                }

                .ct-skeleton-line {
                    height: 11px;
                    border-radius: 6px;
                    background: #1e293b;
                    animation: ct-pulse 1.4s ease-in-out infinite;
                }

                @keyframes ct-pulse {
                    0%, 100% { opacity: 0.55; }
                    50% { opacity: 1; }
                }

                .ct-comments-list {
                    display: flex;
                    flex-direction: column;
                }

                .ct-comment {
                    display: flex;
                    gap: 12px;
                    padding: 15px 0;
                    border-bottom: 1px solid rgba(148, 163, 184, 0.12);
                    overflow-wrap: anywhere;
                }

                .ct-comment:last-child {
                    border-bottom: 0;
                    padding-bottom: 2px;
                }

                .ct-comment-avatar {
                    width: 34px;
                    height: 34px;
                    border-radius: 50%;
                    display: grid;
                    place-items: center;
                    font-size: 13px;
                    font-weight: 700;
                    color: #ffffff;
                    flex-shrink: 0;
                    margin-top: 2px;
                }

                .ct-comment-body {
                    flex: 1;
                    min-width: 0;
                }

                .ct-comment-meta {
                    display: flex;
                    align-items: center;
                    gap: 8px;
                    flex-wrap: wrap;
                }

                .ct-comment-user {
                    font-size: 13.5px;
                    font-weight: 700;
                    color: #f8fafc;
                }

                .ct-you-badge {
                    font-size: 10.5px;
                    font-weight: 700;
                    text-transform: uppercase;
                    letter-spacing: 0.04em;
                    padding: 1px 6px;
                    border-radius: 999px;
                    background: rgba(99, 102, 241, 0.22);
                    color: #c7d2fe;
                }

                .ct-comment-time {
                    font-size: 12px;
                    color: #64748b;
                }

                .ct-comment-text {
                    color: #cbd5e1;
                    font-size: 14px;
                    line-height: 1.55;
                    margin: 5px 0 0;
                    white-space: pre-wrap;
                }

                .ct-comment-actions {
                    display: flex;
                    align-items: center;
                    gap: 6px;
                    margin-top: 10px;
                    flex-wrap: wrap;
                }

                .ct-comment-action {
                    display: inline-flex;
                    align-items: center;
                    justify-content: center;
                    gap: 5px;
                    border: 1px solid rgba(148, 163, 184, 0.16);
                    border-radius: 8px;
                    padding: 5px 10px;
                    background: rgba(255, 255, 255, 0.04);
                    color: #cbd5e1;
                    font-size: 12px;
                    font-weight: 600;
                    cursor: pointer;
                    transition: background 0.18s ease, color 0.18s ease, border-color 0.18s ease;
                }

                .ct-comment-action:hover:not(:disabled) {
                    background: rgba(255, 255, 255, 0.1);
                    color: #ffffff;
                    border-color: rgba(148, 163, 184, 0.3);
                }

                .ct-comment-delete {
                    color: #fda4af;
                }

                .ct-comment-delete:hover:not(:disabled) {
                    color: #ffffff;
                    background: #e11d48;
                    border-color: #e11d48;
                }

                .ct-edit-form {
                    display: flex;
                    flex-direction: column;
                    gap: 10px;
                    margin-top: 10px;
                }

                .ct-edit-form textarea {
                    width: 100%;
                    box-sizing: border-box;
                    min-height: 84px;
                    resize: vertical;
                    border: 1px solid rgba(148, 163, 184, 0.28);
                    border-radius: 10px;
                    padding: 11px 13px;
                    background: #0b1120;
                    color: #f8fafc;
                    font-family: inherit;
                    font-size: 14px;
                    line-height: 1.5;
                    outline: none;
                    transition: border-color 0.18s ease, box-shadow 0.18s ease;
                }

                .ct-edit-form textarea:focus {
                    border-color: #818cf8;
                    box-shadow: 0 0 0 3px rgba(99, 102, 241, 0.18);
                }

                .ct-edit-actions {
                    display: flex;
                    align-items: center;
                    gap: 8px;
                    flex-wrap: wrap;
                }

                .ct-edit-actions .ct-post-button {
                    height: 36px;
                    padding: 0 16px;
                    font-size: 13px;
                }

                .ct-cancel-button {
                    height: 36px;
                    border: 1px solid rgba(148, 163, 184, 0.22);
                    border-radius: 10px;
                    padding: 0 16px;
                    background: transparent;
                    color: #cbd5e1;
                    font-size: 13px;
                    font-weight: 600;
                    cursor: pointer;
                    transition: background 0.18s ease, color 0.18s ease;
                }

                .ct-cancel-button:hover:not(:disabled) {
                    background: rgba(255, 255, 255, 0.08);
                    color: #ffffff;
                }

                .ct-muted {
                    color: #94a3b8;
                    font-size: 14px;
                }

                @media (max-width: 1000px) {
                    .ct-grid {
                        grid-template-columns: repeat(2, minmax(0, 1fr));
                        gap: 28px 16px;
                    }

                    .ct-topbar {
                        gap: 16px;
                    }
                }

                @media (max-width: 600px) {
                    .ct-topbar {
                        top: 56px;
                        padding: 10px 14px;
                        flex-wrap: wrap;
                        gap: 10px;
                    }

                    .ct-brand {
                        font-size: 18px;
                    }

                    .ct-search {
                        order: 2;
                        max-width: none;
                        height: 44px;
                    }

                    .ct-search input {
                        font-size: 16px;
                        padding: 0 14px;
                    }

                    .ct-search button {
                        width: 54px;
                    }

                    .ct-categories {
                        scrollbar-width: none;
                        -webkit-overflow-scrolling: touch;
                        padding-bottom: 14px;
                    }

                    .ct-categories::-webkit-scrollbar {
                        display: none;
                    }

                    .ct-category {
                        min-height: 40px;
                        padding: 8px 14px;
                    }

                    .ct-main {
                        padding: 16px 14px 36px;
                    }

                    .ct-heading {
                        margin-bottom: 16px;
                    }

                    .ct-heading h1 {
                        font-size: 22px;
                    }

                    .ct-grid {
                        grid-template-columns: minmax(0, 1fr);
                        gap: 24px;
                    }

                    .ct-thumbnail {
                        border-radius: 10px;
                    }

                    .ct-video-text h3 {
                        font-size: 15px;
                    }

                    .ct-modal {
                        padding: 0;
                        align-items: flex-end;
                    }

                    .ct-player {
                        max-height: 94dvh;
                        border-radius: 16px 16px 0 0;
                        padding-bottom: env(safe-area-inset-bottom);
                    }

                    .ct-player-header {
                        padding: 12px 14px;
                    }

                    .ct-close {
                        width: 40px;
                        height: 40px;
                    }

                    .ct-interactions {
                        padding: 14px;
                    }

                    .ct-like-row {
                        flex-direction: column;
                        align-items: stretch;
                    }

                    .ct-player-actions {
                        display: grid;
                        grid-template-columns: 1fr 1fr;
                        width: 100%;
                    }

                    .ct-like-button,
                    .ct-watch-later-button {
                        width: 100%;
                        min-height: 44px;
                        padding: 10px 10px;
                        font-size: 13.5px;
                    }

                    .ct-comment-form {
                        flex-direction: column;
                        align-items: stretch;
                    }

                    .ct-composer-avatar {
                        display: none;
                    }

                    .ct-comment-input-wrap {
                        width: 100%;
                    }

                    .ct-comment-input {
                        width: 100%;
                        font-size: 16px;
                        min-height: 44px;
                    }

                    .ct-post-button {
                        width: 100%;
                        min-height: 44px;
                    }

                    .ct-comment-actions,
                    .ct-edit-actions {
                        display: flex;
                        gap: 8px;
                    }

                    .ct-comment-action,
                    .ct-cancel-button {
                        min-height: 38px;
                        flex: 1;
                    }
                }
            `}</style>

            <header className="ct-topbar">
                <div className="ct-brand">
                    <span className="ct-logo">▶</span>
                    <span>ChallengeTube</span>
                </div>

                <form className="ct-search" onSubmit={handleSubmit}>
                    <input
                        type="search"
                        placeholder="Search learning videos"
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                    />
                    <button type="submit" aria-label="Search">
                        ⌕
                    </button>
                </form>
            </header>

            <main className="ct-main">
                <div className="ct-heading">
                    <h1>Explore videos</h1>
                    <p>Learn something new, one video at a time.</p>
                </div>

                <nav className="ct-categories">
                    {categories.map((category) => (
                        <button
                            type="button"
                            key={category}
                            className={`ct-category ${
                                activeCategory === category ? "active" : ""
                            }`}
                            onClick={() => chooseCategory(category)}
                        >
                            {category}
                        </button>
                    ))}
                </nav>

                {error && <div className="ct-error">{error}</div>}

                {loading ? (
                    <div className="ct-loader">Loading videos...</div>
                ) : videos.length === 0 && !error ? (
                    <div className="ct-empty">
                        <h3>No videos found</h3>
                        <p>Try searching for another topic.</p>
                    </div>
                ) : (
                    <div className="ct-grid">
                        {videos.map((video) => {
                            const cardInteraction =
                                interactions[video.videoId];

                            return (
                                <article
                                    className="ct-card"
                                    key={video.videoId}
                                    onClick={() => openVideo(video)}
                                >
                                    <div className="ct-thumbnail">
                                        <img
                                            src={video.thumbnail}
                                            alt={video.title}
                                            loading="lazy"
                                        />
                                        <div className="ct-play">
                                            <span>▶</span>
                                        </div>
                                    </div>

                                    <div className="ct-video-info">
                                        <div className="ct-channel-icon">
                                            {video.channelTitle
                                                ?.charAt(0)
                                                ?.toUpperCase() || "Y"}
                                        </div>

                                        <div className="ct-video-text">
                                            <h3>{video.title}</h3>
                                            <p>{video.channelTitle}</p>
                                            <p>
                                                {video.publishedAt &&
                                                    new Date(
                                                        video.publishedAt
                                                    ).toLocaleDateString(
                                                        "en-IN",
                                                        {
                                                            day: "numeric",
                                                            month: "short",
                                                            year: "numeric",
                                                        }
                                                    )}
                                            </p>

                                            <div className="ct-card-likes">
                                                <span className="ct-card-like-count">
                                                    👍{" "}
                                                    {cardInteraction?.likesCount ??
                                                        0}{" "}
                                                    {(cardInteraction?.likesCount ??
                                                        0) === 1
                                                        ? "like"
                                                        : "likes"}
                                                </span>

                                                {cardInteraction?.likedByMe && (
                                                    <span className="ct-card-liked">
                                                        ❤️ Liked
                                                    </span>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                </article>
                            );
                        })}
                    </div>
                )}
            </main>

            {selectedVideo && (
                <div
                    className="ct-modal"
                    role="dialog"
                    aria-modal="true"
                    aria-label={selectedVideo.title}
                    onClick={closeVideo}
                >
                    <div
                        className="ct-player"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="ct-player-header">
                            <h2>{selectedVideo.title}</h2>
                            <button
                                type="button"
                                className="ct-close"
                                onClick={closeVideo}
                                aria-label="Close video"
                            >
                                ×
                            </button>
                        </div>

                        <iframe
                            className="ct-iframe"
                            src={`https://www.youtube.com/embed/${selectedVideo.videoId}?autoplay=1`}
                            title={selectedVideo.title}
                            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                            allowFullScreen
                        />

                        <section className="ct-interactions">
                            {interactionError && (
                                <div className="ct-interaction-error" role="alert">
                                    <AlertTriangleIcon size={16} />
                                    <span>{interactionError}</span>
                                </div>
                            )}

                            <div className="ct-like-row">
                                <div className="ct-video-meta-pill">
                                    <div
                                        className="ct-channel-avatar-sm"
                                        style={{
                                            background: getAvatarHue(
                                                selectedVideo.channelTitle || "C"
                                            ),
                                        }}
                                        aria-hidden="true"
                                    >
                                        {selectedVideo.channelTitle
                                            ?.charAt(0)
                                            ?.toUpperCase() || "C"}
                                    </div>
                                    <div className="ct-meta-text">
                                        <div className="ct-meta-channel">
                                            {selectedVideo.channelTitle ||
                                                "ChallengeTube Video"}
                                        </div>
                                        <div className="ct-meta-sub">
                                            {currentInteraction?.likesCount ?? 0}{" "}
                                            {(currentInteraction?.likesCount ??
                                                0) === 1
                                                ? "like"
                                                : "likes"}
                                            {selectedVideo.publishedAt
                                                ? ` · ${new Date(
                                                      selectedVideo.publishedAt
                                                  ).toLocaleDateString(
                                                      "en-IN",
                                                      {
                                                          day: "numeric",
                                                          month: "short",
                                                          year: "numeric",
                                                      }
                                                  )}`
                                                : ""}
                                        </div>
                                    </div>
                                </div>

                                <div className="ct-player-actions">
                                    <button
                                        type="button"
                                        className={`ct-like-button ${
                                            currentInteraction?.likedByMe
                                                ? "liked"
                                                : ""
                                        }`}
                                        onClick={handleLike}
                                        disabled={likeLoading}
                                        aria-pressed={Boolean(
                                            currentInteraction?.likedByMe
                                        )}
                                    >
                                        <ThumbsUpIcon
                                            size={16}
                                            filled={Boolean(
                                                currentInteraction?.likedByMe
                                            )}
                                        />
                                        <span>
                                            {likeLoading
                                                ? "Updating..."
                                                : currentInteraction?.likedByMe
                                                  ? "Liked"
                                                  : "Like"}
                                        </span>
                                        <span className="ct-like-count-pill">
                                            {currentInteraction?.likesCount ?? 0}
                                        </span>
                                    </button>

                                    <button
                                        type="button"
                                        className={`ct-watch-later-button ${
                                            savedVideoIds[selectedVideo.videoId]
                                                ? "saved"
                                                : ""
                                        }`}
                                        onClick={() =>
                                            saveToWatchLater(selectedVideo)
                                        }
                                        disabled={savingVideo}
                                    >
                                        <BookmarkIcon
                                            size={16}
                                            filled={Boolean(
                                                savedVideoIds[
                                                    selectedVideo.videoId
                                                ]
                                            )}
                                        />
                                        <span>
                                            {savingVideo
                                                ? "Saving..."
                                                : savedVideoIds[
                                                        selectedVideo.videoId
                                                    ]
                                                  ? "Saved"
                                                  : "Watch Later"}
                                        </span>
                                    </button>
                                </div>
                            </div>

                            {watchLaterStatus.text && (
                                <div
                                    className={`ct-status-banner ${watchLaterStatus.type}`}
                                    role="status"
                                >
                                    {watchLaterStatus.type === "success" ? (
                                        <CheckCircleIcon size={15} />
                                    ) : (
                                        <AlertTriangleIcon size={15} />
                                    )}
                                    <span>{watchLaterStatus.text}</span>
                                </div>
                            )}

                            <hr className="ct-divider" />

                            <div className="ct-comments-header">
                                <MessageSquareIcon size={18} />
                                <h3 className="ct-comments-title">Comments</h3>
                                <span className="ct-comments-count">
                                    {currentInteraction?.comments?.length ?? 0}
                                </span>
                            </div>

                            <form
                                className="ct-comment-form"
                                onSubmit={handleComment}
                            >
                                <div
                                    className="ct-composer-avatar"
                                    aria-hidden="true"
                                >
                                    <UserIcon size={17} />
                                </div>

                                <div className="ct-comment-input-wrap">
                                    <input
                                        className="ct-comment-input"
                                        value={commentText}
                                        onChange={(e) =>
                                            setCommentText(e.target.value)
                                        }
                                        placeholder="Share your thoughts or ask a question..."
                                        maxLength={1000}
                                        aria-label="Write a comment"
                                    />
                                    {commentText.length > 750 && (
                                        <span
                                            className={`ct-char-counter ${
                                                commentText.length > 950
                                                    ? "warn"
                                                    : ""
                                            }`}
                                        >
                                            {commentText.length}/1000
                                        </span>
                                    )}
                                </div>

                                <button
                                    type="submit"
                                    className="ct-post-button"
                                    disabled={
                                        commentLoading || !commentText.trim()
                                    }
                                >
                                    <SendIcon size={15} />
                                    <span>
                                        {commentLoading ? "Posting..." : "Post"}
                                    </span>
                                </button>
                            </form>

                            {!currentInteraction && (
                                <div
                                    className="ct-comments-skeleton"
                                    aria-label="Loading comments"
                                >
                                    {[1, 2].map((n) => (
                                        <div className="ct-skeleton-row" key={n}>
                                            <div className="ct-skeleton-avatar" />
                                            <div className="ct-skeleton-lines">
                                                <div
                                                    className="ct-skeleton-line"
                                                    style={{ width: "26%" }}
                                                />
                                                <div
                                                    className="ct-skeleton-line"
                                                    style={{ width: "78%" }}
                                                />
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}

                            {currentInteraction?.comments?.length === 0 && (
                                <div className="ct-comments-empty">
                                    <div className="ct-comments-empty-icon">
                                        <MessageSquareIcon size={20} />
                                    </div>
                                    <strong>No comments yet</strong>
                                    <span>
                                        Be the first to share a note or start the conversation.
                                    </span>
                                </div>
                            )}

                            {currentInteraction?.comments?.length > 0 && (
                                <div className="ct-comments-list">
                                    {currentInteraction.comments.map(
                                        (comment) => {
                                            const wasEdited =
                                                comment.createdAt &&
                                                comment.updatedAt &&
                                                new Date(
                                                    comment.updatedAt
                                                ).getTime() -
                                                    new Date(
                                                        comment.createdAt
                                                    ).getTime() >
                                                    1500;

                                            return (
                                                <div
                                                    className="ct-comment"
                                                    key={comment._id}
                                                >
                                                    <div
                                                        className="ct-comment-avatar"
                                                        style={{
                                                            background:
                                                                getAvatarHue(
                                                                    comment.username ||
                                                                        "U"
                                                                ),
                                                        }}
                                                        aria-hidden="true"
                                                    >
                                                        {comment.username
                                                            ?.charAt(0)
                                                            ?.toUpperCase() ||
                                                            "U"}
                                                    </div>

                                                    <div className="ct-comment-body">
                                                        <div className="ct-comment-meta">
                                                            <span className="ct-comment-user">
                                                                {comment.username}
                                                            </span>
                                                            {comment.isMine && (
                                                                <span className="ct-you-badge">
                                                                    You
                                                                </span>
                                                            )}
                                                            {comment.createdAt && (
                                                                <span className="ct-comment-time">
                                                                    {formatRelativeTime(
                                                                        comment.createdAt
                                                                    )}
                                                                    {wasEdited
                                                                        ? " (edited)"
                                                                        : ""}
                                                                </span>
                                                            )}
                                                        </div>

                                                        {editingCommentId ===
                                                        comment._id ? (
                                                            <form
                                                                className="ct-edit-form"
                                                                onSubmit={(e) =>
                                                                    handleEditComment(
                                                                        e,
                                                                        comment._id
                                                                    )
                                                                }
                                                            >
                                                                <textarea
                                                                    value={
                                                                        editingCommentText
                                                                    }
                                                                    onChange={(e) =>
                                                                        setEditingCommentText(
                                                                            e
                                                                                .target
                                                                                .value
                                                                        )
                                                                    }
                                                                    maxLength={1000}
                                                                    required
                                                                    autoFocus
                                                                    aria-label="Edit your comment"
                                                                    disabled={
                                                                        commentActionLoading
                                                                    }
                                                                />

                                                                <div className="ct-edit-actions">
                                                                    <button
                                                                        type="submit"
                                                                        className="ct-post-button"
                                                                        disabled={
                                                                            commentActionLoading ||
                                                                            !editingCommentText.trim()
                                                                        }
                                                                    >
                                                                        {commentActionLoading
                                                                            ? "Saving..."
                                                                            : "Save"}
                                                                    </button>

                                                                    <button
                                                                        type="button"
                                                                        className="ct-cancel-button"
                                                                        onClick={
                                                                            cancelEditingComment
                                                                        }
                                                                        disabled={
                                                                            commentActionLoading
                                                                        }
                                                                    >
                                                                        Cancel
                                                                    </button>
                                                                </div>
                                                            </form>
                                                        ) : (
                                                            <>
                                                                <p className="ct-comment-text">
                                                                    {comment.text}
                                                                </p>

                                                                {comment.isMine && (
                                                                    <div className="ct-comment-actions">
                                                                        <button
                                                                            type="button"
                                                                            className="ct-comment-action"
                                                                            onClick={() =>
                                                                                startEditingComment(
                                                                                    comment
                                                                                )
                                                                            }
                                                                        >
                                                                            <EditIcon
                                                                                size={
                                                                                    13
                                                                                }
                                                                            />
                                                                            Edit
                                                                        </button>

                                                                        <button
                                                                            type="button"
                                                                            className="ct-comment-action ct-comment-delete"
                                                                            onClick={() =>
                                                                                handleDeleteComment(
                                                                                    comment._id
                                                                                )
                                                                            }
                                                                            disabled={
                                                                                commentActionLoading
                                                                            }
                                                                        >
                                                                            <TrashIcon
                                                                                size={
                                                                                    13
                                                                                }
                                                                            />
                                                                            Delete
                                                                        </button>
                                                                    </div>
                                                                )}
                                                            </>
                                                        )}
                                                    </div>
                                                </div>
                                            );
                                        }
                                    )}
                                </div>
                            )}
                        </section>
                    </div>
                </div>
            )}
        </div>
    );
}

export default Videos;
