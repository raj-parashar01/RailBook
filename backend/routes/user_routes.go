package routes

import (
	"encoding/json"
	"net/http"
	"railway-ticket-booking/controllers"
	"railway-ticket-booking/middleware"
)

func RegisterUserRoutes(mux *http.ServeMux) {
	mux.HandleFunc("/api/users/profile", middleware.AuthMiddleware(func(w http.ResponseWriter, r *http.Request) {
		switch r.Method {
		case http.MethodGet:
			controllers.GetUserProfile(w, r)
		case http.MethodPut:
			controllers.UpdateUserProfile(w, r)
		default:
			w.Header().Set("Content-Type", "application/json")
			w.WriteHeader(http.StatusMethodNotAllowed)
			json.NewEncoder(w).Encode(map[string]string{"error": "Method not allowed"})
		}
	}))
}