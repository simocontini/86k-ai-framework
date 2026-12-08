import { BrowserRouter, Route, Routes } from "react-router";
import { HomePage } from "../features/home/HomePage.tsx";

/** Application routes. Each feature page is composed in its own folder (ARC-6). */
export function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<HomePage />} />
      </Routes>
    </BrowserRouter>
  );
}
