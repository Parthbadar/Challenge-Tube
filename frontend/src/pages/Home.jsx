import { Link } from "react-router-dom";
import {
    ArrowRightIcon,
    PlaySquareIcon,
    TrophyIcon,
    BarChartIcon,
    AwardIcon,
    ShieldCheckIcon
} from "../components/Icons";

function Home() {
    return (
        <div className="home">
            {/* Editorial SaaS Hero */}
            <section className="pro-hero">
                <div className="pro-hero-inner">
                    <div>
                        <div className="pro-eyebrow">
                            <ShieldCheckIcon size={14} />
                            Structured Coding Challenges &amp; Verified Credentials
                        </div>

                        <h1>
                            Build real engineering skills, <span>measured every day.</span>
                        </h1>

                        <p className="pro-hero-copy">
                            ChallengeTube pairs curated technical video lessons with daily coding challenges, creator-reviewed submissions, global XP leaderboards, and verifiable PDF certificates.
                        </p>

                        <div className="pro-hero-actions">
                            <Link to="/challenges" className="btn-primary">
                                Browse Challenges
                                <ArrowRightIcon size={16} />
                            </Link>
                            <Link to="/leaderboard" className="btn-outline-light">
                                View Leaderboard
                            </Link>
                        </div>

                        <div className="pro-hero-stats">
                            <div>
                                <strong>Global &amp; Challenge Ranks</strong>
                                <span>XP, points &amp; level tracking</span>
                            </div>
                            <div>
                                <strong>Creator Reviews</strong>
                                <span>Verified task approvals</span>
                            </div>
                            <div>
                                <strong>PDF Certificates</strong>
                                <span>Auto-issued upon completion</span>
                            </div>
                        </div>
                    </div>

                    {/* Product UI Preview Card */}
                    <aside className="pro-preview-card" aria-label="Platform overview preview">
                        <div className="pro-preview-head">
                            <strong>ChallengeTube Workspace</strong>
                            <span className="pro-status-dot">Live Rankings</span>
                        </div>

                        <div className="pro-preview-kpis">
                            <div className="pro-preview-kpi">
                                <span>Total XP</span>
                                <strong>1,240</strong>
                            </div>
                            <div className="pro-preview-kpi">
                                <span>Streak</span>
                                <strong>14d</strong>
                            </div>
                            <div className="pro-preview-kpi">
                                <span>Certificates</span>
                                <strong>3</strong>
                            </div>
                        </div>

                        <div className="pro-preview-rows">
                            <div className="pro-preview-row">
                                <strong>#1 &nbsp;Aarav Mehta</strong>
                                <span>1,580 XP</span>
                            </div>
                            <div className="pro-preview-row highlight">
                                <strong>#2 &nbsp;You (Level 13)</strong>
                                <span>1,240 XP</span>
                            </div>
                            <div className="pro-preview-row">
                                <strong>#3 &nbsp;Priya Nair</strong>
                                <span>1,120 XP</span>
                            </div>
                        </div>
                    </aside>
                </div>
            </section>

            {/* Core Capabilities */}
            <section className="pro-section-alt">
                <div className="pro-section">
                    <div className="pro-section-head">
                        <span className="pro-section-label">Platform Capabilities</span>
                        <h2>Designed for disciplined technical growth</h2>
                        <p>
                            Everything required to move from passive tutorial watching to reviewed code and verifiable credentials.
                        </p>
                    </div>

                    <div className="pro-feature-grid">
                        <article className="pro-feature-card">
                            <div className="pro-icon-box">
                                <PlaySquareIcon size={20} />
                            </div>
                            <h3>Curated Video Learning</h3>
                            <p>
                                Search programming tutorials, discuss lessons, save items to Watch Later, and resume from Watch History.
                            </p>
                        </article>

                        <article className="pro-feature-card">
                            <div className="pro-icon-box">
                                <TrophyIcon size={20} />
                            </div>
                            <h3>Competitive Leaderboards</h3>
                            <p>
                                Track global XP standings and challenge-specific rankings with instant visibility into your current position.
                            </p>
                        </article>

                        <article className="pro-feature-card">
                            <div className="pro-icon-box">
                                <BarChartIcon size={20} />
                            </div>
                            <h3>Progress Analytics</h3>
                            <p>
                                Review weekly and monthly output charts, annual activity heatmaps, approval rates, and badge milestones.
                            </p>
                        </article>

                        <article className="pro-feature-card">
                            <div className="pro-icon-box">
                                <AwardIcon size={20} />
                            </div>
                            <h3>Verified Certificates</h3>
                            <p>
                                Automatically generate printable, uniquely coded PDF completion certificates when all challenge tasks are approved.
                            </p>
                        </article>
                    </div>
                </div>
            </section>

            {/* How it Works */}
            <section className="pro-section">
                <div className="pro-section-head">
                    <span className="pro-section-label">Workflow</span>
                    <h2>How ChallengeTube works</h2>
                </div>

                <div className="pro-steps-grid">
                    <div className="pro-step">
                        <span className="pro-step-num">STEP 01</span>
                        <h3>Enroll in a challenge</h3>
                        <p>
                            Filter by topic, difficulty, or duration and join structured multi-day coding tracks built by creators.
                        </p>
                    </div>
                    <div className="pro-step">
                        <span className="pro-step-num">STEP 02</span>
                        <h3>Submit reviewed solutions</h3>
                        <p>
                            Submit repository links for each task. Challenge creators review pending submissions with strict duplicate-reward protection.
                        </p>
                    </div>
                    <div className="pro-step">
                        <span className="pro-step-num">STEP 03</span>
                        <h3>Earn XP &amp; PDF certificates</h3>
                        <p>
                            Build streaks, climb the global leaderboard, and download your verified certificate upon 100% completion.
                        </p>
                    </div>
                </div>
            </section>

            {/* Closing CTA */}
            <section className="pro-cta">
                <h2>Ready to begin your next challenge?</h2>
                <p>
                    Create an account to track progress, participate in rankings, and earn verified completion certificates.
                </p>
                <div className="hero-buttons">
                    <Link to="/register" className="btn-accent">
                        Create Account
                        <ArrowRightIcon size={16} />
                    </Link>
                    <Link to="/videos" className="btn-outline-light">
                        Explore Videos
                    </Link>
                </div>
            </section>

            {/* Minimal Footer */}
            <footer className="pro-footer">
                <div className="pro-footer-inner">
                    <span>© {new Date().getFullYear()} ChallengeTube. All rights reserved.</span>
                    <div className="pro-footer-links">
                        <Link to="/challenges">Challenges</Link>
                        <Link to="/leaderboard">Leaderboard</Link>
                        <Link to="/certificates">Certificates</Link>
                        <Link to="/videos">Videos</Link>
                    </div>
                </div>
            </footer>
        </div>
    );
}

export default Home;
