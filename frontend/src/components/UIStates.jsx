import React from "react";
import { AlertTriangleIcon, InboxIcon } from "./Icons";

export function LoadingState({ message = "Loading..." }) {
    return (
        <div className="ct-state-box" role="status" aria-live="polite">
            <div className="ct-spinner" aria-hidden="true" />
            <p>{message}</p>
        </div>
    );
}

export function ErrorState({
    title = "Something went wrong",
    message = "Please try again in a moment.",
    onRetry,
    action
}) {
    return (
        <div className="ct-state-box ct-state-error" role="alert">
            <div className="ct-state-icon" style={{ color: "#be123c" }}>
                <AlertTriangleIcon size={32} />
            </div>
            <h3>{title}</h3>
            <p>{message}</p>
            <div className="ct-state-actions">
                {onRetry && (
                    <button
                        type="button"
                        className="btn-primary"
                        onClick={onRetry}
                    >
                        Retry
                    </button>
                )}
                {action}
            </div>
        </div>
    );
}

export function EmptyState({
    icon,
    title = "Nothing here yet",
    message = "",
    action
}) {
    return (
        <div className="ct-state-box">
            <div className="ct-state-icon" style={{ color: "#64748b" }}>
                {icon || <InboxIcon size={32} />}
            </div>
            <h3>{title}</h3>
            {message && <p>{message}</p>}
            {action && <div className="ct-state-actions">{action}</div>}
        </div>
    );
}

export class ErrorBoundary extends React.Component {
    constructor(props) {
        super(props);
        this.state = { hasError: false, errorMessage: "" };
    }

    static getDerivedStateFromError(error) {
        return {
            hasError: true,
            errorMessage: error?.message || "Unexpected application error."
        };
    }

    componentDidCatch(error, info) {
        console.error("App ErrorBoundary caught:", error, info);
    }

    render() {
        if (this.state.hasError) {
            return (
                <div className="page-shell">
                    <ErrorState
                        title="Unexpected Error"
                        message={this.state.errorMessage}
                        onRetry={() => window.location.reload()}
                    />
                </div>
            );
        }
        return this.props.children;
    }
}
