import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Search, CalendarDays, MapPin, ArrowRight } from "lucide-react";

export default function SearchForm({ initialFrom = "", initialTo = "", initialDate = "" }) {
  const [from, setFrom] = useState(initialFrom);
  const [to, setTo] = useState(initialTo);
  const [date, setDate] = useState(initialDate);
  const navigate = useNavigate();

  const handleSearch = (e) => {
    e.preventDefault();
    if (from && to && from.trim().toLowerCase() === to.trim().toLowerCase()) {
      alert("Source and destination cannot be the same");
      return;
    }
    const params = new URLSearchParams();
    if (from.trim()) params.set("from", from.trim());
    if (to.trim()) params.set("to", to.trim());
    if (date) params.set("date", date);

    navigate(`/trains?${params.toString()}`);
  };

  return (
    <form
      onSubmit={handleSearch}
      className="max-w-5xl mx-auto bg-white text-slate-900 p-6 rounded-2xl shadow-xl border border-slate-100"
    >
      <div className="grid md:grid-cols-4 gap-4">
        <div>
          <label className="block mb-1.5 text-sm font-semibold text-slate-700">From</label>
          <div className="flex items-center border rounded-lg px-3 focus-within:border-blue-600">
            <MapPin size={18} className="text-blue-600 shrink-0" />
            <input
              value={from}
              onChange={(e) => setFrom(e.target.value)}
              placeholder="e.g., Pune"
              className="w-full p-2.5 outline-none text-sm"
            />
          </div>
        </div>

        <div>
          <label className="block mb-1.5 text-sm font-semibold text-slate-700">To</label>
          <div className="flex items-center border rounded-lg px-3 focus-within:border-blue-600">
            <MapPin size={18} className="text-blue-600 shrink-0" />
            <input
              value={to}
              onChange={(e) => setTo(e.target.value)}
              placeholder="e.g., Amravati"
              className="w-full p-2.5 outline-none text-sm"
            />
          </div>
        </div>

        <div>
          <label className="block mb-1.5 text-sm font-semibold text-slate-700">Journey Date</label>
          <div className="flex items-center border rounded-lg px-3 focus-within:border-blue-600">
            <CalendarDays size={18} className="text-blue-600 shrink-0" />
            <input
              type="date"
              min={new Date().toLocaleDateString("en-CA")}
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full p-2.5 outline-none text-sm"
            />
          </div>
        </div>

        <div className="flex items-end">
          <button
            type="submit"
            className="w-full bg-yellow-400 hover:bg-yellow-500 text-slate-900 p-3 rounded-lg font-bold flex justify-center items-center gap-2 transition"
          >
            <Search size={18} />
            Search Trains
            <ArrowRight size={18} />
          </button>
        </div>
      </div>
    </form>
  );
}