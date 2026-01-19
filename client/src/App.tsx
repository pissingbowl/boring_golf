import { BrowserRouter, Route, Routes } from "react-router-dom";

import CreateTripPage from "./pages/CreateTripPage";
import MyTripsPage from "./pages/MyTripsPage";

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route
          path="/"
          element={
            <div style={{ padding: 40 }}>
              <h1>Boring Golf MVP</h1>
              <p>Frontend is alive.</p>
            </div>
          }
        />
        <Route path="/my-trips" element={<MyTripsPage />} />
        <Route path="/create-trip" element={<CreateTripPage />} />
      </Routes>
    </BrowserRouter>
  );
}