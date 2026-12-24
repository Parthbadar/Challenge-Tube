import { useEffect, useState, useCallback, useMemo } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import API, { extractErrorMessage } from "../services/api";
import { LoadingState, ErrorState, EmptyState } from "../components/UIStates";

function getSafeHref(url) {
    try {
        const parsed = new URL(url);
        return parsed.protocol === "http:" || parsed.protocol === "https:"
            ? parsed.href
            : null;
    } catch {
        return null;
    }
}

function ManageSubmissions() {
    const { challengeId } = useParams();
    const navigate = useNavigate();

    const [submissions, setSubmissions] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [updating, setUpdating] = useState(null);
    const [statusFilter, setStatusFilter] = useState("all");
    const [feedback, setFeedback] = useState(null);

    const fetchSubmissions = useCallback(async () => {
        setLoading(true);
        setError("");
        try {
            const response = await API.get(
                `/submissions/challenge/${challengeId}/all`
            );
            setSubmissions(Array.isArray(response.data) ? response.data : []);
        } catch (err) {
            setError(
                extractErrorMessage(err, "Failed to load submissions.")
            );
        } finally {
            setLoading(false);
        }
    }, [challengeId]);

    useEffect(() => {
        fetchSubmissions();
    }, [fetchSubmissions]);

    const handleStatusUpdate = async (submissionId, status) => {
        setUpdating(submissionId);
        setFeedback(null);
        try {
            const response = await API.put(
                `/submissions/${submissionId}/status`,
                { status }
            );

            setSubmissions((prev) =>
                prev.map((submission) =>
                    submission._id === submissionId
                        ? {
                              ...submission,
                              status: response.data.submission.status,
                              rewardsGranted: Boolean(
                                  response.data.submission.rewardsGranted
                              ),
                              reviewedAt: response.data.submission.reviewedAt,
                              canReview: false
                          }
                        : submission
                )
            );

            const certNote = response.data.certificateGenerated
                ? ` 🎓 Certificate ${response.data.certificate?.certificateCode} was automatically issued!`
                : "";

            setFeedback({
                type: "success",
                text: `${response.data.message || `Submission ${status}`}${certNote}`
            });
        } catch (err) {
            setFeedback({
                type: "error",
                text: extractErrorMessage(
                    err,
                    "Failed to update submission status."
                )
            });
        } finally {
            setUpdating(null);
        }
    };

    const counts = useMemo(() => {
        const pending = submissions.filter((s) => s.status === "submitted").length;
        const approved = submissions.filter((s) => s.status === "approved").length;
        const rejected = submissions.filter((s) => s.status === "rejected").length;
        return {
            all: submissions.length,
            submitted: pending,
            approved,
            rejected
        };
    }, [submissions]);

    const filteredSubmissions = useMemo(() => {
        if (statusFilter === "all") return submissions;
        return submissions.filter((s) => s.status === statusFilter);
    }, [submissions, statusFilter]);

    if (loading) {
        return (
            <div className="manage-submissions-page">
                <LoadingState message="Loading submissions..." />
            </div>
        );
    }

    if (error) {
        return (
            <div className="manage-submissions-page">
                <ErrorState
                    title="Unable to load submissions"
                    message={error}
                    onRetry={fetchSubmissions}
                    action={
                        <Link to={`/challenges/${challengeId}`} className="btn-secondary">
                            Back to Challenge
                        </Link>
                    }
                />
            </div>
        );
    }

    return (
        <div className="manage-submissions-page">
            <button
                type="button"
                className="btn-secondary"
                style={{ marginBottom: "18px" }}
                onClick={() => navigate(-1)}
            >
                ← Back
            </button>

            <div className="page-header">
                <div>
                    <h1>Manage Submissions</h1>
                    <p>
                        Only pending submissions from other participants can be reviewed. Each submission can only be rewarded once.
                    </p>
                </div>
            </div>

            {feedback && (
                <div
                    className={`form-message${feedback.type === "success" ? " success" : ""}`}
                    role="status"
                >
                    {feedback.text}
                </div>
            )}

            {/* Status filter tabs */}
            <div className="category-filters" role="group" aria-label="Filter submissions by status">
                {[
                    { key: "all", label: `All (${counts.all})` },
                    { key: "submitted", label: `Pending (${counts.submitted})` },
                    { key: "approved", label: `Approved (${counts.approved})` },
                    { key: "rejected", label: `Rejected (${counts.rejected})` }
                ].map((tab) => (
                    <button
                        type="button"
                        key={tab.key}
                        className={`filter-btn${statusFilter === tab.key ? " active" : ""}`}
                        onClick={() => setStatusFilter(tab.key)}
                    >
                        {tab.label}
                    </button>
                ))}
            </div>

            {filteredSubmissions.length === 0 ? (
                <EmptyState
                    title="No submissions found"
                    message={
                        statusFilter === "all"
                            ? "Participants haven't submitted any solutions yet."
                            : `No ${statusFilter === "submitted" ? "pending" : statusFilter} submissions right now.`
                    }
                />
            ) : (
                filteredSubmissions.map((submission) => {
                    const isPending = submission.status === "submitted";
                    const isOwn = Boolean(submission.isOwnSubmission);
                    const isLocked = !isPending || Boolean(submission.rewardsGranted);
                    const canReview = isPending && !isOwn && !submission.rewardsGranted;
                    const safeHref = getSafeHref(submission.solutionUrl);

                    return (
                        <article className="submission-card" key={submission._id}>
                            <div
                                style={{
                                    display: "flex",
                                    justifyContent: "space-between",
                                    alignItems: "flex-start",
                                    flexWrap: "wrap",
                                    gap: "10px",
                                    marginBottom: "10px"
                                }}
                            >
                                <h3>
                                    {submission.user?.username || "Unknown User"}
                                    {isOwn && <span className="you-tag">You</span>}
                                </h3>

                                <span className="submission-status">
                                    {submission.status === "approved"
                                        ? "Approved"
                                        : submission.status === "rejected"
                                        ? "Rejected"
                                        : "Pending Review"}
                                </span>
                            </div>

                            {submission.user?.email && (
                                <p style={{ fontSize: "13.5px" }}>{submission.user.email}</p>
                            )}

                            <p>
                                <strong>Task:</strong>{" "}
                                {submission.task?.title || "Task"} (Day{" "}
                                {submission.task?.day ?? "-"}) ·{" "}
                                {submission.task?.points ?? 0} pts
                            </p>

                            <p>
                                <strong>Solution:</strong>{" "}
                                {safeHref ? (
                                    <a
                                        href={safeHref}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                    >
                                        Open Repository Link ↗
                                    </a>
                                ) : (
                                    <span>Invalid solution URL</span>
                                )}
                            </p>

                            {submission.rewardsGranted && (
                                <p style={{ color: "#059669", fontWeight: 600, fontSize: "13px" }}>
                                    Reward granted (+{submission.pointsAwarded || submission.task?.points || 0} pts · +{submission.xpAwarded || submission.task?.points || 0} XP) — duplicate rewards locked.
                                </p>
                            )}

                            {isOwn && (
                                <div
                                    className="form-message"
                                    style={{ marginTop: "12px", marginBottom: 0 }}
                                >
                                    You cannot approve or reject your own submission.
                                </div>
                            )}

                            {!isOwn && isLocked && (
                                <p
                                    style={{
                                        fontSize: "13px",
                                        color: "#64748b",
                                        marginTop: "12px",
                                        fontWeight: 600
                                    }}
                                >
                                    Review locked — only pending submissions can be reviewed.
                                </p>
                            )}

                            <div className="submission-actions">
                                <button
                                    type="button"
                                    className="approve-btn"
                                    onClick={() =>
                                        handleStatusUpdate(
                                            submission._id,
                                            "approved"
                                        )
                                    }
                                    disabled={
                                        !canReview || updating === submission._id
                                    }
                                >
                                    {updating === submission._id
                                        ? "Updating..."
                                        : submission.status === "approved"
                                        ? "Approved"
                                        : "Approve"}
                                </button>

                                <button
                                    type="button"
                                    className="reject-btn"
                                    onClick={() =>
                                        handleStatusUpdate(
                                            submission._id,
                                            "rejected"
                                        )
                                    }
                                    disabled={
                                        !canReview || updating === submission._id
                                    }
                                >
                                    {updating === submission._id
                                        ? "Updating..."
                                        : submission.status === "rejected"
                                        ? "Rejected"
                                        : "Reject"}
                                </button>
                            </div>
                        </article>
                    );
                })
            )}
        </div>
    );
}

export default ManageSubmissions;
