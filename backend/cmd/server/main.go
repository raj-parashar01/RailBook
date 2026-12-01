package main

import (
	"encoding/json"
	"log"
	"net/http"
	"os"
	"time"

	"railway-ticket-booking/config"
	"railway-ticket-booking/routes"

	"github.com/joho/godotenv"
)

func healthHandler(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Content-Type", "application/json")

	json.NewEncoder(w).Encode(map[string]string{
		"status":  "success",
		"message": "Railway Booking API is running",
	})
}

func securityAndCorsMiddleware(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		frontendURL := os.Getenv("FRONTEND_URL")
		if frontendURL == "" {
			frontendURL = "http://localhost:5173"
		}

		// CORS Headers
		w.Header().Set("Access-Control-Allow-Origin", frontendURL)
		w.Header().Set("Access-Control-Allow-Methods", "GET, POST, PUT, PATCH, DELETE, OPTIONS")
		w.Header().Set("Access-Control-Allow-Headers", "Content-Type, Authorization")

		// Security Headers (Clickjacking aur MIME-sniffing rokne ke liye)
		w.Header().Set("X-Content-Type-Options", "nosniff")
		w.Header().Set("X-Frame-Options", "DENY")

		if r.Method == http.MethodOptions {
			w.WriteHeader(http.StatusNoContent)
			return
		}

		next.ServeHTTP(w, r)
	})
}

func main() {
	if err := godotenv.Load(); err != nil {
		log.Println(".env file not found; using system environment variables")
	}

	config.ConnectDB()

	port := os.Getenv("PORT")
	if port == "" {
		port = "8080"
	}

	mux := http.NewServeMux()

	mux.HandleFunc("/api/health", healthHandler)
	mux.HandleFunc("/favicon.ico", func(w http.ResponseWriter, r *http.Request) {
	w.WriteHeader(http.StatusNoContent) // 204 No Content - browser 404 nahi dikhayega
})

	// Application routes
	routes.RegisterAuthRoutes(mux)
	routes.RegisterTrainRoutes(mux)
	routes.RegisterBookingRoutes(mux)
	routes.RegisterUserRoutes(mux)

	server := &http.Server{
		Addr:         ":" + port,
		Handler:      securityAndCorsMiddleware(mux),
		ReadTimeout:  10 * time.Second,
		WriteTimeout: 15 * time.Second,
		IdleTimeout:  60 * time.Second,
	}

	log.Println("Server starting on port", port)

	if err := server.ListenAndServe(); err != nil {
		log.Fatal("Server failed:", err)
	}
}