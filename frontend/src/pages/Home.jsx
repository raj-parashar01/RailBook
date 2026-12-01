import SearchForm from "../components/SearchForm";
import { ShieldCheck, Zap, Ticket } from "lucide-react";

export default function Home() {
  return (
    <div>
      {/* Hero Section */}
      <section className="bg-linear-to-br from-railway-dark via-blue-900 to-slate-900 text-white py-20 px-6">
        <div className="max-w-5xl mx-auto text-center mb-10">
          <span className="bg-yellow-400/20 text-yellow-300 text-xs font-bold uppercase tracking-wider px-3 py-1 rounded-full">
            Fast • Atomic Seat Lock • Instant E-Ticket
          </span>
          <h1 className="text-4xl md:text-5xl font-extrabold mt-4 leading-tight">
            Book Your Next Train Journey <br />
            <span className="text-yellow-400">Without Hassle</span>
          </h1>
          <p className="text-slate-300 mt-4 max-w-2xl mx-auto">
            Search live trains, lock seats atomically with zero double-booking, and get instant PNR confirmation.
          </p>
        </div>

        <SearchForm />
      </section>

      {/* Highlights */}
      <section className="max-w-6xl mx-auto py-16 px-6 grid md:grid-cols-3 gap-8">
        <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-100">
          <Zap className="text-yellow-500 mb-3" size={28} />
          <h3 className="font-bold text-lg text-slate-900">Instant Seat Allocation</h3>
          <p className="text-slate-600 text-sm mt-2">
            Real-time seat availability across SL, 3A, 2A, and 1A classes with atomic concurrency protection.
          </p>
        </div>

        <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-100">
          <ShieldCheck className="text-blue-600 mb-3" size={28} />
          <h3 className="font-bold text-lg text-slate-900">Secure Payments</h3>
          <p className="text-slate-600 text-sm mt-2">
            Integrated Razorpay checkout with cryptographic signature verification for every transaction.
          </p>
        </div>

        <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-100">
          <Ticket className="text-emerald-600 mb-3" size={28} />
          <h3 className="font-bold text-lg text-slate-900">10-Digit PNR & Easy Cancel</h3>
          <p className="text-slate-600 text-sm mt-2">
            Track your booking anytime with your unique PNR or cancel tickets with instant seat release.
          </p>
        </div>
      </section>
    </div>
  );
}