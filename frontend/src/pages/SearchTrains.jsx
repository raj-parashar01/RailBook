import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import api from "../services/api";
import SearchForm from "../components/SearchForm";
import TrainCard from "../components/TrainCard.jsx";

export default function SearchTrains() {
  const [searchParams] = useSearchParams();
  const [trains, setTrains] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const from = searchParams.get("from") || "";
  const to = searchParams.get("to") || "";
  const date = searchParams.get("date") || "";

  useEffect(() => {
    const fetchTrains = async () => {
      setLoading(true);
      setError("");
      try {
        const res = await api.get("/trains", { params: { from, to, date } });
        setTrains(res.data.trains || []);
      } catch (err) {
        setError(err.response?.data?.error || "Failed to load trains.");
      } finally {
        setLoading(false);
      }
    };
    fetchTrains();
  }, [from, to, date]);

  return (
    <div className="max-w-6xl mx-auto py-8 px-6">
      <SearchForm initialFrom={from} initialTo={to} initialDate={date} />

      <div className="mt-10">
        <h2 className="text-2xl font-bold text-slate-900 mb-4">
          {from && to ? `Trains from ${from} to ${to}` : "Available Trains"}
          <span className="text-sm font-normal text-slate-500 ml-2">({trains.length} found)</span>
        </h2>

        {loading ? (
          <p className="text-slate-500">Searching trains...</p>
        ) : error ? (
          <div className="p-4 bg-red-50 text-red-700 rounded-lg">{error}</div>
        ) : trains.length === 0 ? (
          <div className="bg-white p-10 rounded-xl text-center border border-slate-200">
            <p className="text-slate-600 font-medium">No trains found for this route/date.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {trains.map((train) => (
              <TrainCard key={train.id} train={train} journeyDate={date} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}