import { BrowserRouter, Route, Routes } from "react-router-dom";

import LandingPage from "./pages/LandingPage";
import CreateTripPage from "./pages/CreateTripPage";
import MyTripsPage from "./pages/MyTripsPage";
import TripDetailPage from "./pages/TripDetailPage";
import EditTripPage from "./pages/EditTripPage";
import JoinTripPage from "./pages/JoinTripPage";

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/my-trips" element={<MyTripsPage />} />
        <Route path="/create-trip" element={<CreateTripPage />} />
        <Route path="/join" element={<JoinTripPage />} />
        <Route path="/trips/:id" element={<TripDetailPage />} />
        <Route path="/trips/:id/edit" element={<EditTripPage />} />
      </Routes>
    </BrowserRouter>
  );
}