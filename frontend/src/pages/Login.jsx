import { useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api";

export default function Login({ setToken, setRole }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [msg, setMsg] = useState("");
  const nav = useNavigate();

  async function submit(e) {
    e.preventDefault();
    try {
      const { data } = await api.post("/auth/login", { email, password });
      localStorage.setItem("token", data.token);
      localStorage.setItem("role", data.user.role || data.user.Role); // backend may send Role
      setToken(data.token);
      setRole(data.user.role || data.user.Role);
      // simple redirect by role
      const r = data.user.role || data.user.Role;
      if (r === "ADMIN") nav("/admin");
      else if (r === "STORE_OWNER") nav("/owner");
      else nav("/stores");
    } catch (err) {
      setMsg(err?.response?.data?.message || "Login failed");
    }
  }

  return (
    <div className="container" style={{maxWidth: 420}}>
      <h3 className="mb-3">Login</h3>
      {msg && <div className="alert alert-danger">{msg}</div>}
      <form onSubmit={submit}>
        <input className="form-control mb-2" placeholder="Email"
               value={email} onChange={e=>setEmail(e.target.value)} />
        <input className="form-control mb-3" type="password" placeholder="Password"
               value={password} onChange={e=>setPassword(e.target.value)} />
        <button className="btn btn-primary w-100">Login</button>
      </form>
    </div>
  );
}
