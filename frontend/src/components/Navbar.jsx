import { Link } from "react-router-dom";

export default function Navbar({ onLogout, role }) {
  return (
    <nav className="navbar navbar-expand navbar-dark bg-dark mb-3">
      <div className="container-fluid">
        <Link className="navbar-brand" to="/">Store Ratings</Link>
        <div className="navbar-nav">
          {role === "ADMIN" && <Link className="nav-link" to="/admin">Admin</Link>}
          {role === "NORMAL_USER" && <Link className="nav-link" to="/stores">Stores</Link>}
          {role === "STORE_OWNER" && <Link className="nav-link" to="/owner">Owner</Link>}
          {!role && <Link className="nav-link" to="/login">Login</Link>}
          {!role && <Link className="nav-link" to="/register">Register</Link>}
          {role && <button className="btn btn-sm btn-danger ms-2" onClick={onLogout}>Logout</button>}
        </div>
      </div>
    </nav>
  );
}

