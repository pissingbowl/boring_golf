import { Routes, Route } from "react-router-dom";
import LandingPage from "./pages/LandingPage";
import HomePage from "./pages/HomePage";
import CreateTripPage from "./pages/CreateTripPage";
import EditTripPage from "./pages/EditTripPage";
import JoinTripPage from "./pages/JoinTripPage";
import MyTripsPage from "./pages/MyTripsPage";
import TripDetailPage from "./pages/TripDetailPage";

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route path="/home" element={<HomePage />} />
      <Route path="/trip-designer" element={<CreateTripPage />} />
      <Route path="/create-trip" element={<CreateTripPage />} />
      <Route path="/edit-trip/:id" element={<EditTripPage />} />
      <Route path="/join/:tripId" element={<JoinTripPage />} />
      <Route path="/my-trips" element={<MyTripsPage />} />
      <Route path="/trip/:id" element={<TripDetailPage />} />
    </Routes>
  );
}
