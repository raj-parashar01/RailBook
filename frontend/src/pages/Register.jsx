import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function Register() {
  const [form, setForm] = useState({ name: "", email: "", phone: "", password: "" });
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const { register } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    const trimmedName = form.name.trim();
    if (!/^[a-zA-Z\s]{2,50}$/.test(trimmedName)) {
      setError("Name must contain only alphabets and spaces (2-50 characters).");
      return;
    }

    if (!/^[6-9]\d{9}$/.test(form.phone)) {
      setError("Please enter a valid 10-digit mobile number.");
      return;
    }

    if (form.password.length < 8) {
      setError("Password must be at least 8 characters long.");
      return;
    }

    setSubmitting(true);
    try {
      await register({ ...form, name: trimmedName });
      navigate("/");
    } catch (err) {
      setError(err.response?.data?.error || "Registration failed.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-md mx-auto my-14 bg-white p-8 rounded-2xl shadow-md border border-slate-100">
      <h2 className="text-2xl font-bold text-slate-900 text-center">Create Account</h2>
      <p className="text-sm text-slate-500 text-center mt-1">Register to book railway tickets online</p>

      {error && (
        <div className="mt-4 p-3 bg-red-50 text-red-700 text-sm rounded-lg border border-red-200">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="mt-6 space-y-4">
        <div>
          <label className="block text-sm font-semibold text-slate-700 mb-1">Full Name</label>
          <input
            type="text"
            required
            value={form.name}
            onChange={(e) => {
              const onlyLetters = e.target.value.replace(/[^a-zA-Z\s]/g, "");
              setForm({ ...form, name: onlyLetters });
            }}
            placeholder="Your full name (letters only)"
            className="w-full border rounded-lg p-2.5 text-sm outline-none focus:border-blue-600"
          />
        </div>

        <div>
          <label className="block text-sm font-semibold text-slate-700 mb-1">Email</label>
          <input
            type="email"
            required
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            placeholder="Your email address"
            className="w-full border rounded-lg p-2.5 text-sm outline-none focus:border-blue-600"
          />
        </div>

        <div>
          <label className="block text-sm font-semibold text-slate-700 mb-1">Phone Number</label>
          <input
            type="tel"
            required
            maxLength={10}
            value={form.phone}
            onChange={(e) => {
              const onlyDigits = e.target.value.replace(/\D/g, "").slice(0, 10);
              setForm({ ...form, phone: onlyDigits });
            }}
            placeholder="10-digit mobile number"
            className="w-full border rounded-lg p-2.5 text-sm outline-none focus:border-blue-600"
          />
        </div>

        <div>
          <label className="block text-sm font-semibold text-slate-700 mb-1">Password</label>
          <input
            type="password"
            required
            minLength={8}
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
            placeholder="Min 8 characters"
            className="w-full border rounded-lg p-2.5 text-sm outline-none focus:border-blue-600"
          />
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="w-full bg-yellow-400 hover:bg-yellow-500 text-slate-900 font-bold py-2.5 rounded-lg transition disabled:opacity-60"
        >
          {submitting ? "Creating account..." : "Register"}
        </button>
      </form>

      <p className="text-sm text-center text-slate-600 mt-6">
        Already have an account?{" "}
        <Link to="/login" className="text-blue-600 font-semibold hover:underline">
          Login
        </Link>
      </p>
    </div>
  );
}