import { BrowserRouter, Routes, Route } from "react-router-dom";

import Navbar from "./components/Navbar";
import MobileBottomNav from "./components/MobileBottomNav";
import { ErrorBoundary } from "./components/UIStates";

import Home from "./pages/Home";
import Videos from "./pages/Videos";
import Challenges from "./pages/Challenges";
import Leaderboard from "./pages/Leaderboard";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Profile from "./pages/Profile";
import ChallengeDetails from "./pages/ChallengeDetails";
import Dashboard from "./pages/Dashboard";
import CreateChallenge from "./pages/CreateChallenge";
import CreateTask from "./pages/CreateTask";
import ManageSubmissions from "./pages/ManageSubmissions";
import Notifications from "./pages/Notifications";
import ChallengeLeaderboard from "./pages/ChallengeLeaderboard";
import WatchHistory from "./pages/WatchHistory";
import WatchLater from "./pages/WatchLater";
import Certificates from "./pages/Certificates";

function App() {
    return (
        <BrowserRouter>
            <Navbar />
            <ErrorBoundary>
                <main className="app-main">
                    <Routes>
                        <Route path="/" element={<Home />} />
                        <Route path="/videos" element={<Videos />} />
                        <Route path="/challenges" element={<Challenges />} />
                        <Route path="/create-challenge" element={<CreateChallenge />} />
                        <Route path="/challenges/:id" element={<ChallengeDetails />} />
                        <Route
                            path="/manage-submissions/:challengeId"
                            element={<ManageSubmissions />}
                        />
                        <Route path="/leaderboard" element={<Leaderboard />} />
                        <Route
                            path="/challenges/:challengeId/leaderboard"
                            element={<ChallengeLeaderboard />}
                        />
                        <Route path="/certificates" element={<Certificates />} />
                        <Route path="/dashboard" element={<Dashboard />} />
                        <Route path="/create-task" element={<CreateTask />} />
                        <Route path="/notifications" element={<Notifications />} />
                        <Route path="/profile" element={<Profile />} />
                        <Route path="/watch-history" element={<WatchHistory />} />
                        <Route path="/watch-later" element={<WatchLater />} />
                        <Route path="/login" element={<Login />} />
                        <Route path="/register" element={<Register />} />
                    </Routes>
                </main>
            </ErrorBoundary>
            <MobileBottomNav />
        </BrowserRouter>
    );
}

export default App;
