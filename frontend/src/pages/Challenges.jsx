import { useEffect, useState, useCallback, useMemo } from "react";
import { Link } from "react-router-dom";
import API, { extractErrorMessage } from "../services/api";
import { LoadingState, ErrorState, EmptyState } from "../components/UIStates";
import {
    SearchIcon,
    PlusIcon,
    CalendarIcon,
    UsersIcon,
    AwardIcon,
    ArrowRightIcon
} from "../components/Icons";

function getDifficultyClass(difficulty) {
    const d = (difficulty || "Beginner").toLowerCase();
    if (d === "advanced") return "difficulty-pill difficulty-advanced";
    if (d === "intermediate") return "difficulty-pill difficulty-intermediate";
    return "difficulty-pill difficulty-beginner";
}

function Challenges() {
    const [challenges, setChallenges] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const [search, setSearch] = useState("");
    const [selectedCategory, setSelectedCategory] = useState("All");
    const [selectedDifficulty, setSelectedDifficulty] = useState("All");
    const [maxDuration, setMaxDuration] = useState("All");
    const [sortBy, setSortBy] = useState("newest");

    const fetchChallenges = useCallback(async () => {
        setLoading(true);
        setError("");
        try {
            const response = await API.get("/challenges");
            setChallenges(Array.isArray(response.data) ? response.data : []);
        } catch (err) {
            setError(extractErrorMessage(err, "Failed to load challenges."));
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchChallenges();
    }, [fetchChallenges]);

    const categories = useMemo(
        () => [
            "All",
            ...new Set(
                challenges
                    .map((challenge) => challenge.category)
                    .filter(Boolean)
            )
        ],
        [challenges]
    );

    const filteredChallenges = useMemo(() => {
        const keyword = search.trim().toLowerCase();

        const filtered = challenges.filter((challenge) => {
            const matchesSearch =
                !keyword ||
                challenge.title?.toLowerCase().includes(keyword) ||
                challenge.description?.toLowerCase().includes(keyword) ||
                challenge.category?.toLowerCase().includes(keyword);

            const matchesCategory =
                selectedCategory === "All" ||
                challenge.category === selectedCategory;

            const matchesDifficulty =
                selectedDifficulty === "All" ||
                (challenge.difficulty || "Beginner") === selectedDifficulty;

            const matchesDuration =
                maxDuration === "All" ||
                Number(challenge.duration) <= Number(maxDuration);

            return (
                matchesSearch &&
                matchesCategory &&
                matchesDifficulty &&
                matchesDuration
            );
        });

        const sorted = [...filtered];
        if (sortBy === "points") {
            sorted.sort((a, b) => (b.points || 0) - (a.points || 0));
        } else if (sortBy === "duration") {
            sorted.sort((a, b) => (a.duration || 0) - (b.duration || 0));
        } else if (sortBy === "popular") {
            sorted.sort(
                (a, b) =>
                    (b.participants?.length || 0) -
                    (a.participants?.length || 0)
            );
        } else {
            sorted.sort(
                (a, b) =>
                    new Date(b.createdAt || 0) - new Date(a.createdAt || 0)
            );
        }
        return sorted;
    }, [challenges, search, selectedCategory, selectedDifficulty, maxDuration, sortBy]);

    const hasActiveFilters =
        Boolean(search.trim()) ||
        selectedCategory !== "All" ||
        selectedDifficulty !== "All" ||
        maxDuration !== "All";

    const clearFilters = () => {
        setSearch("");
        setSelectedCategory("All");
        setSelectedDifficulty("All");
        setMaxDuration("All");
        setSortBy("newest");
    };

    return (
        <div className="challenges-page">
            <div className="page-header">
                <div>
                    <h1>Challenges</h1>
                    <p>
                        Structured technical tracks with reviewed submissions and verified completion certificates.
                    </p>
                </div>

                {localStorage.getItem("token") && (
                    <Link to="/create-challenge" className="btn-primary">
                        <PlusIcon size={16} />
                        New Challenge
                    </Link>
                )}
            </div>

            {/* Unified Search & Filter Toolbar */}
            <div className="challenges-toolbar">
                <div className="challenge-search-row">
                    <div className="challenge-search-wrap">
                        <span className="challenge-search-icon" aria-hidden="true">
                            <SearchIcon size={16} />
                        </span>
                        <input
                            type="search"
                            placeholder="Search by title, description, or category..."
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            aria-label="Search challenges"
                        />
                        {search && (
                            <button
                                type="button"
                                className="search-clear-x"
                                aria-label="Clear search"
                                onClick={() => setSearch("")}
                            >
                                ×
                            </button>
                        )}
                    </div>
                </div>

                <div className="category-filters" role="group" aria-label="Filter by category">
                    {categories.map((category) => (
                        <button
                            type="button"
                            key={category}
                            className={`filter-btn${selectedCategory === category ? " active" : ""}`}
                            onClick={() => setSelectedCategory(category)}
                        >
                            {category}
                        </button>
                    ))}
                </div>

                <div className="challenge-extra-filters">
                    <label>
                        Difficulty
                        <select
                            value={selectedDifficulty}
                            onChange={(e) => setSelectedDifficulty(e.target.value)}
                        >
                            <option value="All">All levels</option>
                            <option value="Beginner">Beginner</option>
                            <option value="Intermediate">Intermediate</option>
                            <option value="Advanced">Advanced</option>
                        </select>
                    </label>

                    <label>
                        Duration
                        <select
                            value={maxDuration}
                            onChange={(e) => setMaxDuration(e.target.value)}
                        >
                            <option value="All">Any duration</option>
                            <option value="7">Up to 7 days</option>
                            <option value="15">Up to 15 days</option>
                            <option value="30">Up to 30 days</option>
                            <option value="60">Up to 60 days</option>
                        </select>
                    </label>

                    <label>
                        Sort by
                        <select
                            value={sortBy}
                            onChange={(e) => setSortBy(e.target.value)}
                        >
                            <option value="newest">Newest first</option>
                            <option value="points">Highest points</option>
                            <option value="popular">Most participants</option>
                            <option value="duration">Shortest duration</option>
                        </select>
                    </label>

                    {hasActiveFilters && (
                        <button
                            type="button"
                            className="clear-filter-btn"
                            onClick={clearFilters}
                        >
                            Reset filters
                        </button>
                    )}
                </div>
            </div>

            {loading ? (
                <LoadingState message="Loading challenges..." />
            ) : error ? (
                <ErrorState
                    title="Could not load challenges"
                    message={error}
                    onRetry={fetchChallenges}
                />
            ) : (
                <>
                    <div className="challenge-results-bar">
                        <p className="challenge-results-count">
                            Showing <strong>{filteredChallenges.length}</strong> of{" "}
                            <strong>{challenges.length}</strong> challenge{challenges.length === 1 ? "" : "s"}
                        </p>

                        {hasActiveFilters && (
                            <div className="active-filter-chips">
                                {search.trim() && (
                                    <span className="filter-chip">
                                        Query: {search.trim()}
                                    </span>
                                )}
                                {selectedCategory !== "All" && (
                                    <span className="filter-chip">{selectedCategory}</span>
                                )}
                                {selectedDifficulty !== "All" && (
                                    <span className="filter-chip">{selectedDifficulty}</span>
                                )}
                                {maxDuration !== "All" && (
                                    <span className="filter-chip">Max {maxDuration}d</span>
                                )}
                            </div>
                        )}
                    </div>

                    <div className="challenge-grid">
                        {filteredChallenges.length === 0 ? (
                            <div className="no-challenges">
                                <EmptyState
                                    icon={<SearchIcon size={30} />}
                                    title="No matching challenges"
                                    message="Try adjusting your search keywords or resetting the active filters."
                                    action={
                                        <button
                                            type="button"
                                            className="btn-primary"
                                            onClick={clearFilters}
                                        >
                                            Reset Filters
                                        </button>
                                    }
                                />
                            </div>
                        ) : (
                            filteredChallenges.map((challenge) => (
                                <article className="challenge-card" key={challenge._id}>
                                    <div className="challenge-card-top">
                                        <span className="category">
                                            {challenge.category}
                                        </span>
                                        <span className={getDifficultyClass(challenge.difficulty)}>
                                            {challenge.difficulty || "Beginner"}
                                        </span>
                                    </div>

                                    <h2>{challenge.title}</h2>
                                    <p>{challenge.description}</p>

                                    <div className="challenge-details">
                                        <span style={{ display: "inline-flex", alignItems: "center", gap: "5px" }}>
                                            <CalendarIcon size={13} />
                                            {challenge.duration} days
                                        </span>
                                        <span style={{ display: "inline-flex", alignItems: "center", gap: "5px" }}>
                                            <AwardIcon size={13} />
                                            {challenge.points} pts
                                        </span>
                                        <span style={{ display: "inline-flex", alignItems: "center", gap: "5px" }}>
                                            <UsersIcon size={13} />
                                            {challenge.participants?.length || 0}
                                        </span>
                                    </div>

                                    <Link
                                        to={`/challenges/${challenge._id}`}
                                        className="primary-btn"
                                    >
                                        Open Challenge
                                        <ArrowRightIcon size={15} />
                                    </Link>
                                </article>
                            ))
                        )}
                    </div>
                </>
            )}
        </div>
    );
}

export default Challenges;
