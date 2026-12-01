import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../services/api";

export default function ForgotPassword() {
  const [form, setForm] = useState({ email: "", phone: "", new_password: "" });
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (!/^[6-9]\d{9}$/.test(form.phone)) {
      setError("Please enter your registered 10-digit mobile number.");
      return;
    }

    if (form.new_password.length < 8) {
      setError("New password must be at least 8 characters.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await api.post("/auth/reset-password", form);
      setSuccess(res.data.message);
      setTimeout(() => navigate("/login"), 1500);
    } catch (err) {
      setError(err.response?.data?.error || "Password reset failed.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-md mx-auto my-14 bg-white p-8 rounded-2xl shadow-md border border-slate-100">
      <h2 className="text-2xl font-bold text-slate-900 text-center">Reset Password</h2>
      <p className="text-sm text-slate-500 text-center mt-1">
        Verify your registered email & mobile number
      </p>

      {error && (
        <div className="mt-4 p-3 bg-red-50 text-red-700 text-sm rounded-lg border border-red-200">
          {error}
        </div>
      )}

      {success && (
        <div className="mt-4 p-3 bg-green-50 text-green-700 text-sm rounded-lg border border-green-200">
          {success}
        </div>
      )}

      <form onSubmit={handleSubmit} className="mt-6 space-y-4">
        <div>
          <label className="block text-sm font-semibold text-slate-700 mb-1">Registered Email</label>
          <input
            type="email"
            required
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            placeholder="Enter your email"
            className="w-full border rounded-lg p-2.5 text-sm outline-none focus:border-blue-600"
          />
        </div>

        <div>
          <label className="block text-sm font-semibold text-slate-700 mb-1">Registered Phone</label>
          <input
            type="tel"
            required
            maxLength={10}
            value={form.phone}
            onChange={(e) => {
              const digits = e.target.value.replace(/\D/g, "").slice(0, 10);
              setForm({ ...form, phone: digits });
            }}
            placeholder="10-digit registered mobile"
            className="w-full border rounded-lg p-2.5 text-sm outline-none focus:border-blue-600"
          />
        </div>

        <div>
          <label className="block text-sm font-semibold text-slate-700 mb-1">New Password</label>
          <input
            type="password"
            required
            minLength={8}
            value={form.new_password}
            onChange={(e) => setForm({ ...form, new_password: e.target.value })}
            placeholder="Min 8 characters"
            className="w-full border rounded-lg p-2.5 text-sm outline-none focus:border-blue-600"
          />
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="w-full bg-yellow-400 hover:bg-yellow-500 text-slate-900 font-bold py-2.5 rounded-lg transition disabled:opacity-60"
        >
          {submitting ? "Updating Password..." : "Reset Password"}
        </button>
      </form>

      <p className="text-sm text-center text-slate-600 mt-6">
        Remembered your password?{" "}
        <Link to="/login" className="text-blue-600 font-semibold hover:underline">
          Back to Login
        </Link>
      </p>
    </div>
  );
}