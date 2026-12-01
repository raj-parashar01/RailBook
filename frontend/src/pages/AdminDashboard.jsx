import { useEffect, useState } from "react";
import api from "../services/api";
import { PlusCircle, Trash2 } from "lucide-react";

export default function AdminDashboard() {
  const [trains, setTrains] = useState([]);
  const [form, setForm] = useState({
    train_number: "",
    train_name: "",
    source: "",
    destination: "",
    departure_time: "08:00",
    arrival_time: "16:00",
    duration: "08h 00m",
    sl_fare: 450,
    sl_seats: 72,
    ac3_fare: 1200,
    ac3_seats: 64,
    ac2_fare: 1750,
    ac2_seats: 48,
  });

  const loadTrains = async () => {
    try {
      const res = await api.get("/trains");
      setTrains(res.data.trains || []);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    loadTrains();
  }, []);

  const handleCreateTrain = async (e) => {
    e.preventDefault();
    try {
      await api.post("/trains", {
        train_number: form.train_number,
        train_name: form.train_name,
        source: form.source,
        destination: form.destination,
        departure_time: form.departure_time,
        arrival_time: form.arrival_time,
        duration: form.duration,
        running_days: ["Daily"],
        classes: [
          { class_type: "SL", fare: Number(form.sl_fare), total_seats: Number(form.sl_seats) },
          { class_type: "3A", fare: Number(form.ac3_fare), total_seats: Number(form.ac3_seats) },
          { class_type: "2A", fare: Number(form.ac2_fare), total_seats: Number(form.ac2_seats) },
        ],
      });
      alert("Train added successfully!");
      setForm({ ...form, train_number: "", train_name: "", source: "", destination: "" });
      loadTrains();
    } catch (err) {
      alert(err.response?.data?.error || "Failed to add train");
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this train?")) return;
    try {
      await api.delete(`/trains/${id}`);
      loadTrains();
    } catch (err) {
      alert("Failed to delete train");
    }
  };

  return (
    <div className="max-w-6xl mx-auto py-10 px-6 space-y-10">
      <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
        <h2 className="text-xl font-bold text-slate-900 mb-4 flex items-center gap-2">
          <PlusCircle className="text-blue-600" /> Add New Train
        </h2>

        <form onSubmit={handleCreateTrain} className="grid sm:grid-cols-4 gap-4">
          <input
            required
            placeholder="Train No (e.g. 12130)"
            value={form.train_number}
            onChange={(e) => setForm({ ...form, train_number: e.target.value })}
            className="border rounded-lg p-2.5 text-sm"
          />
          <input
            required
            placeholder="Train Name"
            value={form.train_name}
            onChange={(e) => setForm({ ...form, train_name: e.target.value })}
            className="border rounded-lg p-2.5 text-sm"
          />
          <input
            required
            placeholder="Source Station"
            value={form.source}
            onChange={(e) => setForm({ ...form, source: e.target.value })}
            className="border rounded-lg p-2.5 text-sm"
          />
          <input
            required
            placeholder="Destination Station"
            value={form.destination}
            onChange={(e) => setForm({ ...form, destination: e.target.value })}
            className="border rounded-lg p-2.5 text-sm"
          />
          <input
            placeholder="Departure (08:00)"
            value={form.departure_time}
            onChange={(e) => setForm({ ...form, departure_time: e.target.value })}
            className="border rounded-lg p-2.5 text-sm"
          />
          <input
            placeholder="Arrival (16:00)"
            value={form.arrival_time}
            onChange={(e) => setForm({ ...form, arrival_time: e.target.value })}
            className="border rounded-lg p-2.5 text-sm"
          />
          <input
            placeholder="Duration (08h 00m)"
            value={form.duration}
            onChange={(e) => setForm({ ...form, duration: e.target.value })}
            className="border rounded-lg p-2.5 text-sm"
          />
          <input
            type="number"
            placeholder="SL Fare (₹)"
            value={form.sl_fare}
            onChange={(e) => setForm({ ...form, sl_fare: e.target.value })}
            className="border rounded-lg p-2.5 text-sm"
          />
          <input
            type="number"
            placeholder="3A Fare (₹)"
            value={form.ac3_fare}
            onChange={(e) => setForm({ ...form, ac3_fare: e.target.value })}
            className="border rounded-lg p-2.5 text-sm"
          />
          <input
            type="number"
            placeholder="2A Fare (₹)"
            value={form.ac2_fare}
            onChange={(e) => setForm({ ...form, ac2_fare: e.target.value })}
            className="border rounded-lg p-2.5 text-sm"
          />

          <button
            type="submit"
            className="sm:col-span-2 bg-railway-dark hover:bg-blue-900 text-white font-bold py-2.5 rounded-lg transition"
          >
            Add Train
          </button>
        </form>
      </div>

      <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
        <h3 className="text-lg font-bold text-slate-900 mb-4">Manage Existing Trains ({trains.length})</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-100 text-slate-700">
              <tr>
                <th className="p-3">Train</th>
                <th className="p-3">Route</th>
                <th className="p-3">Timings</th>
                <th className="p-3">Action</th>
              </tr>
            </thead>
            <tbody>
              {trains.map((t) => (
                <tr key={t.id} className="border-b">
                  <td className="p-3 font-semibold">
                    #{t.train_number} - {t.train_name}
                  </td>
                  <td className="p-3">
                    {t.source} → {t.destination}
                  </td>
                  <td className="p-3">
                    {t.departure_time} - {t.arrival_time}
                  </td>
                  <td className="p-3">
                    <button
                      onClick={() => handleDelete(t.id)}
                      className="text-red-600 hover:bg-red-50 p-1.5 rounded"
                    >
                      <Trash2 size={16} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}