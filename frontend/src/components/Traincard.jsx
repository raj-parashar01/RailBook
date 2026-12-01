import { useNavigate } from "react-router-dom";
import { Clock, ArrowRight } from "lucide-react";

export default function TrainCard({ train, journeyDate }) {
  const navigate = useNavigate();

  const handleSelectClass = (classType) => {
    const selectedDate = journeyDate || new Date().toLocaleDateString("en-CA");
    navigate(`/book/${train.id}?class=${classType}&date=${selectedDate}`);
  };

  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 hover:shadow-md transition">
      <div className="flex flex-col md:flex-row md:items-center justify-between border-b pb-4 gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="bg-blue-100 text-blue-800 text-xs font-bold px-2.5 py-1 rounded">
              #{train.train_number}
            </span>
            <h3 className="text-xl font-bold text-slate-900">{train.train_name}</h3>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Runs on: {train.running_days?.join(", ") || "Daily"}
          </p>
        </div>

        <div className="flex items-center gap-6 text-center">
          <div>
            <p className="text-lg font-bold text-slate-900">{train.departure_time || "08:00"}</p>
            <p className="text-sm font-medium text-slate-600">{train.source}</p>
          </div>

          <div className="flex flex-col items-center text-slate-400">
            <span className="text-xs flex items-center gap-1">
              <Clock size={12} /> {train.duration || "—"}
            </span>
            <div className="flex items-center gap-1 my-1">
              <div className="w-12 h-px bg-slate-300"></div>
              <ArrowRight size={14} />
            </div>
          </div>

          <div>
            <p className="text-lg font-bold text-slate-900">{train.arrival_time || "18:00"}</p>
            <p className="text-sm font-medium text-slate-600">{train.destination}</p>
          </div>
        </div>
      </div>

      {/* Seat Classes */}
      <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-3">
        {train.classes?.map((cls) => {
          const isAvailable = cls.available_seats > 0;
          return (
            <button
              key={cls.class_type}
              disabled={!isAvailable}
              onClick={() => handleSelectClass(cls.class_type)}
              className={`p-3 rounded-lg border text-left transition ${
                isAvailable
                  ? "border-slate-200 hover:border-blue-600 hover:bg-blue-50/50 cursor-pointer"
                  : "border-slate-100 bg-slate-50 opacity-60 cursor-not-allowed"
              }`}
            >
              <div className="flex justify-between items-center">
                <span className="font-bold text-slate-900">{cls.class_type}</span>
                <span className="font-bold text-blue-700">₹{cls.fare}</span>
              </div>
              <p
                className={`text-xs mt-1 font-semibold ${
                  isAvailable ? "text-emerald-600" : "text-red-500"
                }`}
              >
                {isAvailable ? `AVL ${cls.available_seats}` : "WL / Full"}
              </p>
            </button>
          );
        })}
      </div>
    </div>
  );
}