
import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import API from "../services/api";
import { EmptyState } from "../components/UIStates";
import { LockIcon } from "../components/Icons";

function CreateTask() {
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    const token = localStorage.getItem("token");

    const challengeIdFromURL = searchParams.get("challengeId");

    const [formData, setFormData] = useState({
        challengeId: challengeIdFromURL || "",
        title: "",
        description: "",
        day: "",
        points: ""
    });

    const [message, setMessage] = useState("");
    const [loading, setLoading] = useState(false);
    const [messageType, setMessageType] = useState("");

    const handleChange = (e) => {
        setFormData({
            ...formData,
            [e.target.name]: e.target.value
        });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        try {
            setLoading(true);
            setMessage("");
            setMessageType("");

            const token = localStorage.getItem("token");

            if (!token) {
                setMessage("Please login first.");
                setMessageType("error");
                return;
            }

            const response = await API.post(
                "/tasks",
                {
                    challengeId: formData.challengeId,
                    title: formData.title,
                    description: formData.description,
                    day: Number(formData.day),
                    points: Number(formData.points)
                },
                {
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                }
            );

            setMessage(
                response.data.message || "Task created successfully!"
            );
            setMessageType("success");

            setFormData({
                challengeId: challengeIdFromURL || "",
                title: "",
                description: "",
                day: "",
                points: ""
            });

            setTimeout(() => {
                navigate(`/challenges/${challengeIdFromURL || formData.challengeId}`);
            }, 1000);

        } catch (error) {
            console.error("Create Task Error:", error);

            setMessage(
                error.response?.data?.message ||
                "Failed to create task. Please try again."
            );
            setMessageType("error");

        } finally {
            setLoading(false);
        }
    };

    if (!token) {
        return (
            <div className="create-task-page">
                <EmptyState
                    icon={<LockIcon size={30} />}
                    title="Sign in to create a task"
                    message="You need to be signed in as the challenge creator to add tasks."
                    action={
                        <Link to="/login" className="btn-primary">
                            Sign in
                        </Link>
                    }
                />
            </div>
        );
    }

    return (
        <div className="create-task-page">
            <div className="create-task-container">

                <button
                    type="button"
                    className="create-task-back"
                    onClick={() => navigate(-1)}
                >
                    ← Back
                </button>

                <div className="create-task-header">
                    <div className="create-task-icon">✦</div>
                    <h1>Create a New Task</h1>
                    <p>
                        Add a task to your challenge and help participants
                        track their progress.
                    </p>
                </div>

                <div className="create-task-card">

                    <div className="create-task-card-heading">
                        <div>
                            <h2>Task Details</h2>
                            <p>Fill in the information below.</p>
                        </div>
                        <span className="create-task-badge">
                            🚀 New Task
                        </span>
                    </div>

                    {message && (
                        <div
                            className={`form-message ${messageType}`}
                            role="status"
                        >
                            {message}
                        </div>
                    )}

                    <form
                        className="create-task-form"
                        onSubmit={handleSubmit}
                    >
                        <div className="form-group">
                            <label htmlFor="challengeId">
                                Challenge ID
                            </label>
                            <input
                                id="challengeId"
                                type="text"
                                name="challengeId"
                                placeholder="Enter challenge ID"
                                value={formData.challengeId}
                                onChange={handleChange}
                                required
                                readOnly={!!challengeIdFromURL}
                            />
                            <small>
                                The challenge this task belongs to.
                            </small>
                        </div>

                        <div className="form-group">
                            <label htmlFor="title">
                                Task Title
                            </label>
                            <input
                                id="title"
                                type="text"
                                name="title"
                                placeholder="e.g. Print Hello World"
                                value={formData.title}
                                onChange={handleChange}
                                maxLength={120}
                                required
                            />
                        </div>

                        <div className="form-group">
                            <label htmlFor="description">
                                Task Description
                            </label>
                            <textarea
                                id="description"
                                name="description"
                                placeholder="Explain what participants need to do..."
                                value={formData.description}
                                onChange={handleChange}
                                rows={5}
                                required
                            />
                        </div>

                        <div className="create-task-row">
                            <div className="form-group">
                                <label htmlFor="day">
                                    📅 Challenge Day
                                </label>
                                <input
                                    id="day"
                                    type="number"
                                    name="day"
                                    placeholder="e.g. 1"
                                    value={formData.day}
                                    onChange={handleChange}
                                    min="1"
                                    step="1"
                                    required
                                />
                            </div>

                            <div className="form-group">
                                <label htmlFor="points">
                                    ⭐ Reward Points
                                </label>
                                <input
                                    id="points"
                                    type="number"
                                    name="points"
                                    placeholder="e.g. 10"
                                    value={formData.points}
                                    onChange={handleChange}
                                    min="1"
                                    step="1"
                                    required
                                />
                            </div>
                        </div>

                        <div className="create-task-tip">
                            <span>💡</span>
                            <p>
                                <strong>Tip:</strong> Write a clear task
                                description so participants understand
                                exactly what they need to complete.
                            </p>
                        </div>

                        <button
                            type="submit"
                            className="create-task-submit"
                            disabled={loading}
                        >
                            {loading
                                ? "Creating Task..."
                                : "Create Task 🚀"}
                        </button>

                        <button
                            type="button"
                            className="create-task-cancel"
                            onClick={() => navigate(-1)}
                            disabled={loading}
                        >
                            Cancel
                        </button>
                    </form>
                </div>

                <p className="create-task-footer">
                    ChallengeTube · Learn, practice, and grow together.
                </p>
            </div>
        </div>
    );
}

export default CreateTask;
