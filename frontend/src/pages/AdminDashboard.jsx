// frontend/src/pages/AdminDashboard.jsx
import { useEffect, useState } from "react";
import api from "../api";

export default function AdminDashboard() {
  const [stats, setStats] = useState(null);
  const [err, setErr] = useState("");

  async function load() {
    try {
      setErr("");
      const { data } = await api.get("/admin/dashboard");
      setStats(data);
    } catch (e) {
      setErr(e?.response?.data?.message || "Failed to load dashboard");
    }
  }

  useEffect(() => { load(); }, []);

  if (err) {
    return (
      <div className="container">
        <div className="alert alert-danger d-flex justify-content-between align-items-center">
          <span>{err}</span>
          <button className="btn btn-sm btn-outline-light" onClick={load}>Retry</button>
        </div>
      </div>
    );
  }

  if (!stats) return <div className="container">Loading...</div>;

  return (
    <div className="container">
      <div className="d-flex justify-content-between align-items-center mb-3">
        <h3 className="m-0">Admin Dashboard</h3>
        <button className="btn btn-sm btn-outline-secondary" onClick={load}>Refresh</button>
      </div>

      {/* top summary cards */}
      <div className="row g-3 mb-4">
        <div className="col-md-4">
          <div className="card p-3 text-center">
            <div className="fw-semibold">Users</div>
            <div className="display-6">{stats.users}</div>
          </div>
        </div>
        <div className="col-md-4">
          <div className="card p-3 text-center">
            <div className="fw-semibold">Stores</div>
            <div className="display-6">{stats.stores}</div>
          </div>
        </div>
        <div className="col-md-4">
          <div className="card p-3 text-center">
            <div className="fw-semibold">Ratings</div>
            <div className="display-6">{stats.ratings}</div>
          </div>
        </div>
      </div>

      {/* users by role table (if backend sent it) */}
      {Array.isArray(stats.usersByRole) && stats.usersByRole.length > 0 && (
        <>
          <h5 className="mb-2">Users by role</h5>
          <div className="table-responsive">
            <table className="table table-sm table-striped">
              <thead>
                <tr>
                  <th>Role</th>
                  <th className="text-end">Count</th>
                </tr>
              </thead>
              <tbody>
                {stats.usersByRole.map((r, i) => (
                  <tr key={i}>
                    <td>{r.Role || r.role}</td>
                    <td className="text-end">{r.cnt || r.Count || r.count}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
