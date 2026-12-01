import { useEffect, useState } from "react";
import api from "../services/api";
import { Ticket, XCircle, Printer } from "lucide-react";

export default function MyBookings() {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchBookings = async () => {
    try {
      const res = await api.get("/bookings/my");
      setBookings(res.data.bookings || []);
    } catch (err) {
      console.error("Failed to fetch bookings", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBookings();
  }, []);

  const handleCancel = async (bookingId) => {
    if (!window.confirm("Are you sure you want to cancel this ticket?")) return;
    try {
      await api.post(`/bookings/${bookingId}/cancel`);
      fetchBookings();
    } catch (err) {
      alert(err.response?.data?.error || "Failed to cancel booking");
    }
  };

  const handlePrintTicket = (b) => {
    const printWindow = window.open("", "_blank", "width=800,height=650");
    if (!printWindow) {
      alert("Please allow pop-ups to print/download your E-Ticket.");
      return;
    }

    const passengerRows = (b.passengers || [])
      .map(
        (p, idx) => `
        <tr>
          <td style="padding:8px;border:1px solid #cbd5e1;">${idx + 1}</td>
          <td style="padding:8px;border:1px solid #cbd5e1;">${p.name}</td>
          <td style="padding:8px;border:1px solid #cbd5e1;">${p.age}</td>
          <td style="padding:8px;border:1px solid #cbd5e1;">${p.gender}</td>
          <td style="padding:8px;border:1px solid #cbd5e1;font-weight:bold;color:#1d4ed8;">${p.seat_number}</td>
        </tr>`
      )
      .join("");

    printWindow.document.write(`
      <html>
        <head>
          <title>RailBook E-Ticket - PNR ${b.pnr}</title>
          <style>
            body { font-family: Arial, sans-serif; padding: 30px; color: #0f172a; }
            .box { border: 2px solid #0f172a; border-radius: 10px; padding: 24px; max-width: 700px; margin: auto; }
            .header { display: flex; justify-content: space-between; align-items: center; border-bottom: 2px dashed #94a3b8; padding-bottom: 14px; }
            .badge { background: #dcfce7; color: #166534; padding: 4px 12px; border-radius: 20px; font-weight: bold; font-size: 12px; }
            table { width: 100%; border-collapse: collapse; margin-top: 16px; font-size: 14px; }
            th { background: #f1f5f9; padding: 8px; border: 1px solid #cbd5e1; text-align: left; }
          </style>
        </head>
        <body>
          <div class="box">
            <div class="header">
              <div>
                <h2 style="margin:0;">RailBook Electronic Reservation Slip</h2>
                <p style="margin:4px 0 0;color:#475569;font-size:13px;">PNR: <strong>${b.pnr}</strong></p>
              </div>
              <span class="badge">${b.booking_status}</span>
            </div>

            <div style="margin-top:16px;font-size:14px;line-height:1.8;">
              <div><strong>Train:</strong> #${b.train_number} - ${b.train_name}</div>
              <div><strong>Route:</strong> ${b.source} → ${b.destination}</div>
              <div><strong>Journey Date:</strong> ${b.journey_date} &nbsp;|&nbsp; <strong>Class:</strong> ${b.class_type}</div>
              <div><strong>Total Fare Paid:</strong> ₹${b.total_amount} (${b.payment_status})</div>
            </div>

            <table>
              <thead>
                <tr>
                  <th>#</th>
                  <th>Passenger Name</th>
                  <th>Age</th>
                  <th>Gender</th>
                  <th>Seat / Berth</th>
                </tr>
              </thead>
              <tbody>${passengerRows}</tbody>
            </table>

            <p style="margin-top:20px;font-size:12px;color:#64748b;">
              * Please carry a valid government photo ID during the journey. Generated via RailBook.
            </p>
          </div>
          <script>window.onload = function() { window.print(); };</script>
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  return (
    <div className="max-w-5xl mx-auto py-10 px-6">
      <h2 className="text-2xl font-bold text-slate-900 mb-6 flex items-center gap-2">
        <Ticket className="text-blue-600" /> My Booked Tickets
      </h2>

      {loading ? (
        <p className="text-slate-500">Loading your bookings...</p>
      ) : bookings.length === 0 ? (
        <div className="bg-white p-10 rounded-xl text-center border border-slate-200">
          <p className="text-slate-600">You haven&apos;t booked any tickets yet.</p>
        </div>
      ) : (
        <div className="space-y-5">
          {bookings.map((b) => (
            <div key={b.id} className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6">
              <div className="flex flex-wrap justify-between items-start gap-4 border-b pb-4">
                <div>
                  <div className="flex items-center gap-3">
                    <span className="bg-slate-900 text-yellow-400 font-mono text-sm font-bold px-3 py-1 rounded">
                      PNR: {b.pnr}
                    </span>
                    <span
                      className={`text-xs font-bold px-2.5 py-1 rounded-full ${
                        b.booking_status === "CONFIRMED"
                          ? "bg-emerald-100 text-emerald-800"
                          : b.booking_status === "CANCELLED"
                          ? "bg-red-100 text-red-700"
                          : "bg-amber-100 text-amber-800"
                      }`}
                    >
                      {b.booking_status}
                    </span>
                  </div>
                  <h3 className="text-xl font-bold text-slate-900 mt-2">
                    {b.train_name} (#{b.train_number})
                  </h3>
                  <p className="text-sm text-slate-600">
                    {b.source} → {b.destination} • Date: <strong>{b.journey_date}</strong> • Class:{" "}
                    <strong>{b.class_type}</strong>
                  </p>
                </div>

                <div className="text-right">
                  <p className="text-lg font-extrabold text-slate-900">₹{b.total_amount}</p>
                  <p className="text-xs text-slate-500">Payment: {b.payment_status}</p>

                  <div className="mt-3 flex flex-wrap justify-end gap-2">
                    {b.booking_status === "CONFIRMED" && (
                      <button
                        onClick={() => handlePrintTicket(b)}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 hover:bg-blue-50 border border-blue-200 px-3 py-1.5 rounded-lg transition"
                      >
                        <Printer size={14} /> E-Ticket / PDF
                      </button>
                    )}

                    {b.booking_status !== "CANCELLED" && (
                      <button
                        onClick={() => handleCancel(b.id)}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-red-600 hover:bg-red-50 border border-red-200 px-3 py-1.5 rounded-lg transition"
                      >
                        <XCircle size={14} /> Cancel Ticket
                      </button>
                    )}
                  </div>
                </div>
              </div>

              <div className="mt-4">
                <p className="text-xs font-bold uppercase text-slate-500 mb-2">Passengers & Seat Numbers</p>
                <div className="grid sm:grid-cols-3 gap-2">
                  {b.passengers?.map((p, idx) => (
                    <div key={idx} className="bg-slate-50 px-3 py-2 rounded-lg border text-sm flex justify-between">
                      <span>
                        {p.name} ({p.age}/{p.gender[0]})
                      </span>
                      <span className="font-bold text-blue-700">{p.seat_number}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}