import { BrowserRouter, Route, Routes } from "react-router-dom";

import LandingPage from "./pages/LandingPage";
import CreateTripPage from "./pages/CreateTripPage";
import MyTripsPage from "./pages/MyTripsPage";
import TripDetailPage from "./pages/TripDetailPage";
import EditTripPage from "./pages/EditTripPage";
import JoinTripPage from "./pages/JoinTripPage";

export default function App() {
  return (
    <>
      <div style={{ position: 'fixed', top: 0, left: 0, background: 'red', color: 'white', padding: '10px', zIndex: 9999 }}>
        TEST RENDER - React is mounting
      </div>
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
    </>
  );
}