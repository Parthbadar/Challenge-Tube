import { downloadCertificatePdf } from "../utils/certificatePdf";
import { DownloadIcon, PrinterIcon } from "./Icons";
import parthSignature from "../assets/signatures/parth.png";
import anandSignature from "../assets/signatures/anand.png";

function formatDotDate(rawDate) {
    const date = rawDate ? new Date(rawDate) : new Date();
    if (Number.isNaN(date.getTime())) return String(rawDate || "");
    const day = String(date.getDate()).padStart(2, "0");
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const year = date.getFullYear();
    return `${day}.${month}.${year}`;
}

function getCompletionYear(rawDate) {
    const date = rawDate ? new Date(rawDate) : new Date();
    return Number.isNaN(date.getTime())
        ? String(new Date().getFullYear())
        : String(date.getFullYear());
}

/**
 * Repeats the geometric diamond braid ribbon from top to bottom.
 */
function GeometricRibbon({ color, className }) {
    const cells = [0, 1, 2, 3, 4, 5, 6];
    return (
        <svg
            className={className}
            viewBox="0 0 80 560"
            preserveAspectRatio="none"
            aria-hidden="true"
        >
            {/* Outer diagonal X-strands */}
            {cells.map((i) => {
                const y = i * 80;
                return (
                    <g key={i}>
                        {/* Diamond outline band */}
                        <polygon
                            points={`40,${y - 2} 72,${y + 40} 40,${y + 82} 8,${y + 40}`}
                            fill="none"
                            stroke={color}
                            strokeWidth="12"
                            strokeLinejoin="miter"
                        />
                        {/* Side triangular notches matching template */}
                        <polygon
                            points={`0,${y + 18} 13,${y + 30} 0,${y + 42}`}
                            fill={color}
                        />
                        <polygon
                            points={`80,${y + 18} 67,${y + 30} 80,${y + 42}`}
                            fill={color}
                        />
                        <polygon
                            points={`0,${y + 58} 13,${y + 70} 0,${y + 82}`}
                            fill={color}
                        />
                        <polygon
                            points={`80,${y + 58} 67,${y + 70} 80,${y + 82}`}
                            fill={color}
                        />
                    </g>
                );
            })}
            {/* Vertical gold framing rails */}
            <rect x="0" y="0" width="8" height="560" fill={color} />
            <rect x="72" y="0" width="8" height="560" fill={color} />
        </svg>
    );
}

function InterlockedDiamondLogo() {
    return (
        <svg
            className="cert-tpl-logo-svg"
            viewBox="0 0 42 42"
            aria-hidden="true"
        >
            <rect
                x="11"
                y="6"
                width="20"
                height="20"
                transform="rotate(45 21 16)"
                fill="none"
                stroke="#b08d1e"
                strokeWidth="2.8"
            />
            <rect
                x="11"
                y="15"
                width="20"
                height="20"
                transform="rotate(45 21 25)"
                fill="none"
                stroke="#b08d1e"
                strokeWidth="2.8"
            />
        </svg>
    );
}

function YearRibbonBadge({ year }) {
    return (
        <svg
            className="cert-tpl-badge-svg"
            viewBox="0 0 96 112"
            aria-hidden="true"
        >
            {/* Hanging ribbon tails */}
            <polygon points="34,62 12,108 29,98 42,108 46,66" fill="#0f2138" />
            <polygon points="62,62 84,108 67,98 54,108 50,66" fill="#0f2138" />
            {/* Main rotated diamond shield */}
            <polygon
                points="48,6 88,46 48,86 8,46"
                fill="#0f2138"
            />
            {/* Inner gold hairline diamond */}
            <polygon
                points="48,14 80,46 48,78 16,46"
                fill="none"
                stroke="#c9a227"
                strokeWidth="2.2"
            />
            <text
                x="48"
                y="51"
                textAnchor="middle"
                fill="#ffffff"
                fontSize="16"
                fontWeight="700"
                fontFamily="Georgia, 'Times New Roman', serif"
                letterSpacing="0.5"
            >
                {year}
            </text>
        </svg>
    );
}

function SignatureOne() {
    return (
        <img
            src={parthSignature}
            alt="Parth signature"
            className="cert-tpl-sig-img"
        />
    );
}

function SignatureTwo() {
    return (
        <img
            src={anandSignature}
            alt="Anand signature"
            className="cert-tpl-sig-img cert-tpl-sig-img-anand"
        />
    );
}

export function CertificateSheet({ certificate }) {
    if (!certificate) return null;

    const code = certificate.certificateCode || "CT-2026-00000000";
    const username = certificate.username || "Learner";
    const challengeTitle = certificate.challengeTitle || "Challenge";
    const category = certificate.challengeCategory || "Technology";
    const completedDate = formatDotDate(certificate.completedAt);
    const completionYear = getCompletionYear(certificate.completedAt);

    return (
        <div className="cert-tpl-outer">
            <div className="cert-tpl-inner">
                {/* Left bold gold geometric lattice ribbon */}
                <GeometricRibbon
                    color="#b48f1f"
                    className="cert-tpl-ribbon cert-tpl-ribbon-left"
                />

                {/* Right subtle pale geometric lattice ribbon */}
                <GeometricRibbon
                    color="#f1f5f9"
                    className="cert-tpl-ribbon cert-tpl-ribbon-right"
                />

                {/* Main Content Layer */}
                <div className="cert-tpl-content">
                    {/* Top Row: Certificate NO + Brand Mark */}
                    <div className="cert-tpl-topbar">
                        <span className="cert-tpl-no">NO: {code}</span>

                        <div className="cert-tpl-brand">
                            <InterlockedDiamondLogo />
                            <div>
                                <strong>ChallengeTube</strong>
                                <span>Learn. Build. Compete.</span>
                            </div>
                        </div>
                    </div>

                    {/* Title Block */}
                    <h2 className="cert-tpl-title">
                        Certificate
                        <br />
                        of Completion
                    </h2>

                    <p className="cert-tpl-lead">
                        This is to proudly certify that
                    </p>

                    {/* Recipient Name */}
                    <div className="cert-tpl-username">{username}</div>

                    {/* Description & Challenge Name */}
                    <p className="cert-tpl-desc">
                        Successfully completed the{" "}
                        {category ? `${category} Challenge` : "Challenge"}
                        <br />
                        <strong>&lsquo;{challengeTitle}&rsquo;</strong>
                    </p>

                    <p className="cert-tpl-date">
                        Certified on: <strong>{completedDate}</strong>
                    </p>

                    {/* Bottom Signatures + Year Ribbon Badge */}
                    <div className="cert-tpl-footer">
                        <div className="cert-tpl-signatures">
                            <div className="cert-tpl-sig-block">
                                <SignatureOne />
                                <div className="cert-tpl-sig-line" />
                                <strong>ChallengeTube Team</strong>
                                <span>Head of Curriculum</span>
                            </div>

                            <div className="cert-tpl-sig-block">
                                <SignatureTwo />
                                <div className="cert-tpl-sig-line" />
                                <strong>Verified Achievement</strong>
                                <span>ChallengeTube</span>
                            </div>
                        </div>

                        <div className="cert-tpl-badge-wrap">
                            <YearRibbonBadge year={completionYear} />
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}

export function CertificateModal({ certificate, onClose }) {
    if (!certificate) return null;

    return (
        <div
            className="cert-modal-backdrop"
            role="dialog"
            aria-modal="true"
            aria-label="Certificate Preview"
            onClick={onClose}
        >
            <div
                className="cert-modal"
                onClick={(e) => e.stopPropagation()}
            >
                <CertificateSheet certificate={certificate} />

                <div className="cert-modal-actions">
                    <button
                        type="button"
                        className="btn-secondary"
                        onClick={onClose}
                    >
                        Close
                    </button>

                    <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
                        <button
                            type="button"
                            className="btn-secondary"
                            onClick={() => window.print()}
                        >
                            <PrinterIcon size={15} />
                            Print
                        </button>
                        <button
                            type="button"
                            className="btn-primary"
                            onClick={() => downloadCertificatePdf(certificate)}
                        >
                            <DownloadIcon size={15} />
                            Download PDF
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}
