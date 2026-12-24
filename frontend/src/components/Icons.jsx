/**
 * Crisp, uniform 1.75px stroke SVG icons (zero external dependencies).
 * Replaces emojis across the entire app for a clean, professional SaaS aesthetic.
 */

function Icon({ size = 18, className = "", strokeWidth = 1.75, children, ...props }) {
    return (
        <svg
            width={size}
            height={size}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeLinejoin="round"
            className={`ct-icon ${className}`}
            aria-hidden="true"
            {...props}
        >
            {children}
        </svg>
    );
}

export const HomeIcon = (p) => (
    <Icon {...p}>
        <path d="M3 10.5 12 3l9 7.5" />
        <path d="M5 9.5V20a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V9.5" />
    </Icon>
);

export const PlaySquareIcon = (p) => (
    <Icon {...p}>
        <rect x="3" y="4" width="18" height="16" rx="3" />
        <polygon points="10 9 15 12 10 15 10 9" fill="currentColor" stroke="none" />
    </Icon>
);

export const TargetIcon = (p) => (
    <Icon {...p}>
        <circle cx="12" cy="12" r="9" />
        <circle cx="12" cy="12" r="5" />
        <circle cx="12" cy="12" r="1.5" fill="currentColor" />
    </Icon>
);

export const TrophyIcon = (p) => (
    <Icon {...p}>
        <path d="M8 21h8" />
        <path d="M12 17v4" />
        <path d="M7 4h10v5a5 5 0 0 1-10 0V4Z" />
        <path d="M7 6H4v2a3 3 0 0 0 3 3" />
        <path d="M17 6h3v2a3 3 0 0 1-3 3" />
    </Icon>
);

export const BarChartIcon = (p) => (
    <Icon {...p}>
        <path d="M4 20h16" />
        <path d="M7 16v-5" />
        <path d="M12 16V7" />
        <path d="M17 16v-3" />
    </Icon>
);

export const AwardIcon = (p) => (
    <Icon {...p}>
        <circle cx="12" cy="8.5" r="5.5" />
        <path d="m8.8 13.4-1.3 7.6 4.5-2.4 4.5 2.4-1.3-7.6" />
    </Icon>
);

export const BellIcon = (p) => (
    <Icon {...p}>
        <path d="M18 8a6 6 0 1 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" />
        <path d="M13.73 21a2 2 0 0 1-3.46 0" />
    </Icon>
);

export const UserIcon = (p) => (
    <Icon {...p}>
        <circle cx="12" cy="8" r="4" />
        <path d="M4 20a8 8 0 0 1 16 0" />
    </Icon>
);

export const SearchIcon = (p) => (
    <Icon {...p}>
        <circle cx="11" cy="11" r="7" />
        <path d="m20 20-3.5-3.5" />
    </Icon>
);

export const CalendarIcon = (p) => (
    <Icon {...p}>
        <rect x="3" y="4" width="18" height="17" rx="2" />
        <path d="M16 2v4M8 2v4M3 10h18" />
    </Icon>
);

export const ClockIcon = (p) => (
    <Icon {...p}>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 7v5l3 2" />
    </Icon>
);

export const UsersIcon = (p) => (
    <Icon {...p}>
        <circle cx="9" cy="8" r="3.5" />
        <path d="M2.5 19a6.5 6.5 0 0 1 13 0" />
        <path d="M16 6.5a3 3 0 0 1 0 5.5" />
        <path d="M21.5 19a5.5 5.5 0 0 0-4.2-5.3" />
    </Icon>
);

export const ZapIcon = (p) => (
    <Icon {...p}>
        <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
    </Icon>
);

export const FlameIcon = (p) => (
    <Icon {...p}>
        <path d="M12 22c4.4 0 7-3 7-7 0-3.6-2.5-6.2-4.5-8.5C13.6 5.4 13 4 12.5 2 9.5 4.2 8 7.4 8 10.5c0 .7.1 1.4.3 2-.9-.5-1.6-1.4-1.8-2.5C5.5 11.4 5 13.1 5 15c0 4 2.6 7 7 7Z" />
    </Icon>
);

export const CheckCircleIcon = (p) => (
    <Icon {...p}>
        <circle cx="12" cy="12" r="9" />
        <path d="m8.5 12.5 2.5 2.5 4.5-5" />
    </Icon>
);

export const XCircleIcon = (p) => (
    <Icon {...p}>
        <circle cx="12" cy="12" r="9" />
        <path d="m15 9-6 6M9 9l6 6" />
    </Icon>
);

export const AlertTriangleIcon = (p) => (
    <Icon {...p}>
        <path d="m10.3 3.9-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.7-3l-8-14a2 2 0 0 0-3.4 0Z" />
        <path d="M12 9v4M12 17h.01" />
    </Icon>
);

export const LockIcon = (p) => (
    <Icon {...p}>
        <rect x="4" y="11" width="16" height="10" rx="2" />
        <path d="M8 11V7a4 4 0 0 1 8 0v4" />
    </Icon>
);

export const DownloadIcon = (p) => (
    <Icon {...p}>
        <path d="M12 3v12" />
        <path d="m7 10 5 5 5-5" />
        <path d="M5 21h14" />
    </Icon>
);

export const PrinterIcon = (p) => (
    <Icon {...p}>
        <path d="M6 9V3h12v6" />
        <rect x="4" y="9" width="16" height="8" rx="2" />
        <rect x="7" y="14" width="10" height="7" rx="1" />
    </Icon>
);

export const EyeIcon = (p) => (
    <Icon {...p}>
        <path d="M2 12s3.8-7 10-7 10 7 10 7-3.8 7-10 7-10-7-10-7Z" />
        <circle cx="12" cy="12" r="3" />
    </Icon>
);

export const PlusIcon = (p) => (
    <Icon {...p}>
        <path d="M12 5v14M5 12h14" />
    </Icon>
);

export const ArrowRightIcon = (p) => (
    <Icon {...p}>
        <path d="M5 12h14" />
        <path d="m13 6 6 6-6 6" />
    </Icon>
);

export const ArrowLeftIcon = (p) => (
    <Icon {...p}>
        <path d="M19 12H5" />
        <path d="m11 18-6-6 6-6" />
    </Icon>
);

export const ExternalLinkIcon = (p) => (
    <Icon {...p}>
        <path d="M15 3h6v6" />
        <path d="M10 14 21 3" />
        <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
    </Icon>
);

export const ShieldCheckIcon = (p) => (
    <Icon {...p}>
        <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z" />
        <path d="m9 12 2 2 4-4" />
    </Icon>
);

export const InboxIcon = (p) => (
    <Icon {...p}>
        <path d="M4 13V6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v7" />
        <path d="M4 13h4l2 3h4l2-3h4v5a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-5Z" />
    </Icon>
);

export const BookOpenIcon = (p) => (
    <Icon {...p}>
        <path d="M2 5a2 2 0 0 1 2-2h5a4 4 0 0 1 3 1.3A4 4 0 0 1 15 3h5a2 2 0 0 1 2 2v13a1 1 0 0 1-1 1h-6a3 3 0 0 0-3 2 3 3 0 0 0-3-2H3a1 1 0 0 1-1-1V5Z" />
        <path d="M12 4.3V21" />
    </Icon>
);

export const ClipboardIcon = (p) => (
    <Icon {...p}>
        <rect x="6" y="4" width="12" height="17" rx="2" />
        <path d="M9 4V3h6v1" />
        <path d="M9 10h6M9 14h6M9 18h3" />
    </Icon>
);

export const LogOutIcon = (p) => (
    <Icon {...p}>
        <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
        <path d="m16 17 5-5-5-5" />
        <path d="M21 12H9" />
    </Icon>
);

export const EditIcon = (p) => (
    <Icon {...p}>
        <path d="M12 20h9" />
        <path d="M16.5 3.5a2.1 2.1 0 1 1 3 3L7 19l-4 1 1-4Z" />
    </Icon>
);

export const TrashIcon = (p) => (
    <Icon {...p}>
        <path d="M3 6h18" />
        <path d="M8 6V4h8v2" />
        <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6" />
    </Icon>
);

export const ThumbsUpIcon = ({ filled = false, ...p }) => (
    <Icon {...p}>
        <path
            d="M7 10v11M15 5.88 14 10h5.83a2 2 0 0 1 1.92 2.56l-2.33 8A2 2 0 0 1 17.5 22H4a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2h2.76a2 2 0 0 0 1.79-1.11L12 2a3.13 3.13 0 0 1 3 3.88Z"
            fill={filled ? "currentColor" : "none"}
        />
    </Icon>
);

export const BookmarkIcon = ({ filled = false, ...p }) => (
    <Icon {...p}>
        <path
            d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"
            fill={filled ? "currentColor" : "none"}
        />
    </Icon>
);

export const MessageSquareIcon = (p) => (
    <Icon {...p}>
        <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
    </Icon>
);

export const SendIcon = (p) => (
    <Icon {...p}>
        <path d="M22 2 11 13" />
        <path d="M22 2 15 22l-4-9-9-4Z" />
    </Icon>
);
