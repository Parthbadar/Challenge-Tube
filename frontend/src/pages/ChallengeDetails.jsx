
import { useEffect, useState, useCallback } from "react";
import { useParams, Link } from "react-router-dom";
import API from "../services/api";
import Discussion from "../components/Discussion";
import { CertificateModal } from "../components/CertificatePreview";
import { downloadCertificatePdf } from "../utils/certificatePdf";
import { LoadingState, ErrorState } from "../components/UIStates";

function ChallengeDetails() {
    const { id } = useParams();

    const [challenge, setChallenge] = useState(null);
    const [tasks, setTasks] = useState([]);
    const [loading, setLoading] = useState(true);
    const [message, setMessage] = useState("");

    const [joined, setJoined] = useState(false);
    const [joining, setJoining] = useState(false);

    const [selectedTask, setSelectedTask] = useState(null);
    const [solutionUrl, setSolutionUrl] = useState("");
    const [submitting, setSubmitting] = useState(false);
    const [submissions, setSubmissions] = useState([]);

    const [currentUser, setCurrentUser] = useState(null);

    const [progress, setProgress] = useState(null);
    const [progressLoading, setProgressLoading] = useState(false);

    const [certificate, setCertificate] = useState(null);
    const [showCertModal, setShowCertModal] = useState(false);

    const [editingTask, setEditingTask] = useState(null);
    const [editForm, setEditForm] = useState({
        title: "",
        description: "",
        day: "",
        points: ""
    });

    const getAuthConfig = () => {
        const token = localStorage.getItem("token");

        return token
            ? { headers: { Authorization: `Bearer ${token}` } }
            : null;
    };

    const fetchProgress = useCallback(async () => {
        const config = getAuthConfig();

        if (!config) return;

        setProgressLoading(true);

        try {
            const response = await API.get(
                `/challenges/${id}/progress`,
                config
            );

            setProgress(response.data);
        } catch (error) {
            console.error("Failed to load challenge progress:", error);
            setProgress(null);
        } finally {
            setProgressLoading(false);
        }
    }, [id]);

    useEffect(() => {
        let cancelled = false;

        const fetchChallengeData = async () => {
            setLoading(true);
            setMessage("");

            try {
                const challengeResponse = await API.get(
                    `/challenges/${id}`
                );

                const tasksResponse = await API.get(
                    `/tasks/challenge/${id}`
                );

                if (cancelled) return;

                setChallenge(challengeResponse.data);
                setTasks(tasksResponse.data);

                const config = getAuthConfig();

                if (!config) {
                    setCurrentUser(null);
                    setJoined(false);
                    setSubmissions([]);
                    setProgress(null);
                    return;
                }

                try {
                    const profileResponse = await API.get(
                        "/users/profile",
                        config
                    );

                    if (cancelled) return;

                    const user = profileResponse.data;
                    setCurrentUser(user);

                    const userId = user._id?.toString();

                    const hasJoined =
                        challengeResponse.data.participants?.some(
                            (participant) => {
                                const participantId =
                                    participant?._id || participant;

                                return (
                                    participantId?.toString() === userId
                                );
                            }
                        ) || false;

                    setJoined(hasJoined);

                    if (hasJoined) {
                        try {
                            const progressResponse = await API.get(
                                `/challenges/${id}/progress`,
                                config
                            );

                            if (!cancelled) {
                                setProgress(progressResponse.data);
                            }
                        } catch (error) {
                            console.error(
                                "Failed to load progress:",
                                error
                            );
                        }

                        try {
                            const submissionsResponse = await API.get(
                                `/submissions/challenge/${id}`,
                                config
                            );

                            if (!cancelled) {
                                setSubmissions(submissionsResponse.data);
                            }
                        } catch (error) {
                            console.error(
                                "Failed to load submissions:",
                                error
                            );
                        }

                        try {
                            const certResponse = await API.get(
                                `/certificates/challenge/${id}`,
                                config
                            );

                            if (!cancelled && certResponse.data?.eligible && certResponse.data?.certificate) {
                                setCertificate(certResponse.data.certificate);
                            } else if (!cancelled) {
                                setCertificate(null);
                            }
                        } catch {
                            // Certificate endpoint unavailable or not eligible yet
                        }
                    } else {
                        setProgress(null);
                        setSubmissions([]);
                        setCertificate(null);
                    }
                } catch (error) {
                    if (error.response?.status === 401) {
                        setCurrentUser(null);
                        setJoined(false);
                        setProgress(null);
                        setSubmissions([]);
                    } else {
                        throw error;
                    }
                }
            } catch (error) {
                if (!cancelled) {
                    console.error(error);
                    setMessage(
                        error.response?.data?.message ||
                        "Failed to load challenge"
                    );
                }
            } finally {
                if (!cancelled) {
                    setLoading(false);
                }
            }
        };

        fetchChallengeData();

        return () => {
            cancelled = true;
        };
    }, [id]);

    const handleJoin = async () => {
        const config = getAuthConfig();

        if (!config) {
            alert("Please login first!");
            return;
        }

        if (joined || joining) return;

        try {
            setJoining(true);

            const response = await API.post(
                `/challenges/${id}/join`,
                {},
                config
            );

            setJoined(true);

            // Update participants without adding duplicates.
            setChallenge((prev) => {
                if (!prev) return prev;

                const participants = prev.participants || [];
                const alreadyPresent = participants.some(
                    (participant) => {
                        const participantId =
                            participant?._id || participant;

                        return (
                            participantId?.toString() ===
                            currentUser?._id?.toString()
                        );
                    }
                );

                return {
                    ...prev,
                    participants: alreadyPresent
                        ? participants
                        : [...participants, currentUser?._id].filter(Boolean)
                };
            });

            await fetchProgress();

            alert(response.data.message || "Joined challenge successfully!");
        } catch (error) {
            alert(
                error.response?.data?.message ||
                "Failed to join challenge"
            );
        } finally {
            setJoining(false);
        }
    };

    const handleSubmitSolution = async (taskId) => {
        const config = getAuthConfig();

        if (!config) {
            alert("Please login first!");
            return;
        }

        if (!solutionUrl.trim()) {
            alert("Please enter your solution URL");
            return;
        }

        try {
            setSubmitting(true);

            const response = await API.post(
                `/tasks/${taskId}/submit`,
                { solutionUrl: solutionUrl.trim() },
                config
            );

            alert(response.data.message || "Solution submitted!");

            // Refresh submissions from the backend.
            const submissionsResponse = await API.get(
                `/submissions/challenge/${id}`,
                config
            );

            setSubmissions(submissionsResponse.data);

            setSolutionUrl("");
            setSelectedTask(null);

            // Refresh in case the backend updates progress on submission.
            await fetchProgress();
        } catch (error) {
            alert(
                error.response?.data?.message ||
                "Failed to submit solution"
            );
        } finally {
            setSubmitting(false);
        }
    };

    const handleEditClick = (task) => {
        setEditingTask(task._id);

        setEditForm({
            title: task.title || "",
            description: task.description || "",
            day: task.day ?? "",
            points: task.points ?? ""
        });
    };

    const handleDeleteTask = async (taskId) => {
        if (!window.confirm("Are you sure you want to delete this task?")) {
            return;
        }

        const config = getAuthConfig();

        if (!config) {
            alert("Please login first!");
            return;
        }

        try {
            const response = await API.delete(
                `/tasks/${taskId}`,
                config
            );

            alert(response.data.message || "Task deleted");

            setTasks((prev) =>
                prev.filter((task) => task._id !== taskId)
            );

            setSubmissions((prev) =>
                prev.filter((submission) => {
                    const submissionTaskId =
                        submission.task?._id || submission.task;

                    return submissionTaskId?.toString() !== taskId.toString();
                })
            );

            if (selectedTask === taskId) {
                setSelectedTask(null);
                setSolutionUrl("");
            }

            if (editingTask === taskId) {
                setEditingTask(null);
            }

            await fetchProgress();
        } catch (error) {
            alert(
                error.response?.data?.message ||
                "Failed to delete task"
            );
        }
    };

    const handleUpdateTask = async (taskId) => {
        const config = getAuthConfig();

        if (!config) {
            alert("Please login first!");
            return;
        }

        if (
            !editForm.title.trim() ||
            !editForm.description.trim() ||
            Number(editForm.day) < 1 ||
            Number(editForm.points) < 0
        ) {
            alert("Please enter valid task details");
            return;
        }

        try {
            const response = await API.put(
                `/tasks/${taskId}`,
                {
                    title: editForm.title.trim(),
                    description: editForm.description.trim(),
                    day: Number(editForm.day),
                    points: Number(editForm.points)
                },
                config
            );

            alert(response.data.message || "Task updated");

            setTasks((prev) =>
                prev.map((task) =>
                    task._id === taskId
                        ? response.data.task
                        : task
                )
            );

            setEditingTask(null);
            await fetchProgress();
        } catch (error) {
            alert(
                error.response?.data?.message ||
                "Failed to update task"
            );
        }
    };

    const getSubmissionForTask = (taskId) => {
        return submissions.find((submission) => {
            const submissionTaskId =
                submission.task?._id || submission.task;

            return (
                submissionTaskId?.toString() === taskId?.toString()
            );
        });
    };

    const isCreator = Boolean(
        challenge &&
        currentUser &&
        (
            challenge.creator?._id || challenge.creator
        )?.toString() === currentUser._id?.toString()
    );

    if (loading) {
        return (
            <div className="challenge-details-page">
                <LoadingState message="Loading challenge details..." />
            </div>
        );
    }

    if (message) {
        return (
            <div className="challenge-details-page">
                <ErrorState
                    title="Could not load challenge"
                    message={message}
                    action={
                        <Link to="/challenges" className="btn-primary">
                            Back to Challenges
                        </Link>
                    }
                />
            </div>
        );
    }

    if (!challenge) {
        return (
            <div className="challenge-details-page">
                <ErrorState
                    title="Challenge not found"
                    message="This challenge may have been removed."
                    action={
                        <Link to="/challenges" className="btn-primary">
                            Explore Challenges
                        </Link>
                    }
                />
            </div>
        );
    }

    const progressPercentage = Math.max(
        0,
        Math.min(100, Number(progress?.progressPercentage) || 0)
    );

    return (
        <div className="challenge-details-page">
            {/* Challenge Header */}
            <div className="challenge-header">
                <span className="category">{challenge.category}</span>

                <h1>{challenge.title}</h1>

                <p>{challenge.description}</p>

                <div className="challenge-stats">
                    <span>{challenge.duration} Days</span>
                    <span>{challenge.points} Points</span>
                    <span>{challenge.participants?.length || 0} Participants</span>
                </div>

                <div className="challenge-header-actions">
                    <button
                        className="btn-accent"
                        onClick={handleJoin}
                        disabled={joined || joining}
                    >
                        {joining
                            ? "Joining..."
                            : joined
                            ? "Enrolled"
                            : "Join Challenge"}
                    </button>

                    {isCreator && (
                        <>
                            <Link
                                to={`/create-task?challengeId=${id}`}
                                className="btn-outline-light"
                            >
                                Add Task
                            </Link>

                            <Link
                                to={`/manage-submissions/${id}`}
                                className="btn-outline-light"
                            >
                                Manage Submissions
                            </Link>
                        </>
                    )}

                    <Link
                        to={`/challenges/${id}/leaderboard`}
                        className="btn-outline-light"
                    >
                        View Leaderboard
                    </Link>
                </div>
            </div>

            {/* Automatic Completion Certificate Banner */}
            {joined && certificate && (
                <div className="certificate-banner">
                    <div className="certificate-banner-info">
                        <div>
                            <h3>Completion Certificate Ready</h3>
                            <p>
                                Certificate ID: <strong>{certificate.certificateCode}</strong> · Completed on{" "}
                                {new Date(certificate.completedAt).toLocaleDateString("en-US", {
                                    year: "numeric",
                                    month: "long",
                                    day: "numeric"
                                })}
                            </p>
                        </div>
                    </div>
                    <div className="certificate-banner-actions">
                        <button
                            type="button"
                            className="btn-secondary"
                            onClick={() => setShowCertModal(true)}
                        >
                            Preview
                        </button>
                        <button
                            type="button"
                            className="btn-primary"
                            onClick={() => downloadCertificatePdf(certificate)}
                        >
                            Download PDF
                        </button>
                    </div>
                </div>
            )}

            {/* Challenge Progress */}
            {joined && (
                <div className="challenge-progress-card">
                    <h2>Challenge Progress</h2>

                    {progressLoading ? (
                        <p>Loading progress...</p>
                    ) : progress ? (
                        <>
                            <div className="progress-info">
                                <span>Tasks Completed</span>
                                <strong>
                                    {progress.completedTasks ?? 0} /{" "}
                                    {progress.totalTasks ?? tasks.length}
                                </strong>
                            </div>

                            <div
                                className="progress-bar"
                                role="progressbar"
                                aria-valuenow={progressPercentage}
                                aria-valuemin="0"
                                aria-valuemax="100"
                                aria-label="Challenge progress"
                            >
                                <div
                                    className="progress-fill"
                                    style={{
                                        width: `${progressPercentage}%`
                                    }}
                                />
                            </div>

                            <h3>{progressPercentage}% Complete</h3>
                            <p>Completed: {progress.completedTasks ?? 0}</p>
                            <p>Remaining: {progress.remainingTasks ?? 0}</p>
                        </>
                    ) : (
                        <p>
                            Progress is currently unavailable. Refresh the
                            page or try again later.
                        </p>
                    )}
                </div>
            )}

            {/* Challenge Tasks */}
            <div className="tasks-section">
                <h2>Challenge Tasks</h2>

                {tasks.length === 0 ? (
                    <p>No tasks available yet.</p>
                ) : (
                    tasks.map((task) => {
                        const submission = getSubmissionForTask(task._id);

                        return (
                            <div className="task-card" key={task._id}>
                                <div>
                                    <span className="day">
                                        Day {task.day}
                                    </span>

                                    <h3>{task.title}</h3>
                                    <p>{task.description}</p>
                                </div>

                                <div className="task-right">
                                    <div className="task-points">
                                        {task.points} pts
                                    </div>

                                    {/* Creator Controls */}
                                    {isCreator && (
                                        <div className="creator-task-controls">
                                            <button
                                                className="edit-btn"
                                                onClick={() =>
                                                    handleEditClick(task)
                                                }
                                            >
                                                Edit
                                            </button>

                                            <button
                                                className="delete-btn"
                                                onClick={() =>
                                                    handleDeleteTask(task._id)
                                                }
                                            >
                                                Delete
                                            </button>
                                        </div>
                                    )}

                                    {/* Submission Status */}
                                    {submission ? (
                                        <div className="submission-status">
                                            {submission.status === "approved"
                                                ? "Approved"
                                                : submission.status === "rejected"
                                                ? "Rejected"
                                                : "Pending Review"}
                                        </div>
                                    ) : (
                                        joined && (
                                            <button
                                                className="submit-btn"
                                                onClick={() => {
                                                    setSelectedTask(task._id);
                                                    setSolutionUrl("");
                                                }}
                                            >
                                                Submit Solution
                                            </button>
                                        )
                                    )}
                                </div>

                                {/* Edit Task Form */}
                                {editingTask === task._id && (
                                    <div className="edit-task-form">
                                        <h3>✏️ Edit Task</h3>

                                        <input
                                            type="text"
                                            placeholder="Task Title"
                                            value={editForm.title}
                                            onChange={(e) =>
                                                setEditForm({
                                                    ...editForm,
                                                    title: e.target.value
                                                })
                                            }
                                        />

                                        <textarea
                                            placeholder="Task Description"
                                            value={editForm.description}
                                            onChange={(e) =>
                                                setEditForm({
                                                    ...editForm,
                                                    description: e.target.value
                                                })
                                            }
                                        />

                                        <input
                                            type="number"
                                            min="1"
                                            placeholder="Day"
                                            value={editForm.day}
                                            onChange={(e) =>
                                                setEditForm({
                                                    ...editForm,
                                                    day: e.target.value
                                                })
                                            }
                                        />

                                        <input
                                            type="number"
                                            min="0"
                                            placeholder="Points"
                                            value={editForm.points}
                                            onChange={(e) =>
                                                setEditForm({
                                                    ...editForm,
                                                    points: e.target.value
                                                })
                                            }
                                        />

                                        <button
                                            className="primary-btn"
                                            onClick={() =>
                                                handleUpdateTask(task._id)
                                            }
                                        >
                                            💾 Save Changes
                                        </button>

                                        <button
                                            className="cancel-btn"
                                            onClick={() =>
                                                setEditingTask(null)
                                            }
                                        >
                                            Cancel
                                        </button>
                                    </div>
                                )}

                                {/* Solution Submission Form */}
                                {selectedTask === task._id && (
                                    <div className="solution-form">
                                        <input
                                            type="url"
                                            placeholder="Paste your GitHub solution URL"
                                            value={solutionUrl}
                                            onChange={(e) =>
                                                setSolutionUrl(e.target.value)
                                            }
                                        />

                                        <button
                                            className="primary-btn"
                                            onClick={() =>
                                                handleSubmitSolution(task._id)
                                            }
                                            disabled={submitting}
                                        >
                                            {submitting
                                                ? "Submitting..."
                                                : "Submit Solution"}
                                        </button>

                                        <button
                                            className="cancel-btn"
                                            onClick={() => {
                                                setSelectedTask(null);
                                                setSolutionUrl("");
                                            }}
                                        >
                                            Cancel
                                        </button>
                                    </div>
                                )}
                            </div>
                        );
                    })
                )}
            </div>

            {/* Discussion Section */}
            <Discussion challengeId={id} />

            <CertificateModal
                certificate={showCertModal ? certificate : null}
                onClose={() => setShowCertModal(false)}
            />
        </div>
    );
}

export default ChallengeDetails;
