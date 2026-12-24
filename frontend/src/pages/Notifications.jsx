import { useEffect, useState, useCallback } from "react";
import { Link } from "react-router-dom";
import API, { extractErrorMessage } from "../services/api";
import { LoadingState, ErrorState, EmptyState } from "../components/UIStates";
import {
    BellIcon,
    CheckCircleIcon,
    XCircleIcon,
    AwardIcon,
    ZapIcon,
    ArrowRightIcon
} from "../components/Icons";

function getNotificationMeta(type) {
    switch (type) {
        case "approved":
            return {
                title: "Submission Approved",
                icon: <CheckCircleIcon size={16} style={{ color: "#059669" }} />
            };
        case "rejected":
            return {
                title: "Submission Rejected",
                icon: <XCircleIcon size={16} style={{ color: "#be123c" }} />
            };
        case "badge":
            return {
                title: "Badge Unlocked",
                icon: <ZapIcon size={16} style={{ color: "#4338ca" }} />
            };
        case "certificate":
            return {
                title: "Certificate Issued",
                icon: <AwardIcon size={16} style={{ color: "#b48f1f" }} />
            };
        default:
            return {
                title: "Notification",
                icon: <BellIcon size={16} style={{ color: "#475569" }} />
            };
    }
}

function Notifications() {
    const [notifications, setNotifications] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const fetchNotifications = useCallback(async () => {
        const token = localStorage.getItem("token");
        if (!token) {
            setError("Please sign in to view notifications.");
            setLoading(false);
            return;
        }

        setLoading(true);
        setError("");
        try {
            const response = await API.get("/notifications");
            setNotifications(Array.isArray(response.data) ? response.data : []);
        } catch (err) {
            setError(
                extractErrorMessage(err, "Failed to load notifications.")
            );
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchNotifications();
    }, [fetchNotifications]);

    const handleMarkAsRead = async (notificationId) => {
        try {
            await API.patch(`/notifications/${notificationId}/read`, {});
            setNotifications((prev) =>
                prev.map((n) =>
                    n._id === notificationId ? { ...n, isRead: true } : n
                )
            );
            window.dispatchEvent(new Event("ct-auth-change"));
        } catch (err) {
            alert(
                extractErrorMessage(err, "Failed to mark notification as read.")
            );
        }
    };

    if (loading) {
        return (
            <div className="notifications-page">
                <LoadingState message="Loading notifications..." />
            </div>
        );
    }

    if (error) {
        return (
            <div className="notifications-page">
                <ErrorState
                    title="Notifications Unavailable"
                    message={error}
                    onRetry={
                        localStorage.getItem("token")
                            ? fetchNotifications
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

    return (
        <div className="notifications-page">
            <h1>Notifications</h1>
            <p className="notification-subtitle">
                Updates on submission reviews, unlocked badges, and issued certificates.
            </p>

            {notifications.length === 0 ? (
                <EmptyState
                    icon={<BellIcon size={30} />}
                    title="No notifications"
                    message="Updates regarding your submissions and certificates will appear here."
                />
            ) : (
                <div className="notifications-list">
                    {notifications.map((notification) => {
                        const meta = getNotificationMeta(notification.type);
                        return (
                            <div
                                key={notification._id}
                                className={`notification-card ${
                                    notification.isRead ? "read" : "unread"
                                }`}
                            >
                                <div className="notification-content">
                                    <h3 style={{ display: "inline-flex", alignItems: "center", gap: "8px" }}>
                                        {meta.icon}
                                        {meta.title}
                                    </h3>
                                    <p>{notification.message}</p>
                                    <small>
                                        {new Date(
                                            notification.createdAt
                                        ).toLocaleString()}
                                    </small>

                                    {notification.type === "certificate" && (
                                        <div style={{ marginTop: "10px" }}>
                                            <Link
                                                to="/certificates"
                                                className="btn-primary"
                                                style={{ padding: "7px 14px", fontSize: "13px" }}
                                            >
                                                View Certificate
                                                <ArrowRightIcon size={14} />
                                            </Link>
                                        </div>
                                    )}
                                </div>

                                {!notification.isRead ? (
                                    <button
                                        type="button"
                                        className="mark-read-btn"
                                        onClick={() => handleMarkAsRead(notification._id)}
                                    >
                                        Mark read
                                    </button>
                                ) : (
                                    <span className="read-status">Read</span>
                                )}
                            </div>
                        );
                    })}
                </div>
            )}
        </div>
    );
}

export default Notifications;
