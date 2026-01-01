import { Routes, Route, BrowserRouter } from "react-router-dom";
import './App.css';
import Navbar from './components/Navbar';
import LandingPage from "./pages/LandingPage";
import InstitutionList from "./pages/InstitutionList";
import StudentList from "./pages/StudentList";
import InstitutionDetail from "./pages/InstitutionDetail";
import Dashboard from "./pages/Dashboard";

export default function App() {
  return (
    <div className="App">
      <BrowserRouter>
        <Navbar />
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/students" element={<StudentList />} />
          <Route path="/institutions" element={<InstitutionList />} />
          <Route path="/institution/:institutionId/students" element={<InstitutionDetail />} />
          <Route path="/dashboard" element={<Dashboard />} />
        </Routes>
      </BrowserRouter>
    </div>
  );
}