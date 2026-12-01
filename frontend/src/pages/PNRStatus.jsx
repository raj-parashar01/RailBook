import { useState } from "react";
import api from "../services/api";
import { Search, Ticket, CheckCircle2, XCircle, Clock } from "lucide-react";

export default function PNRStatus() {
  const [pnr, setPnr] = useState("");
  const [booking, setBooking] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleCheckPNR = async (e) => {
    e.preventDefault();
    const cleanPNR = pnr.trim();
    if (cleanPNR.length !== 10) {
      setError("Please enter a valid 10-digit PNR number.");
      return;
    }

    setLoading(true);
    setError("");
    setBooking(null);
    try {
      const res = await api.get(`/bookings/pnr/${cleanPNR}`);
      setBooking(res.data.booking);
    } catch (err) {
      setError(err.response?.data?.error || "PNR not found. Please check the number.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto py-12 px-6">
      <div className="bg-white p-8 rounded-2xl shadow-sm border border-slate-200 text-center">
        <div className="inline-flex p-3 bg-blue-50 text-blue-600 rounded-full mb-3">
          <Ticket size={28} />
        </div>
        <h2 className="text-2xl font-bold text-slate-900">Check PNR Status</h2>
        <p className="text-sm text-slate-500 mt-1">
          Enter your 10-digit PNR number to view live ticket status and coach/seat allocation
        </p>

        <form onSubmit={handleCheckPNR} className="mt-6 flex flex-col sm:flex-row gap-3 max-w-lg mx-auto">
          <input
            type="text"
            maxLength={10}
            value={pnr}
            onChange={(e) => setPnr(e.target.value.replace(/\D/g, ""))}
            placeholder="Enter 10-digit PNR (e.g. 4829104721)"
            className="flex-1 border rounded-xl px-4 py-3 text-center font-mono text-lg tracking-widest outline-none focus:border-blue-600"
          />
          <button
            type="submit"
            disabled={loading}
            className="bg-yellow-400 hover:bg-yellow-500 text-slate-900 font-bold px-6 py-3 rounded-xl flex items-center justify-center gap-2 transition disabled:opacity-60"
          >
            <Search size={18} />
            {loading ? "Checking..." : "Check Status"}
          </button>
        </form>

        {error && (
          <div className="mt-6 p-3 bg-red-50 text-red-700 text-sm rounded-lg border border-red-200">
            {error}
          </div>
        )}
      </div>

      {booking && (
        <div className="mt-6 bg-white rounded-2xl shadow-sm border border-slate-200 p-6">
          <div className="flex flex-wrap justify-between items-center border-b pb-4 gap-4">
            <div>
              <p className="text-xs text-slate-500 uppercase font-semibold">PNR Number</p>
              <p className="text-xl font-mono font-extrabold text-slate-900">{booking.pnr}</p>
            </div>

            <div className="flex items-center gap-2">
              {booking.booking_status === "CONFIRMED" ? (
                <span className="inline-flex items-center gap-1.5 bg-emerald-100 text-emerald-800 px-3 py-1.5 rounded-full text-xs font-bold">
                  <CheckCircle2 size={15} /> CONFIRMED
                </span>
              ) : booking.booking_status === "CANCELLED" ? (
                <span className="inline-flex items-center gap-1.5 bg-red-100 text-red-700 px-3 py-1.5 rounded-full text-xs font-bold">
                  <XCircle size={15} /> CANCELLED
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 bg-amber-100 text-amber-800 px-3 py-1.5 rounded-full text-xs font-bold">
                  <Clock size={15} /> {booking.booking_status}
                </span>
              )}
            </div>
          </div>

          <div className="grid sm:grid-cols-3 gap-4 py-4 border-b text-sm">
            <div>
              <p className="text-slate-500 text-xs">Train</p>
              <p className="font-bold text-slate-900">
                #{booking.train_number} - {booking.train_name}
              </p>
            </div>
            <div>
              <p className="text-slate-500 text-xs">Route</p>
              <p className="font-bold text-slate-900">
                {booking.source} → {booking.destination}
              </p>
            </div>
            <div>
              <p className="text-slate-500 text-xs">Journey Date & Class</p>
              <p className="font-bold text-slate-900">
                {booking.journey_date} ({booking.class_type})
              </p>
            </div>
          </div>

          <div className="mt-4">
            <p className="text-xs font-bold uppercase text-slate-500 mb-2">Passenger Status</p>
            <div className="space-y-2">
              {booking.passengers?.map((p, i) => (
                <div key={i} className="flex justify-between items-center bg-slate-50 px-4 py-2.5 rounded-lg border text-sm">
                  <span className="font-medium text-slate-800">
                    {i + 1}. {p.name} ({p.age} yrs, {p.gender})
                  </span>
                  <span className="font-mono font-bold text-blue-700">
                    {booking.booking_status === "CANCELLED" ? "CAN" : `CNF / ${p.seat_number}`}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}