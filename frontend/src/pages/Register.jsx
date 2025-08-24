import { useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api";

export default function Register() {
  const [form, setForm] = useState({ name:"", email:"", address:"", password:"" });
  const [msg, setMsg] = useState("");
  const nav = useNavigate();

  function set(k,v){ setForm(p=>({...p,[k]:v})) }

  async function submit(e){
    e.preventDefault();
    try{
      await api.post("/auth/register", form);
      setMsg("Registered! Please login."); // keep simple
      setTimeout(()=>nav("/login"), 700);
    }catch(err){
      setMsg(err?.response?.data?.message || "Registration failed");
    }
  }

  return (
    <div className="container" style={{maxWidth: 520}}>
      <h3 className="mb-3">Register</h3>
      {msg && <div className="alert alert-info">{msg}</div>}
      <form onSubmit={submit}>
        <input className="form-control mb-2" placeholder="Name"
               value={form.name} onChange={e=>set("name",e.target.value)} />
        <input className="form-control mb-2" placeholder="Email"
               value={form.email} onChange={e=>set("email",e.target.value)} />
        <input className="form-control mb-2" placeholder="Address"
               value={form.address} onChange={e=>set("address",e.target.value)} />
        <input className="form-control mb-3" type="password" placeholder="Password"
               value={form.password} onChange={e=>set("password",e.target.value)} />
        <button className="btn btn-success w-100">Create account</button>
      </form>
    </div>
  );
}
