import { Routes, Route } from "react-router-dom";
import { useState } from "react";
import Navbar from "./components/Navbar";
import Login from "./pages/login";
import Register from "./pages/Register";
import AdminDashboard from "./pages/AdminDashboard";
import UserStores from "./pages/UserStores";
import OwnerDashboard from "./pages/OwnerDashboard";
import AdminUsers from "./pages/AdminUsers";
import AdminStores from "./pages/AdminStores";


function App() {
  const [token, setToken] = useState(localStorage.getItem("token"));
  const [role, setRole] = useState(localStorage.getItem("role"));

  function handleLogout() {
    localStorage.clear();
    setToken(null);
    setRole(null);
  }

  return (
  <>
    <Navbar onLogout={handleLogout} role={role} />

    <Routes>
      <Route path="/" element={<div className="container"><h2>Welcome</h2></div>} />
      <Route path="/login" element={<Login setToken={setToken} setRole={setRole} />} />
      <Route path="/register" element={<Register />} />
      <Route path="/admin" element={<AdminDashboard token={token} />} />
      <Route path="/stores" element={<UserStores token={token} />} />
      <Route path="/owner" element={<OwnerDashboard token={token} />} />
      <Route path="/admin/users" element={<AdminUsers />} />
<Route path="/admin/stores" element={<AdminStores />} />

    </Routes>
  </>
);

}

export default App;
