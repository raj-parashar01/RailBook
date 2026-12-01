import { useEffect, useState } from "react";
import { useParams, useSearchParams, useNavigate } from "react-router-dom";
import api from "../services/api";
import { Plus, Trash2, CreditCard } from "lucide-react";

export default function Booking() {
  const { trainId } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const initialClass = searchParams.get("class") || "SL";
  const initialDate = searchParams.get("date") || new Date().toLocaleDateString("en-CA");

  const [train, setTrain] = useState(null);
  const [classType, setClassType] = useState(initialClass);
  const [journeyDate, setJourneyDate] = useState(initialDate);
  const [passengers, setPassengers] = useState([
    { name: "", age: "", gender: "Male", berth_preference: "No Preference" },
  ]);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const loadTrain = async () => {
      try {
        const res = await api.get(`/trains/${trainId}`);
        setTrain(res.data.train);
      } catch (err) {
        setError("Failed to load train details.");
      } finally {
        setLoading(false);
      }
    };
    loadTrain();
  }, [trainId]);

  // Class ke hisab se berth options (2A/1A mein Middle berth nahi hota)
  const getBerthOptions = (cls) => {
    if (cls === "2A" || cls === "1A") {
      return ["No Preference", "Lower", "Upper", "Side Lower", "Side Upper"];
    }
    return ["No Preference", "Lower", "Middle", "Upper", "Side Lower", "Side Upper"];
  };

  const addPassenger = () => {
    if (passengers.length < 6) {
      setPassengers([
        ...passengers,
        { name: "", age: "", gender: "Male", berth_preference: "No Preference" },
      ]);
    }
  };

  const removePassenger = (index) => {
    if (passengers.length > 1) {
      setPassengers(passengers.filter((_, i) => i !== index));
    }
  };

  const updatePassenger = (index, field, value) => {
    const updated = [...passengers];
    updated[index][field] = value;
    setPassengers(updated);
  };

  const selectedClassObj = train?.classes?.find((c) => c.class_type === classType);
  const totalFare = (selectedClassObj?.fare || 0) * passengers.length;

  const handleBookingAndPayment = async (e) => {
    e.preventDefault();
    setError("");
    setProcessing(true);

    try {
      const formattedPassengers = passengers.map((p) => ({
        name: p.name.trim(),
        age: Number(p.age),
        gender: p.gender,
        berth_preference: p.berth_preference,
      }));

      // Step 1: Reserve seats & create order
      const initRes = await api.post("/bookings", {
        train_id: trainId,
        journey_date: journeyDate,
        class_type: classType,
        passengers: formattedPassengers,
      });

      const { booking, razorpay_order, razorpay_key_id } = initRes.data;

      // Step 2: If Razorpay SDK is loaded and real test key is set, open Razorpay Checkout
      if (window.Razorpay && razorpay_key_id && razorpay_key_id !== "your_test_key_id") {
        const options = {
          key: razorpay_key_id,
          amount: razorpay_order.amount,
          currency: "INR",
          name: "RailBook",
          description: `PNR: ${booking.pnr}`,
          order_id: razorpay_order.id,
          handler: async function (response) {
            await api.post("/bookings/verify-payment", {
              booking_id: booking.id,
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
            });
            alert(`Ticket Confirmed! PNR: ${booking.pnr}`);
            navigate("/my-bookings");
          },
        };
        const rzp = new window.Razorpay(options);
        rzp.open();
        setProcessing(false);
        return;
      }

      // Step 3: Local Test Mode Payment Verification
      await api.post("/bookings/verify-payment", {
        booking_id: booking.id,
        razorpay_order_id: razorpay_order.id,
        razorpay_payment_id: `pay_test_${Date.now()}`,
        razorpay_signature: "test_valid_signature",
      });

      alert(`Ticket Confirmed! PNR: ${booking.pnr}`);
      navigate("/my-bookings");
    } catch (err) {
      setError(err.response?.data?.error || "Booking failed. Please try again.");
    } finally {
      setProcessing(false);
    }
  };

  if (loading) return <div className="p-10 text-center">Loading train details...</div>;
  if (!train) return <div className="p-10 text-center text-red-600">{error || "Train not found"}</div>;

  return (
    <div className="max-w-4xl mx-auto py-10 px-6">
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 mb-6">
        <div className="flex flex-wrap justify-between items-center gap-4">
          <div>
            <span className="text-xs font-bold bg-blue-100 text-blue-800 px-2.5 py-1 rounded">
              #{train.train_number}
            </span>
            <h2 className="text-2xl font-bold text-slate-900 mt-1">{train.train_name}</h2>
            <p className="text-sm text-slate-600">
              {train.source} ({train.departure_time}) → {train.destination} ({train.arrival_time})
            </p>
          </div>

          <div className="flex gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Journey Date</label>
              <input
                type="date"
                min={new Date().toLocaleDateString("en-CA")}
                value={journeyDate}
                onChange={(e) => setJourneyDate(e.target.value)}
                className="border rounded-lg px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Class</label>
              <select
                value={classType}
                onChange={(e) => setClassType(e.target.value)}
                className="border rounded-lg px-3 py-2 text-sm font-semibold"
              >
                {train.classes?.map((c) => (
                  <option key={c.class_type} value={c.class_type}>
                    {c.class_type} (₹{c.fare} | AVL {c.available_seats})
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>
      </div>

      {error && (
        <div className="mb-4 p-3 bg-red-50 text-red-700 rounded-lg border border-red-200 text-sm">
          {error}
        </div>
      )}

      <form onSubmit={handleBookingAndPayment} className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-lg font-bold text-slate-900">Passenger Details (Max 6)</h3>
          {passengers.length < 6 && (
            <button
              type="button"
              onClick={addPassenger}
              className="flex items-center gap-1 text-sm bg-blue-50 text-blue-700 hover:bg-blue-100 px-3 py-1.5 rounded-lg font-semibold"
            >
              <Plus size={16} /> Add Passenger
            </button>
          )}
        </div>

        <div className="space-y-4">
          {passengers.map((p, idx) => (
            <div key={idx} className="grid sm:grid-cols-12 gap-3 p-4 bg-slate-50 rounded-xl border border-slate-200">
              <div className="sm:col-span-4">
                <input
                  type="text"
                  required
                  placeholder={`Passenger ${idx + 1} Full Name`}
                  value={p.name}
                  onChange={(e) => updatePassenger(idx, "name", e.target.value)}
                  className="w-full border bg-white rounded-lg p-2.5 text-sm outline-none focus:border-blue-600"
                />
              </div>
              <div className="sm:col-span-2">
                <input
                  type="number"
                  required
                  min={1}
                  max={120}
                  placeholder="Age"
                  value={p.age}
                  onChange={(e) => updatePassenger(idx, "age", e.target.value)}
                  className="w-full border bg-white rounded-lg p-2.5 text-sm outline-none focus:border-blue-600"
                />
              </div>
              <div className="sm:col-span-2">
                <select
                  value={p.gender}
                  onChange={(e) => updatePassenger(idx, "gender", e.target.value)}
                  className="w-full border bg-white rounded-lg p-2.5 text-sm outline-none focus:border-blue-600"
                >
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                  <option value="Other">Other</option>
                </select>
              </div>
              <div className="sm:col-span-3">
                <select
                  value={p.berth_preference}
                  onChange={(e) => updatePassenger(idx, "berth_preference", e.target.value)}
                  className="w-full border bg-white rounded-lg p-2.5 text-sm outline-none focus:border-blue-600"
                >
                  {getBerthOptions(classType).map((berth) => (
                    <option key={berth} value={berth}>
                      {berth}
                    </option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-1 flex items-center justify-center">
                {passengers.length > 1 && (
                  <button
                    type="button"
                    onClick={() => removePassenger(idx)}
                    className="text-red-500 hover:text-red-700 p-1"
                  >
                    <Trash2 size={18} />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>

        <div className="mt-6 pt-6 border-t flex flex-col sm:flex-row justify-between items-center gap-4">
          <div>
            <p className="text-sm text-slate-500">Total Payable Amount</p>
            <p className="text-3xl font-extrabold text-slate-900">₹{totalFare}</p>
          </div>

          <button
            type="submit"
            disabled={processing}
            className="w-full sm:w-auto bg-yellow-400 hover:bg-yellow-500 text-slate-900 px-8 py-3.5 rounded-xl font-bold flex items-center justify-center gap-2 transition disabled:opacity-60"
          >
            <CreditCard size={20} />
            {processing ? "Processing Booking..." : `Pay ₹${totalFare} & Confirm`}
          </button>
        </div>
      </form>
    </div>
  );
}