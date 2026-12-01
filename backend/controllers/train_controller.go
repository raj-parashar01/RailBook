package controllers

import (
	"context"
	"encoding/json"
	"net/http"
	"strings"
	"time"

	"railway-ticket-booking/config"
	"railway-ticket-booking/models"

	"go.mongodb.org/mongo-driver/bson"
	"go.mongodb.org/mongo-driver/bson/primitive"
	"go.mongodb.org/mongo-driver/mongo"
)

type CreateTrainRequest struct {
	TrainNumber   string             `json:"train_number"`
	TrainName     string             `json:"train_name"`
	Source        string             `json:"source"`
	Destination   string             `json:"destination"`
	DepartureTime string             `json:"departure_time"`
	ArrivalTime   string             `json:"arrival_time"`
	Duration      string             `json:"duration"`
	RunningDays   []string           `json:"running_days"`
	Classes       []models.SeatClass `json:"classes"`
}

// CreateTrain - Admin Only (POST /api/trains)
func CreateTrain(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodPost {
		w.Header().Set("Allow", http.MethodPost)
		sendJSON(w, http.StatusMethodNotAllowed, map[string]string{"error": "Method not allowed"})
		return
	}

	var req CreateTrainRequest
	r.Body = http.MaxBytesReader(w, r.Body, 1<<20)
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		sendJSON(w, http.StatusBadRequest, map[string]string{"error": "Invalid request body"})
		return
	}

	req.TrainNumber = strings.TrimSpace(req.TrainNumber)
	req.TrainName = strings.TrimSpace(req.TrainName)
	req.Source = strings.TrimSpace(req.Source)
	req.Destination = strings.TrimSpace(req.Destination)

	if req.TrainNumber == "" || req.TrainName == "" || req.Source == "" || req.Destination == "" {
		sendJSON(w, http.StatusBadRequest, map[string]string{"error": "Train number, name, source, and destination are required"})
		return
	}

	if strings.EqualFold(req.Source, req.Destination) {
		sendJSON(w, http.StatusBadRequest, map[string]string{"error": "Source and destination cannot be the same"})
		return
	}

	if len(req.Classes) == 0 {
		sendJSON(w, http.StatusBadRequest, map[string]string{"error": "At least one seat class is required"})
		return
	}

	for i := range req.Classes {
		req.Classes[i].ClassType = strings.ToUpper(strings.TrimSpace(req.Classes[i].ClassType))
		if req.Classes[i].TotalSeats <= 0 || req.Classes[i].Fare <= 0 {
			sendJSON(w, http.StatusBadRequest, map[string]string{"error": "Total seats and fare must be greater than 0"})
			return
		}
		if req.Classes[i].AvailableSeats == 0 {
			req.Classes[i].AvailableSeats = req.Classes[i].TotalSeats
		}
	}

	if len(req.RunningDays) == 0 {
		req.RunningDays = []string{"Daily"}
	}

	now := time.Now()
	train := models.Train{
		ID:            primitive.NewObjectID(),
		TrainNumber:   req.TrainNumber,
		TrainName:     req.TrainName,
		Source:        req.Source,
		Destination:   req.Destination,
		DepartureTime: req.DepartureTime,
		ArrivalTime:   req.ArrivalTime,
		Duration:      req.Duration,
		RunningDays:   req.RunningDays,
		Classes:       req.Classes,
		CreatedAt:     now,
		UpdatedAt:     now,
	}

	ctx, cancel := context.WithTimeout(r.Context(), 10*time.Second)
	defer cancel()

	_, err := config.DB.Collection("trains").InsertOne(ctx, train)
	if err != nil {
		if mongo.IsDuplicateKeyError(err) {
			sendJSON(w, http.StatusConflict, map[string]string{"error": "Train number already exists"})
			return
		}
		sendJSON(w, http.StatusInternalServerError, map[string]string{"error": "Failed to add train"})
		return
	}

	sendJSON(w, http.StatusCreated, map[string]interface{}{
		"status":  "success",
		"message": "Train added successfully",
		"train":   train,
	})
}

// SearchTrains - Public (GET /api/trains?from=...&to=...&date=YYYY-MM-DD)
func SearchTrains(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodGet {
		w.Header().Set("Allow", http.MethodGet)
		sendJSON(w, http.StatusMethodNotAllowed, map[string]string{"error": "Method not allowed"})
		return
	}

	from := strings.TrimSpace(r.URL.Query().Get("from"))
	to := strings.TrimSpace(r.URL.Query().Get("to"))
	dateStr := strings.TrimSpace(r.URL.Query().Get("date"))

	filter := bson.M{}

	if from != "" {
		filter["source"] = bson.M{"$regex": primitive.Regex{Pattern: from, Options: "i"}}
	}
	if to != "" {
		filter["destination"] = bson.M{"$regex": primitive.Regex{Pattern: to, Options: "i"}}
	}
	if dateStr != "" {
		parsedDate, err := time.Parse("2006-01-02", dateStr)
		if err != nil {
			sendJSON(w, http.StatusBadRequest, map[string]string{"error": "Invalid date format. Use YYYY-MM-DD"})
			return
		}
		dayShort := parsedDate.Weekday().String()[:3] // "Mon", "Tue", etc.
		filter["running_days"] = bson.M{"$in": []string{"Daily", dayShort}}
	}

	ctx, cancel := context.WithTimeout(r.Context(), 10*time.Second)
	defer cancel()

	cursor, err := config.DB.Collection("trains").Find(ctx, filter)
	if err != nil {
		sendJSON(w, http.StatusInternalServerError, map[string]string{"error": "Failed to fetch trains"})
		return
	}
	defer cursor.Close(ctx)

	trains := make([]models.Train, 0)
	if err := cursor.All(ctx, &trains); err != nil {
		sendJSON(w, http.StatusInternalServerError, map[string]string{"error": "Failed to decode trains"})
		return
	}

	sendJSON(w, http.StatusOK, map[string]interface{}{
		"status": "success",
		"count":  len(trains),
		"trains": trains,
	})
}

// GetTrainByID - Public (GET /api/trains/{id})
func GetTrainByID(w http.ResponseWriter, r *http.Request) {
	idStr := strings.TrimPrefix(r.URL.Path, "/api/trains/")
	objID, err := primitive.ObjectIDFromHex(idStr)
	if err != nil {
		sendJSON(w, http.StatusBadRequest, map[string]string{"error": "Invalid train ID"})
		return
	}

	ctx, cancel := context.WithTimeout(r.Context(), 10*time.Second)
	defer cancel()

	var train models.Train
	err = config.DB.Collection("trains").FindOne(ctx, bson.M{"_id": objID}).Decode(&train)
	if err != nil {
		if err == mongo.ErrNoDocuments {
			sendJSON(w, http.StatusNotFound, map[string]string{"error": "Train not found"})
			return
		}
		sendJSON(w, http.StatusInternalServerError, map[string]string{"error": "Failed to fetch train"})
		return
	}

	sendJSON(w, http.StatusOK, map[string]interface{}{
		"status": "success",
		"train":  train,
	})
}

// DeleteTrain - Admin Only (DELETE /api/trains/{id})
func DeleteTrain(w http.ResponseWriter, r *http.Request) {
	idStr := strings.TrimPrefix(r.URL.Path, "/api/trains/")
	objID, err := primitive.ObjectIDFromHex(idStr)
	if err != nil {
		sendJSON(w, http.StatusBadRequest, map[string]string{"error": "Invalid train ID"})
		return
	}

	ctx, cancel := context.WithTimeout(r.Context(), 10*time.Second)
	defer cancel()

	res, err := config.DB.Collection("trains").DeleteOne(ctx, bson.M{"_id": objID})
	if err != nil {
		sendJSON(w, http.StatusInternalServerError, map[string]string{"error": "Failed to delete train"})
		return
	}
	if res.DeletedCount == 0 {
		sendJSON(w, http.StatusNotFound, map[string]string{"error": "Train not found"})
		return
	}

	sendJSON(w, http.StatusOK, map[string]string{
		"status":  "success",
		"message": "Train deleted successfully",
	})
}