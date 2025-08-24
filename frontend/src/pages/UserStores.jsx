import { useEffect, useState } from "react";
import axios from "axios";

export default function UserStores({ token }) {
  const [stores, setStores] = useState([]);

  useEffect(() => {
    axios.get("http://localhost:3000/stores", {
      headers: token ? { Authorization: `Bearer ${token}` } : {}
    }).then(res => setStores(res.data.items));
  }, [token]);

  async function rate(storeId, score) {
    await axios.post("http://localhost:3000/ratings", { storeId, score }, {
      headers: { Authorization: `Bearer ${token}` }
    });
    // refresh
    const res = await axios.get("http://localhost:3000/stores", {
      headers: { Authorization: `Bearer ${token}` }
    });
    setStores(res.data.items);
  }

  return (
    <div className="container">
      <h2>Stores</h2>
      {stores.map(s => (
        <div key={s.Id} className="card mb-2 p-2">
          <h5>{s.Name}</h5>
          <p>{s.Address}</p>
          <p>Avg Rating: {s.AvgRating || 0} ({s.RatingsCount || 0} ratings)</p>
          {token && [1,2,3,4,5].map(n => (
            <button
              key={n}
              className={`btn btn-sm ${s.MyRating===n ? "btn-success" : "btn-outline-secondary"} me-1`}
              onClick={() => rate(s.Id, n)}
            >
              {n}⭐
            </button>
          ))}
        </div>
      ))}
    </div>
  )
}
