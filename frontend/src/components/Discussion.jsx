import { useEffect, useState } from "react";
import API from "../services/api";

function Discussion({ challengeId }) {

    const [discussions, setDiscussions] = useState([]);
    const [loading, setLoading] = useState(true);
    const [message, setMessage] = useState("");

    // New discussion message
    const [newMessage, setNewMessage] = useState("");

    // Posting state
    const [posting, setPosting] = useState(false);

    // Current logged-in user
    const [currentUser, setCurrentUser] = useState(null);

    // Edit discussion states
    const [editingDiscussion, setEditingDiscussion] = useState(null);
    const [editMessage, setEditMessage] = useState("");

    // =========================
    // FETCH ALL DISCUSSIONS
    // =========================

    const fetchDiscussions = async () => {

        try {

            const response = await API.get(
                `/discussions/${challengeId}`
            );

            setDiscussions(response.data);

        } catch (error) {

            console.log(error);

            setMessage(
                error.response?.data?.message ||
                "Failed to load discussions"
            );

        } finally {

            setLoading(false);

        }

    };


    // =========================
    // FETCH CURRENT USER
    // =========================

    const fetchCurrentUser = async () => {

        try {

            const token = localStorage.getItem("token");

            if (!token) return;

            const response = await API.get(
                "/users/profile",
                {
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                }
            );

            setCurrentUser(response.data);

        } catch (error) {

            console.log("Failed to get current user", error);

        }

    };


    useEffect(() => {

        if (challengeId) {
            fetchDiscussions();
        }

        fetchCurrentUser();

    }, [challengeId]);


    // =========================
    // POST NEW DISCUSSION
    // =========================

    const handlePostDiscussion = async (e) => {

        e.preventDefault();

        try {

            if (!newMessage.trim()) {

                alert("Please write a message");

                return;
            }


            setPosting(true);

            const token = localStorage.getItem("token");

            if (!token) {

                alert("Please login first");

                return;
            }


            const response = await API.post(

                "/discussions",

                {
                    challengeId: challengeId,
                    message: newMessage
                },

                {
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                }

            );


            alert(response.data.message);

            // Clear input
            setNewMessage("");

            // Refresh discussions
            fetchDiscussions();


        } catch (error) {

            console.log(error);

            alert(
                error.response?.data?.message ||
                "Failed to post discussion"
            );

        } finally {

            setPosting(false);

        }

    };


    // =========================
    // START EDITING
    // =========================

    const handleEditClick = (discussion) => {

        setEditingDiscussion(discussion._id);

        setEditMessage(discussion.message);

    };


    // =========================
    // UPDATE DISCUSSION
    // =========================

    const handleUpdateDiscussion = async (discussionId) => {

        try {

            if (!editMessage.trim()) {

                alert("Message cannot be empty");

                return;
            }

            const token = localStorage.getItem("token");

            const response = await API.put(

                `/discussions/${discussionId}`,

                {
                    message: editMessage
                },

                {
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                }

            );


            alert(response.data.message);


            // Update discussion immediately
            setDiscussions((prevDiscussions) =>
                prevDiscussions.map((discussion) =>
                    discussion._id === discussionId
                        ? {
                            ...discussion,
                            message: response.data.discussion.message,
                            updatedAt: response.data.discussion.updatedAt
                        }
                        : discussion
                )
            );


            // Close edit mode
            setEditingDiscussion(null);

            setEditMessage("");


        } catch (error) {

            console.log(error);

            alert(
                error.response?.data?.message ||
                "Failed to update discussion"
            );

        }

    };


    // =========================
    // DELETE DISCUSSION
    // =========================

    const handleDeleteDiscussion = async (discussionId) => {

        const confirmDelete = window.confirm(
            "Are you sure you want to delete this discussion?"
        );

        if (!confirmDelete) return;


        try {

            const token = localStorage.getItem("token");

            const response = await API.delete(

                `/discussions/${discussionId}`,

                {
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                }

            );


            alert(response.data.message);


            // Remove discussion immediately
            setDiscussions((prevDiscussions) =>
                prevDiscussions.filter(
                    (discussion) =>
                        discussion._id !== discussionId
                )
            );


        } catch (error) {

            console.log(error);

            alert(
                error.response?.data?.message ||
                "Failed to delete discussion"
            );

        }

    };


    // =========================
    // CHECK DISCUSSION OWNER
    // =========================

    const isDiscussionOwner = (discussion) => {

        if (!currentUser || !discussion.user) {
            return false;
        }

        const discussionUserId =
            discussion.user._id || discussion.user;

        return (
            discussionUserId.toString() ===
            currentUser._id.toString()
        );

    };


    // =========================
    // LOADING
    // =========================

    if (loading) {

        return (

            <div className="discussion-section">

                <h2>💬 Challenge Discussion</h2>

                <p>Loading discussions...</p>

            </div>

        );

    }


    // =========================
    // UI
    // =========================

    return (

        <div className="discussion-section">

            <h2>💬 Challenge Discussion</h2>

            <p className="discussion-subtitle">
                Ask questions, share ideas and help other participants.
            </p>


            {/* POST DISCUSSION FORM */}

            <form
                className="discussion-form"
                onSubmit={handlePostDiscussion}
            >

                <textarea
                    placeholder="Write your message..."
                    value={newMessage}
                    onChange={(e) =>
                        setNewMessage(e.target.value)
                    }
                />

                <button
                    type="submit"
                    className="post-discussion-btn"
                    disabled={posting}
                >

                    {posting
                        ? "Posting..."
                        : "Post Discussion 💬"
                    }

                </button>

            </form>


            {/* ERROR MESSAGE */}

            {message && (

                <p className="discussion-error">

                    {message}

                </p>

            )}


            {/* DISCUSSIONS */}

            {discussions.length === 0 ? (

                <p className="no-discussions">

                    No discussions yet. Start the conversation! 💬

                </p>

            ) : (

                <div className="discussions-list">

                    {discussions.map((discussion) => (

                        <div
                            className="discussion-card"
                            key={discussion._id}
                        >

                            <h4>

                                👤 {discussion.user?.username}

                            </h4>


                            {/* EDIT MODE */}

                            {editingDiscussion === discussion._id ? (

                                <div className="edit-discussion-box">

                                    <textarea
                                        value={editMessage}
                                        onChange={(e) =>
                                            setEditMessage(
                                                e.target.value
                                            )
                                        }
                                    />

                                    <div className="edit-actions">

                                        <button
                                            className="save-edit-btn"
                                            onClick={() =>
                                                handleUpdateDiscussion(
                                                    discussion._id
                                                )
                                            }
                                        >
                                            Save ✅
                                        </button>


                                        <button
                                            className="cancel-edit-btn"
                                            onClick={() => {

                                                setEditingDiscussion(null);

                                                setEditMessage("");

                                            }}
                                        >
                                            Cancel
                                        </button>

                                    </div>

                                </div>

                            ) : (

                                <p className="discussion-message">

                                    {discussion.message}

                                </p>

                            )}


                            <small>

                                🕒{" "}

                                {new Date(
                                    discussion.createdAt
                                ).toLocaleString()}

                            </small>


                            {/* EDIT DELETE BUTTONS */}

                            {isDiscussionOwner(discussion) && (

                                <div className="discussion-actions">

                                    <button
                                        className="edit-discussion-btn"
                                        onClick={() =>
                                            handleEditClick(discussion)
                                        }
                                    >
                                        ✏️ Edit
                                    </button>


                                    <button
                                        className="delete-discussion-btn"
                                        onClick={() =>
                                            handleDeleteDiscussion(
                                                discussion._id
                                            )
                                        }
                                    >
                                        🗑️ Delete
                                    </button>

                                </div>

                            )}

                        </div>

                    ))}

                </div>

            )}

        </div>

    );

}

export default Discussion;