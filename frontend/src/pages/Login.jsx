import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import API, { extractErrorMessage } from "../services/api";

function Login() {
    const navigate = useNavigate();

    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [message, setMessage] = useState("");
    const [isError, setIsError] = useState(false);
    const [loading, setLoading] = useState(false);

    const handleLogin = async (e) => {
        e.preventDefault();
        setLoading(true);
        setMessage("");
        setIsError(false);

        try {
            const response = await API.post("/auth/login", {
                email: email.trim(),
                password
            });

            localStorage.setItem("token", response.data.token);
            window.dispatchEvent(new Event("ct-auth-change"));

            setMessage("Signed in. Redirecting to dashboard...");
            setIsError(false);

            setTimeout(() => {
                navigate("/dashboard");
            }, 500);
        } catch (error) {
            setIsError(true);
            setMessage(extractErrorMessage(error, "Sign in failed."));
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="auth-container">
            <div className="auth-card">
                <h2>Sign in to ChallengeTube</h2>
                <p className="auth-subtitle">
                    Access your challenges, analytics, and certificates.
                </p>

                <form onSubmit={handleLogin}>
                    <input
                        type="email"
                        placeholder="Email address"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        autoComplete="email"
                        required
                    />

                    <input
                        type="password"
                        placeholder="Password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        autoComplete="current-password"
                        required
                    />

                    <button type="submit" disabled={loading}>
                        {loading ? "Signing in..." : "Sign in"}
                    </button>
                </form>

                {message && (
                    <p
                        className={`message ${isError ? "error" : "success"}`}
                        role="status"
                    >
                        {message}
                    </p>
                )}

                <p className="auth-footer">
                    Don&apos;t have an account? <Link to="/register">Create one</Link>
                </p>
            </div>
        </div>
    );
}

export default Login;
