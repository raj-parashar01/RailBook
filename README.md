# 🚆 RailBook — Modern Railway Ticket Booking System

RailBook is a full-stack railway reservation web application built with **Go (Golang)**, **React**, **Tailwind CSS**, and **MongoDB**. It features secure JWT authentication, email-based OTP password recovery, atomic seat allocation, and **Razorpay** payment integration.

---

## ✨ Key Features

- **🔐 Secure Authentication & RBAC:**
  - User registration & login with `bcrypt` password hashing and JWT tokens.
  - Strict backend input validation (regex for names & 10-digit Indian mobile numbers), payload size limits (`MaxBytesReader`), HTTP security headers (`nosniff`, `DENY`), and server timeouts.
  - Role-Based Access Control (`user` vs `admin`).
- **📧 2-Step OTP Password Reset:**
  - Cryptographically generated 6-digit OTP sent via Gmail SMTP (`net/smtp`) with a 10-minute expiry.
- **🔍 Train Search & Seat Management:**
  - Search trains by source, destination, and date with class-wise availability (`SL`, `3A`, `2A`, `1A`).
  - Atomic seat deduction to prevent double-booking race conditions.
- **💳 Razorpay Payment Integration:**
  - Integrated Razorpay checkout in test mode with backend HMAC-SHA256 payment signature verification.
- **🎫 Booking Management:**
  - PNR generation, booking history view, and ticket cancellation with automatic seat restoration.

---

## 🛠️ Tech Stack

| Layer | Technology |
| :--- | :--- |
| **Backend** | Go (`net/http`), MongoDB Go Driver, `golang-jwt`, `bcrypt` |
| **Frontend** | React 18, Vite, React Router, Axios, Tailwind CSS |
| **Database** | MongoDB Atlas |
| **Payments** | Razorpay SDK (Test Mode) |
| **Email Service** | Go `net/smtp` (Gmail SMTP) |

---

## 📁 Project Structure

```text
Railway Management System/
├── backend/
│   ├── cmd/server/main.go       # Entry point, CORS, security headers & server config
│   ├── config/database.go       # MongoDB Atlas connection & indexes
│   ├── controllers/             # Auth, Train, Booking, Payment & User handlers
│   ├── middleware/              # JWT Auth & Admin-only guards
│   ├── models/                  # MongoDB BSON/JSON schemas
│   ├── routes/                  # API route definitions
│   └── utils/                   # JWT, password hashing & OTP email helpers
└── frontend/
    ├── src/
    │   ├── components/          # Navbar, SearchForm, TrainCard, etc.
    │   ├── context/             # AuthContext state management
    │   ├── pages/               # Home, Login, Register, ForgotPassword, Bookings
    │   └── services/            # Axios API client
    └── index.html