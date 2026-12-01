package routes

import (
	"net/http"
	"railway-ticket-booking/controllers"
	"railway-ticket-booking/middleware"
)

func RegisterAuthRoutes(mux *http.ServeMux) {
	mux.HandleFunc("/api/auth/register", controllers.Register)
	mux.HandleFunc("/api/auth/login", controllers.Login)
	mux.HandleFunc("/api/auth/profile", middleware.AuthMiddleware(controllers.GetProfile))
	mux.HandleFunc("/api/auth/send-otp", controllers.SendResetOTP)
	mux.HandleFunc("/api/auth/reset-password", controllers.VerifyOTPAndResetPassword)
}
