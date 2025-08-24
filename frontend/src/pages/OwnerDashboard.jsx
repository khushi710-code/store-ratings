import { useEffect, useState } from "react";
import api from "../api";

export default function OwnerDashboard(){
  const [stores, setStores] = useState([]);
  const [raters, setRaters] = useState([]);
  const [active, setActive] = useState(null);

  useEffect(()=>{
    api.get("/owner/stores").then(res=>setStores(res.data.items));
  },[]);

  async function openRaters(id){
    setActive(id);
    const { data } = await api.get(`/owner/stores/${id}/raters`);
    setRaters(data.items);
  }

  return (
    <div className="container">
      <h3>My Stores</h3>
      <div className="row">
        <div className="col-md-6">
          {stores.map(s=>(
            <div className={`card p-3 mb-2 ${active===s.Id?'border-primary':''}`} key={s.Id}>
              <div className="d-flex justify-content-between align-items-center">
                <div>
                  <div className="fw-bold">{s.Name}</div>
                  <small className="text-muted">{s.Address}</small><br/>
                  <small>Avg: {s.AvgRating ?? 0} ({s.RatingsCount ?? 0})</small>
                </div>
                <button className="btn btn-outline-primary btn-sm" onClick={()=>openRaters(s.Id)}>
                  View raters
                </button>
              </div>
            </div>
          ))}
        </div>

        <div className="col-md-6">
          <h5>Raters</h5>
          {raters.length === 0 && <div className="text-muted">Select a store</div>}
          {raters.map(r=>(
            <div key={r.RatingId} className="card p-2 mb-2">
              <div className="d-flex justify-content-between">
                <div>
                  <div className="fw-bold">{r.Name}</div>
                  <small>{r.Email}</small>
                </div>
                <div className="badge bg-secondary">{r.Score}★</div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
