import { NavLink, Link, useNavigate, useLocation } from "react-router-dom";
import { useState, useEffect } from "react";
import API from "../services/api";
import { BellIcon, LogOutIcon, PlusIcon } from "./Icons";

function Navbar() {
    const navigate = useNavigate();
    const location = useLocation();

    const [isLoggedIn, setIsLoggedIn] = useState(
        Boolean(localStorage.getItem("token"))
    );
    const [unreadCount, setUnreadCount] = useState(0);
    const [menuOpen, setMenuOpen] = useState(false);

    useEffect(() => {
        const fetchUnreadCount = async () => {
            const token = localStorage.getItem("token");

            if (!token) {
                setUnreadCount(0);
                return;
            }

            try {
                const response = await API.get("/notifications");
                const notifications = Array.isArray(response.data)
                    ? response.data
                    : response.data.notifications || [];

                const unread = notifications.filter(
                    (notification) => !notification.isRead
                ).length;

                setUnreadCount(unread);
            } catch {
                // Silent fail for badge count
            }
        };

        fetchUnreadCount();

        const handleAuthChange = () => {
            setIsLoggedIn(Boolean(localStorage.getItem("token")));
            fetchUnreadCount();
        };

        window.addEventListener("storage", handleAuthChange);
        window.addEventListener("ct-auth-change", handleAuthChange);

        return () => {
            window.removeEventListener("storage", handleAuthChange);
            window.removeEventListener("ct-auth-change", handleAuthChange);
        };
    }, [location.pathname]);

    useEffect(() => {
        setMenuOpen(false);
    }, [location.pathname]);

    useEffect(() => {
        if (!menuOpen) return;
        const prev = document.body.style.overflow;
        document.body.style.overflow = "hidden";
        return () => {
            document.body.style.overflow = prev;
        };
    }, [menuOpen]);

    const handleLogout = () => {
        localStorage.removeItem("token");
        setIsLoggedIn(false);
        setUnreadCount(0);
        setMenuOpen(false);
        window.dispatchEvent(new Event("ct-auth-change"));
        navigate("/");
    };

    const linkClass = ({ isActive }) =>
        `nav-item${isActive ? " active" : ""}`;

    return (
        <header className="navbar-wrapper">
            {menuOpen && (
                <div
                    className="nav-backdrop"
                    aria-hidden="true"
                    onClick={() => setMenuOpen(false)}
                />
            )}
            <nav className="navbar" aria-label="Main navigation">
                <Link to="/" className="logo-link">
                    <span className="logo-mark" aria-hidden="true">CT</span>
                    <span className="logo-text">
                        Challenge<span>Tube</span>
                    </span>
                </Link>

                <button
                    type="button"
                    className="nav-toggle"
                    aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
                    aria-expanded={menuOpen}
                    aria-controls="primary-nav-links"
                    onClick={() => setMenuOpen((prev) => !prev)}
                >
                    <span className={`hamburger ${menuOpen ? "open" : ""}`} />
                </button>

                <div
                    id="primary-nav-links"
                    className={`nav-links${menuOpen ? " is-open" : ""}`}
                >
                    <div className="nav-group">
                        <NavLink to="/" end className={linkClass}>
                            Home
                        </NavLink>
                        <NavLink to="/videos" className={linkClass}>
                            Videos
                        </NavLink>
                        <NavLink to="/challenges" className={linkClass}>
                            Challenges
                        </NavLink>
                        <NavLink to="/leaderboard" className={linkClass}>
                            Leaderboard
                        </NavLink>
                        {isLoggedIn && (
                            <>
                                <NavLink to="/dashboard" className={linkClass}>
                                    Dashboard
                                </NavLink>
                                <NavLink to="/certificates" className={linkClass}>
                                    Certificates
                                </NavLink>
                            </>
                        )}
                    </div>

                    <div className="nav-group nav-group-secondary">
                        {isLoggedIn ? (
                            <>
                                <NavLink to="/watch-later" className={linkClass}>
                                    Watch Later
                                </NavLink>
                                <NavLink to="/watch-history" className={linkClass}>
                                    History
                                </NavLink>
                                <NavLink to="/create-challenge" className={linkClass}>
                                    <PlusIcon size={14} />
                                    New Challenge
                                </NavLink>
                                <NavLink
                                    to="/notifications"
                                    className={({ isActive }) =>
                                        `nav-item notification-link${isActive ? " active" : ""}`
                                    }
                                    aria-label={`Notifications${unreadCount > 0 ? ` (${unreadCount} unread)` : ""}`}
                                >
                                    <BellIcon size={16} />
                                    <span className="nav-label-mobile-only">Notifications</span>
                                    {unreadCount > 0 && (
                                        <span className="notification-badge">
                                            {unreadCount > 99 ? "99+" : unreadCount}
                                        </span>
                                    )}
                                </NavLink>
                                <NavLink to="/profile" className={linkClass}>
                                    Profile
                                </NavLink>
                                <button
                                    type="button"
                                    onClick={handleLogout}
                                    className="nav-logout-btn"
                                    title="Sign out"
                                    style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}
                                >
                                    <LogOutIcon size={14} />
                                    Logout
                                </button>
                            </>
                        ) : (
                            <>
                                <NavLink to="/login" className={linkClass}>
                                    Sign in
                                </NavLink>
                                <Link to="/register" className="nav-cta-btn">
                                    Get started
                                </Link>
                            </>
                        )}
                    </div>
                </div>
            </nav>
        </header>
    );
}

export default Navbar;
