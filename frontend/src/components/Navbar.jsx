import { Link, useNavigate } from "react-router-dom";
import { TrainFront, LogOut, ShieldCheck, Ticket, User } from "lucide-react";
import { useAuth } from "../context/AuthContext";

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  return (
    <nav className="bg-railway-dark text-white px-6 py-4 shadow-md sticky top-0 z-50">
      <div className="max-w-7xl mx-auto flex justify-between items-center">
        <Link to="/" className="flex items-center gap-3">
          <TrainFront size={30} className="text-yellow-400" />
          <span className="text-2xl font-bold tracking-tight">RailBook</span>
        </Link>

        <div className="flex items-center gap-5 text-sm md:text-base">
          <Link to="/" className="hover:text-yellow-400 transition">
            Home
          </Link>
          <Link to="/trains" className="hover:text-yellow-400 transition">
            Trains
          </Link>

          {user ? (
            <>
              <Link
                to="/my-bookings"
                className="flex items-center gap-1 hover:text-yellow-400 transition"
              >
                <Ticket size={18} />
                My Bookings
              </Link>

              {user.role === "admin" && (
                <Link
                  to="/admin"
                  className="flex items-center gap-1 text-yellow-400 font-semibold hover:underline"
                >
                  <ShieldCheck size={18} />
                  Admin
                </Link>
              )}

              <div className="flex items-center gap-3 pl-3 border-l border-slate-700">
                <span className="hidden md:flex items-center gap-1 text-slate-300 text-sm">
                  <User size={16} />
                  {user.name}
                </span>
                <button
                  onClick={handleLogout}
                  className="flex items-center gap-1 bg-red-600 hover:bg-red-700 px-3 py-1.5 rounded-lg font-medium transition"
                >
                  <LogOut size={16} />
                  Logout
                </button>
              </div>
            </>
          ) : (
            <div className="flex items-center gap-3">
              <Link to="/login" className="hover:text-yellow-400 transition">
                Login
              </Link>
              <Link
                to="/register"
                className="bg-yellow-400 hover:bg-yellow-500 text-slate-900 px-4 py-2 rounded-lg font-semibold transition"
              >
                Register
              </Link>
              <Link to="/pnr" className="hover:text-yellow-400 transition">
               PNR Status
               </Link>
            </div>
          )}
        </div>
      </div>
    </nav>
  );
}