package routes

import (
	"encoding/json"
	"net/http"
	"railway-ticket-booking/controllers"
	"railway-ticket-booking/middleware"
)

func RegisterTrainRoutes(mux *http.ServeMux) {
	// /api/trains -> GET (Search all/filtered trains), POST (Admin: Create train)
	mux.HandleFunc("/api/trains", func(w http.ResponseWriter, r *http.Request) {
		switch r.Method {
		case http.MethodGet:
			controllers.SearchTrains(w, r)
		case http.MethodPost:
			middleware.AuthMiddleware(middleware.AdminOnly(controllers.CreateTrain))(w, r)
		default:
			w.Header().Set("Content-Type", "application/json")
			w.WriteHeader(http.StatusMethodNotAllowed)
			json.NewEncoder(w).Encode(map[string]string{"error": "Method not allowed"})
		}
	})

	// /api/trains/{id} -> GET (Train details), DELETE (Admin: Delete train)
	mux.HandleFunc("/api/trains/", func(w http.ResponseWriter, r *http.Request) {
		switch r.Method {
		case http.MethodGet:
			controllers.GetTrainByID(w, r)
		case http.MethodDelete:
			middleware.AuthMiddleware(middleware.AdminOnly(controllers.DeleteTrain))(w, r)
		default:
			w.Header().Set("Content-Type", "application/json")
			w.WriteHeader(http.StatusMethodNotAllowed)
			json.NewEncoder(w).Encode(map[string]string{"error": "Method not allowed"})
		}
	})
}