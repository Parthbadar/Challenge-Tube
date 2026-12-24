import { NavLink } from "react-router-dom";
import { useEffect, useState } from "react";
import {
    HomeIcon,
    TargetIcon,
    PlaySquareIcon,
    TrophyIcon,
    BarChartIcon,
    UserIcon
} from "./Icons";

function MobileBottomNav() {
    const [isLoggedIn, setIsLoggedIn] = useState(
        Boolean(localStorage.getItem("token"))
    );

    useEffect(() => {
        const syncAuth = () => {
            setIsLoggedIn(Boolean(localStorage.getItem("token")));
        };
        window.addEventListener("storage", syncAuth);
        window.addEventListener("ct-auth-change", syncAuth);
        return () => {
            window.removeEventListener("storage", syncAuth);
            window.removeEventListener("ct-auth-change", syncAuth);
        };
    }, []);

    const items = [
        { to: "/", label: "Home", Icon: HomeIcon, end: true },
        { to: "/challenges", label: "Challenges", Icon: TargetIcon },
        { to: "/videos", label: "Videos", Icon: PlaySquareIcon },
        { to: "/leaderboard", label: "Rankings", Icon: TrophyIcon },
        isLoggedIn
            ? { to: "/dashboard", label: "Dashboard", Icon: BarChartIcon }
            : { to: "/login", label: "Sign in", Icon: UserIcon }
    ];

    return (
        <nav className="mobile-bottom-nav" aria-label="Quick mobile navigation">
            {items.map(({ to, label, Icon, end }) => (
                <NavLink
                    key={to}
                    to={to}
                    end={end}
                    className={({ isActive }) =>
                        `mobile-nav-item${isActive ? " active" : ""}`
                    }
                >
                    <Icon size={19} />
                    <span className="mobile-nav-label">{label}</span>
                </NavLink>
            ))}
        </nav>
    );
}

export default MobileBottomNav;
