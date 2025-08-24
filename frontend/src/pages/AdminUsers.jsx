import { useEffect, useState } from "react";
import api from "../api";

export default function AdminUsers() {
  const [items, setItems] = useState([]);
  const [q, setQ] = useState("");
  const [form, setForm] = useState({ name:"", email:"", address:"", password:"", role:"NORMAL_USER" });
  const [msg, setMsg] = useState("");

  function set(k,v){ setForm(p=>({ ...p, [k]: v })) }

  async function load(){
    const { data } = await api.get("/admin/users", { params: { search: q } });
    setItems(data.items || data); // depending on your response shape
  }

  useEffect(()=>{ load(); }, []);

  async function createUser(e){
    e.preventDefault();
    setMsg("");
    try{
      await api.post("/admin/users", form);
      setMsg("User created");
      setForm({ name:"", email:"", address:"", password:"", role:"NORMAL_USER" });
      await load();
    }catch(err){
      setMsg(err?.response?.data?.message || "Failed");
    }
  }

  return (
    <div className="container">
      <h3 className="mb-3">Admin · Users</h3>

      <div className="card p-3 mb-3" style={{maxWidth: 720}}>
        <h6 className="mb-2">Create user</h6>
        {msg && <div className="alert alert-info py-2">{msg}</div>}
        <form onSubmit={createUser} className="row g-2">
          <div className="col-md-4"><input className="form-control" placeholder="Name" value={form.name} onChange={e=>set("name",e.target.value)} /></div>
          <div className="col-md-4"><input className="form-control" placeholder="Email" value={form.email} onChange={e=>set("email",e.target.value)} /></div>
          <div className="col-md-4"><input className="form-control" placeholder="Address" value={form.address} onChange={e=>set("address",e.target.value)} /></div>
          <div className="col-md-4"><input className="form-control" type="password" placeholder="Password" value={form.password} onChange={e=>set("password",e.target.value)} /></div>
          <div className="col-md-4">
            <select className="form-select" value={form.role} onChange={e=>set("role",e.target.value)}>
              <option value="NORMAL_USER">NORMAL_USER</option>
              <option value="STORE_OWNER">STORE_OWNER</option>
              <option value="ADMIN">ADMIN</option>
            </select>
          </div>
          <div className="col-md-4">
            <button className="btn btn-success w-100">Create</button>
          </div>
        </form>
      </div>

      <div className="d-flex gap-2 mb-2">
        <input className="form-control" style={{maxWidth: 300}} placeholder="Search name/email/address" value={q} onChange={e=>setQ(e.target.value)} />
        <button className="btn btn-outline-secondary" onClick={load}>Search</button>
      </div>

      <div className="table-responsive">
        <table className="table table-sm table-striped">
          <thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Address</th></tr></thead>
          <tbody>
          {items.map(u=>(
            <tr key={u.Id}>
              <td>{u.Name}</td>
              <td>{u.Email}</td>
              <td>{u.Role}</td>
              <td>{u.Address}</td>
            </tr>
          ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
