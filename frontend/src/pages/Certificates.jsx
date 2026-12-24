import { useEffect, useState, useCallback } from "react";
import { Link } from "react-router-dom";
import API, { extractErrorMessage } from "../services/api";
import { LoadingState, ErrorState, EmptyState } from "../components/UIStates";
import {
    CertificateSheet,
    CertificateModal
} from "../components/CertificatePreview";
import { downloadCertificatePdf } from "../utils/certificatePdf";
import {
    AwardIcon,
    DownloadIcon,
    EyeIcon,
    LockIcon,
    ArrowRightIcon,
    CheckCircleIcon,
    XCircleIcon
} from "../components/Icons";

function Certificates() {
    const [certificates, setCertificates] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [selectedCert, setSelectedCert] = useState(null);

    const [verifyCode, setVerifyCode] = useState("");
    const [verifyResult, setVerifyResult] = useState(null);
    const [verifying, setVerifying] = useState(false);

    const token = localStorage.getItem("token");

    const fetchCertificates = useCallback(async () => {
        if (!token) {
            setLoading(false);
            return;
        }
        setLoading(true);
        setError("");
        try {
            const response = await API.get("/certificates/my");
            setCertificates(Array.isArray(response.data) ? response.data : []);
        } catch (err) {
            setError(
                extractErrorMessage(err, "Failed to load certificates.")
            );
        } finally {
            setLoading(false);
        }
    }, [token]);

    useEffect(() => {
        fetchCertificates();
    }, [fetchCertificates]);

    const handleVerify = async (e) => {
        e.preventDefault();
        const trimmed = verifyCode.trim().toUpperCase();
        if (!trimmed) return;
        setVerifying(true);
        setVerifyResult(null);
        try {
            const response = await API.get(
                `/certificates/verify/${encodeURIComponent(trimmed)}`
            );
            setVerifyResult({
                valid: true,
                certificate: response.data.certificate
            });
        } catch (err) {
            setVerifyResult({
                valid: false,
                message: extractErrorMessage(
                    err,
                    "Certificate not found or invalid ID."
                )
            });
        } finally {
            setVerifying(false);
        }
    };

    return (
        <div className="page-shell">
            <div className="page-header">
                <div>
                    <h1>Certificates</h1>
                    <p>
                        Automatically issued upon completing all required tasks in a challenge. Export as print-ready A4 PDF.
                    </p>
                </div>
                <Link to="/challenges" className="btn-secondary">
                    Browse Challenges
                    <ArrowRightIcon size={15} />
                </Link>
            </div>

            {!token ? (
                <EmptyState
                    icon={<LockIcon size={30} />}
                    title="Sign in to view certificates"
                    message="Sign in to access and download completion certificates earned from your challenges."
                    action={
                        <Link to="/login" className="btn-primary">
                            Sign in
                        </Link>
                    }
                />
            ) : loading ? (
                <LoadingState message="Loading certificates..." />
            ) : error ? (
                <ErrorState
                    title="Could not load certificates"
                    message={error}
                    onRetry={fetchCertificates}
                />
            ) : certificates.length === 0 ? (
                <EmptyState
                    icon={<AwardIcon size={32} />}
                    title="No certificates issued yet"
                    message="Complete all tasks in a challenge and have them approved to automatically generate your certificate."
                    action={
                        <Link to="/challenges" className="btn-primary">
                            Browse Challenges
                        </Link>
                    }
                />
            ) : (
                <div className="certificates-grid">
                    {certificates.map((cert) => (
                        <article className="certificate-card" key={cert._id}>
                            <CertificateSheet certificate={cert} />

                            <div className="certificate-card-footer">
                                <div className="certificate-card-actions">
                                    <button
                                        type="button"
                                        className="btn-primary"
                                        onClick={() => downloadCertificatePdf(cert)}
                                    >
                                        <DownloadIcon size={15} />
                                        Download PDF
                                    </button>
                                    <button
                                        type="button"
                                        className="btn-secondary"
                                        onClick={() => setSelectedCert(cert)}
                                    >
                                        <EyeIcon size={15} />
                                        Preview
                                    </button>
                                </div>
                            </div>
                        </article>
                    ))}
                </div>
            )}

            <section className="dash-panel" style={{ marginTop: "36px" }}>
                <div className="dash-panel-header">
                    <div>
                        <h2>Verify a Certificate</h2>
                        <p>
                            Enter a certificate ID (e.g. CT-2026-A1B2C3D4) to confirm authenticity.
                        </p>
                    </div>
                </div>

                <form
                    onSubmit={handleVerify}
                    style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}
                >
                    <input
                        type="text"
                        value={verifyCode}
                        onChange={(e) => setVerifyCode(e.target.value)}
                        placeholder="CT-2026-XXXXXXXX"
                        aria-label="Certificate ID"
                        style={{
                            flex: 1,
                            minWidth: "220px",
                            maxWidth: "360px",
                            padding: "11px 14px",
                            border: "1px solid #cbd5e1",
                            borderRadius: "8px",
                            fontFamily: "ui-monospace, Consolas, monospace"
                        }}
                    />
                    <button
                        type="submit"
                        className="btn-primary"
                        disabled={verifying}
                    >
                        {verifying ? "Verifying..." : "Verify ID"}
                    </button>
                </form>

                {verifyResult && (
                    <div
                        className={`message ${verifyResult.valid ? "success" : "error"}`}
                        style={{
                            textAlign: "left",
                            marginTop: "14px",
                            display: "flex",
                            alignItems: "flex-start",
                            gap: "8px"
                        }}
                    >
                        {verifyResult.valid ? (
                            <>
                                <CheckCircleIcon size={18} style={{ marginTop: "2px" }} />
                                <span>
                                    <strong>Verified:</strong> Issued to{" "}
                                    <strong>{verifyResult.certificate.username}</strong> for completing{" "}
                                    <strong>{verifyResult.certificate.challengeTitle}</strong> on{" "}
                                    {new Date(
                                        verifyResult.certificate.completedAt
                                    ).toLocaleDateString("en-US", {
                                        year: "numeric",
                                        month: "long",
                                        day: "numeric"
                                    })}
                                    .
                                </span>
                            </>
                        ) : (
                            <>
                                <XCircleIcon size={18} style={{ marginTop: "2px" }} />
                                <span>{verifyResult.message}</span>
                            </>
                        )}
                    </div>
                )}
            </section>

            <CertificateModal
                certificate={selectedCert}
                onClose={() => setSelectedCert(null)}
            />
        </div>
    );
}

export default Certificates;
