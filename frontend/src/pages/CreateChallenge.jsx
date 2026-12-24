import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import API, { extractErrorMessage } from "../services/api";
import { EmptyState } from "../components/UIStates";
import { LockIcon } from "../components/Icons";

function CreateChallenge() {
    const navigate = useNavigate();
    const token = localStorage.getItem("token");

    const [formData, setFormData] = useState({
        title: "",
        description: "",
        category: "",
        difficulty: "Beginner",
        duration: "",
        points: ""
    });

    const [message, setMessage] = useState("");
    const [isSuccess, setIsSuccess] = useState(false);
    const [loading, setLoading] = useState(false);

    const handleChange = (e) => {
        setFormData((prev) => ({
            ...prev,
            [e.target.name]: e.target.value
        }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        const token = localStorage.getItem("token");
        if (!token) {
            setMessage("Please login first to create a challenge.");
            setIsSuccess(false);
            return;
        }

        try {
            setLoading(true);
            setMessage("");

            const response = await API.post("/challenges", {
                ...formData,
                duration: Number(formData.duration),
                points: Number(formData.points)
            });

            setIsSuccess(true);
            setMessage(
                response.data.message || "Challenge created successfully!"
            );

            setTimeout(() => {
                navigate(
                    response.data?.challenge?._id
                        ? `/challenges/${response.data.challenge._id}`
                        : "/challenges"
                );
            }, 900);
        } catch (error) {
            setIsSuccess(false);
            setMessage(
                extractErrorMessage(error, "Failed to create challenge.")
            );
        } finally {
            setLoading(false);
        }
    };

    if (!token) {
        return (
            <div className="create-challenge-page">
                <EmptyState
                    icon={<LockIcon size={30} />}
                    title="Sign in to create a challenge"
                    message="You need an account to create challenges and manage tasks."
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
        <div className="create-challenge-page">
            <h1>Create Challenge</h1>
            <p className="dashboard-subtitle">
                Configure a structured challenge track and define its points and difficulty.
            </p>

            <div className="create-challenge-card">
                {message && (
                    <div
                        className={`form-message${isSuccess ? " success" : ""}`}
                        role="status"
                    >
                        {message}
                    </div>
                )}

                <form className="challenge-form" onSubmit={handleSubmit}>
                    <label>
                        Challenge Title
                        <input
                            type="text"
                            name="title"
                            placeholder="e.g. 30 Days of JavaScript"
                            value={formData.title}
                            onChange={handleChange}
                            required
                        />
                    </label>

                    <label>
                        Description
                        <textarea
                            name="description"
                            placeholder="Describe what participants will learn and build..."
                            value={formData.description}
                            onChange={handleChange}
                            required
                        />
                    </label>

                    <div className="form-row-2">
                        <label>
                            Category
                            <input
                                type="text"
                                name="category"
                                placeholder="DSA, Web Dev, Python..."
                                value={formData.category}
                                onChange={handleChange}
                                required
                            />
                        </label>

                        <label>
                            Difficulty
                            <select
                                name="difficulty"
                                value={formData.difficulty}
                                onChange={handleChange}
                            >
                                <option value="Beginner">Beginner</option>
                                <option value="Intermediate">Intermediate</option>
                                <option value="Advanced">Advanced</option>
                            </select>
                        </label>
                    </div>

                    <div className="form-row-2">
                        <label>
                            Duration (Days)
                            <input
                                type="number"
                                name="duration"
                                min="1"
                                placeholder="e.g. 30"
                                value={formData.duration}
                                onChange={handleChange}
                                required
                            />
                        </label>

                        <label>
                            Total Points
                            <input
                                type="number"
                                name="points"
                                min="1"
                                placeholder="e.g. 300"
                                value={formData.points}
                                onChange={handleChange}
                                required
                            />
                        </label>
                    </div>

                    <button
                        type="submit"
                        className="primary-btn"
                        disabled={loading}
                    >
                        {loading ? "Creating..." : "Create Challenge"}
                    </button>
                </form>
            </div>
        </div>
    );
}

export default CreateChallenge;
