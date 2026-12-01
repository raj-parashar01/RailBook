package middleware

import (
	"encoding/json"
	"net/http"
)

// AdminOnly ensures that the authenticated user has the "admin" role
func AdminOnly(next http.HandlerFunc) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		role, ok := r.Context().Value("role").(string)
		if !ok || role != "admin" {
			w.Header().Set("Content-Type", "application/json")
			w.WriteHeader(http.StatusForbidden)
			json.NewEncoder(w).Encode(map[string]string{
				"error": "Access denied: Admin privileges required",
			})
			return
		}

		next(w, r)
	}
}