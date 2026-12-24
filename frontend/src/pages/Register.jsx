import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import API, { extractErrorMessage } from "../services/api";

function Register() {
    const navigate = useNavigate();

    const [username, setUsername] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [message, setMessage] = useState("");
    const [isError, setIsError] = useState(false);
    const [loading, setLoading] = useState(false);

    const handleRegister = async (e) => {
        e.preventDefault();

        if (password.length < 6) {
            setIsError(true);
            setMessage("Password must be at least 6 characters long.");
            return;
        }

        setLoading(true);
        setMessage("");
        setIsError(false);

        try {
            const response = await API.post("/auth/register", {
                username: username.trim(),
                email: email.trim(),
                password
            });

            setIsError(false);
            setMessage(
                response.data.message || "Account created. Redirecting to sign in..."
            );

            setTimeout(() => {
                navigate("/login");
            }, 900);
        } catch (error) {
            setIsError(true);
            setMessage(extractErrorMessage(error, "Registration failed."));
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="auth-container">
            <div className="auth-card">
                <h2>Create your account</h2>
                <p className="auth-subtitle">
                    Start completing challenges and earning verified certificates.
                </p>

                <form onSubmit={handleRegister}>
                    <input
                        type="text"
                        placeholder="Username"
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                        minLength={2}
                        maxLength={40}
                        autoComplete="username"
                        required
                    />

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
                        placeholder="Password (min. 6 characters)"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        minLength={6}
                        autoComplete="new-password"
                        required
                    />

                    <button type="submit" disabled={loading}>
                        {loading ? "Creating account..." : "Create account"}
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
                    Already have an account? <Link to="/login">Sign in</Link>
                </p>
            </div>
        </div>
    );
}

export default Register;
