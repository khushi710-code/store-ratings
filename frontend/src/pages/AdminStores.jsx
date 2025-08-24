import { useEffect, useState } from "react";
import api from "../api";

export default function AdminStores(){
  const [items, setItems] = useState([]);
  const [q, setQ] = useState("");
  const [form, setForm] = useState({ name:"", address:"", ownerEmail:"" });
  const [msg, setMsg] = useState("");

  function set(k,v){ setForm(p=>({ ...p, [k]: v })) }

  async function load(){
    const { data } = await api.get("/admin/stores", { params: { search: q } });
    setItems(data.items || data);
  }
  useEffect(()=>{ load(); }, []);

  async function createStore(e){
    e.preventDefault();
    setMsg("");
    try{
      await api.post("/admin/stores", form);
      setMsg("Store created");
      setForm({ name:"", address:"", ownerEmail:"" });
      await load();
    }catch(err){
      setMsg(err?.response?.data?.message || "Failed");
    }
  }

  return (
    <div className="container">
      <h3 className="mb-3">Admin · Stores</h3>

      <div className="card p-3 mb-3" style={{maxWidth: 720}}>
        <h6 className="mb-2">Create store</h6>
        {msg && <div className="alert alert-info py-2">{msg}</div>}
        <form onSubmit={createStore} className="row g-2">
          <div className="col-md-4"><input className="form-control" placeholder="Store name" value={form.name} onChange={e=>set("name",e.target.value)} /></div>
          <div className="col-md-4"><input className="form-control" placeholder="Address" value={form.address} onChange={e=>set("address",e.target.value)} /></div>
          <div className="col-md-4"><input className="form-control" placeholder="Owner email" value={form.ownerEmail} onChange={e=>set("ownerEmail",e.target.value)} /></div>
          <div className="col-md-12"><button className="btn btn-success">Create</button></div>
        </form>
      </div>

      <div className="d-flex gap-2 mb-2">
        <input className="form-control" style={{maxWidth: 300}} placeholder="Search name/address" value={q} onChange={e=>setQ(e.target.value)} />
        <button className="btn btn-outline-secondary" onClick={load}>Search</button>
      </div>

      <div className="table-responsive">
        <table className="table table-sm table-striped">
          <thead><tr><th>Name</th><th>Address</th><th>Owner</th><th>Avg</th><th>Ratings</th></tr></thead>
          <tbody>
          {items.map(s=>(
            <tr key={s.Id}>
              <td>{s.Name}</td>
              <td>{s.Address}</td>
              <td>{s.OwnerEmail || s.OwnerName || "-"}</td>
              <td>{s.AvgRating ?? 0}</td>
              <td>{s.RatingsCount ?? 0}</td>
            </tr>
          ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
