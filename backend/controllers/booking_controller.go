package controllers

import (
	"context"
	"encoding/json"
	"net/http"
	"os"
	"strings"
	"time"

	"railway-ticket-booking/config"
	"railway-ticket-booking/middleware"
	"railway-ticket-booking/models"
	"railway-ticket-booking/services"

	"go.mongodb.org/mongo-driver/bson"
	"go.mongodb.org/mongo-driver/bson/primitive"
	"go.mongodb.org/mongo-driver/mongo"
	"go.mongodb.org/mongo-driver/mongo/options"
)

type InitiateBookingRequest struct {
	TrainID     string             `json:"train_id"`
	JourneyDate string             `json:"journey_date"`
	ClassType   string             `json:"class_type"`
	Passengers  []models.Passenger `json:"passengers"`
}

type VerifyPaymentRequest struct {
	BookingID         string `json:"booking_id"`
	RazorpayOrderID   string `json:"razorpay_order_id"`
	RazorpayPaymentID string `json:"razorpay_payment_id"`
	RazorpaySignature string `json:"razorpay_signature"`
}

// InitiateBooking - Protected (POST /api/bookings)
func InitiateBooking(w http.ResponseWriter, r *http.Request) {
	userIDStr, ok := r.Context().Value(middleware.UserIDKey).(string)
	if !ok {
		sendJSON(w, http.StatusUnauthorized, map[string]string{"error": "Unauthorized"})
		return
	}
	userObjID, err := primitive.ObjectIDFromHex(userIDStr)
	if err != nil {
		sendJSON(w, http.StatusBadRequest, map[string]string{"error": "Invalid user ID"})
		return
	}

	var req InitiateBookingRequest
	r.Body = http.MaxBytesReader(w, r.Body, 1<<20)
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		sendJSON(w, http.StatusBadRequest, map[string]string{"error": "Invalid request body"})
		return
	}

	trainObjID, err := primitive.ObjectIDFromHex(strings.TrimSpace(req.TrainID))
	if err != nil {
		sendJSON(w, http.StatusBadRequest, map[string]string{"error": "Invalid train_id"})
		return
	}

	req.ClassType = strings.ToUpper(strings.TrimSpace(req.ClassType))
	req.JourneyDate = strings.TrimSpace(req.JourneyDate)

	if req.JourneyDate == "" || req.ClassType == "" || len(req.Passengers) == 0 || len(req.Passengers) > 6 {
		sendJSON(w, http.StatusBadRequest, map[string]string{"error": "Valid journey_date, class_type, and 1-6 passengers are required"})
		return
	}

	for _, p := range req.Passengers {
		if strings.TrimSpace(p.Name) == "" || p.Age <= 0 || p.Age > 120 {
			sendJSON(w, http.StatusBadRequest, map[string]string{"error": "Each passenger must have a valid name and age"})
			return
		}
	}

	ctx, cancel := context.WithTimeout(r.Context(), 15*time.Second)
	defer cancel()

	// 1. Atomically reserve seats
	train, totalAmount, allocatedSeats, err := services.ReserveSeatsAtomically(ctx, trainObjID, req.ClassType, len(req.Passengers))
	if err != nil {
		sendJSON(w, http.StatusConflict, map[string]string{"error": err.Error()})
		return
	}

	for i := range req.Passengers {
		req.Passengers[i].SeatNumber = allocatedSeats[i]
	}

	pnr, err := services.GeneratePNR()
	if err != nil {
		_ = services.ReleaseSeats(ctx, trainObjID, req.ClassType, len(req.Passengers))
		sendJSON(w, http.StatusInternalServerError, map[string]string{"error": "Failed to generate PNR"})
		return
	}

	// 2. Create Razorpay Order
	rzpOrder, err := services.CreateRazorpayOrder(totalAmount, "pnr_"+pnr)
	if err != nil {
		_ = services.ReleaseSeats(ctx, trainObjID, req.ClassType, len(req.Passengers))
		sendJSON(w, http.StatusInternalServerError, map[string]string{"error": "Payment order creation failed: " + err.Error()})
		return
	}

	now := time.Now()
	booking := models.Booking{
		ID:              primitive.NewObjectID(),
		PNR:             pnr,
		UserID:          userObjID,
		TrainID:         trainObjID,
		TrainNumber:     train.TrainNumber,
		TrainName:       train.TrainName,
		Source:          train.Source,
		Destination:     train.Destination,
		JourneyDate:     req.JourneyDate,
		ClassType:       req.ClassType,
		Passengers:      req.Passengers,
		TotalAmount:     totalAmount,
		BookingStatus:   "PENDING_PAYMENT",
		PaymentStatus:   "PENDING",
		RazorpayOrderID: rzpOrder.ID,
		CreatedAt:       now,
		UpdatedAt:       now,
	}

	if _, err := config.DB.Collection("bookings").InsertOne(ctx, booking); err != nil {
		_ = services.ReleaseSeats(ctx, trainObjID, req.ClassType, len(req.Passengers))
		sendJSON(w, http.StatusInternalServerError, map[string]string{"error": "Failed to save booking"})
		return
	}

	sendJSON(w, http.StatusCreated, map[string]interface{}{
		"status":          "success",
		"message":         "Seats reserved. Complete payment to confirm booking.",
		"booking":         booking,
		"razorpay_order":  rzpOrder,
		"razorpay_key_id": os.Getenv("RAZORPAY_KEY_ID"),
	})
}

// VerifyPayment - Protected (POST /api/bookings/verify-payment)
func VerifyPayment(w http.ResponseWriter, r *http.Request) {
	userIDStr, ok := r.Context().Value(middleware.UserIDKey).(string)
	if !ok {
		sendJSON(w, http.StatusUnauthorized, map[string]string{"error": "Unauthorized"})
		return
	}
	userObjID, _ := primitive.ObjectIDFromHex(userIDStr)

	var req VerifyPaymentRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		sendJSON(w, http.StatusBadRequest, map[string]string{"error": "Invalid request body"})
		return
	}

	bookingObjID, err := primitive.ObjectIDFromHex(strings.TrimSpace(req.BookingID))
	if err != nil {
		sendJSON(w, http.StatusBadRequest, map[string]string{"error": "Invalid booking_id"})
		return
	}

	if err := services.VerifyRazorpaySignature(req.RazorpayOrderID, req.RazorpayPaymentID, req.RazorpaySignature); err != nil {
		sendJSON(w, http.StatusBadRequest, map[string]string{"error": err.Error()})
		return
	}

	ctx, cancel := context.WithTimeout(r.Context(), 10*time.Second)
	defer cancel()

	filter := bson.M{
		"_id":               bookingObjID,
		"user_id":           userObjID,
		"razorpay_order_id": req.RazorpayOrderID,
	}
	update := bson.M{
		"$set": bson.M{
			"booking_status": "CONFIRMED",
			"payment_status": "PAID",
			"updated_at":     time.Now(),
		},
	}

	opts := options.FindOneAndUpdate().SetReturnDocument(options.After)
	var updatedBooking models.Booking
	if err := config.DB.Collection("bookings").FindOneAndUpdate(ctx, filter, update, opts).Decode(&updatedBooking); err != nil {
		sendJSON(w, http.StatusNotFound, map[string]string{"error": "Booking not found or order mismatch"})
		return
	}

	payment := models.Payment{
		ID:                primitive.NewObjectID(),
		BookingID:         updatedBooking.ID,
		UserID:            userObjID,
		PNR:               updatedBooking.PNR,
		Amount:            updatedBooking.TotalAmount,
		Currency:          "INR",
		RazorpayOrderID:   req.RazorpayOrderID,
		RazorpayPaymentID: req.RazorpayPaymentID,
		RazorpaySignature: req.RazorpaySignature,
		Status:            "SUCCESS",
		CreatedAt:         time.Now(),
	}
	_, _ = config.DB.Collection("payments").InsertOne(ctx, payment)

	sendJSON(w, http.StatusOK, map[string]interface{}{
		"status":  "success",
		"message": "Payment verified and ticket confirmed!",
		"booking": updatedBooking,
	})
}

// GetMyBookings - Protected (GET /api/bookings/my)
func GetMyBookings(w http.ResponseWriter, r *http.Request) {
	userIDStr, ok := r.Context().Value(middleware.UserIDKey).(string)
	if !ok {
		sendJSON(w, http.StatusUnauthorized, map[string]string{"error": "Unauthorized"})
		return
	}
	userObjID, _ := primitive.ObjectIDFromHex(userIDStr)

	ctx, cancel := context.WithTimeout(r.Context(), 10*time.Second)
	defer cancel()

	opts := options.Find().SetSort(bson.D{{Key: "created_at", Value: -1}})
	cursor, err := config.DB.Collection("bookings").Find(ctx, bson.M{"user_id": userObjID}, opts)
	if err != nil {
		sendJSON(w, http.StatusInternalServerError, map[string]string{"error": "Failed to fetch bookings"})
		return
	}
	defer cursor.Close(ctx)

	bookings := make([]models.Booking, 0)
	if err := cursor.All(ctx, &bookings); err != nil {
		sendJSON(w, http.StatusInternalServerError, map[string]string{"error": "Failed to decode bookings"})
		return
	}

	sendJSON(w, http.StatusOK, map[string]interface{}{
		"status":   "success",
		"count":    len(bookings),
		"bookings": bookings,
	})
}

// GetBookingByPNR - Public (GET /api/bookings/pnr/{pnr})
func GetBookingByPNR(w http.ResponseWriter, r *http.Request) {
	pnr := strings.TrimSpace(strings.TrimPrefix(r.URL.Path, "/api/bookings/pnr/"))
	if pnr == "" {
		sendJSON(w, http.StatusBadRequest, map[string]string{"error": "PNR is required"})
		return
	}

	ctx, cancel := context.WithTimeout(r.Context(), 10*time.Second)
	defer cancel()

	var booking models.Booking
	err := config.DB.Collection("bookings").FindOne(ctx, bson.M{"pnr": pnr}).Decode(&booking)
	if err != nil {
		if err == mongo.ErrNoDocuments {
			sendJSON(w, http.StatusNotFound, map[string]string{"error": "No booking found with this PNR"})
			return
		}
		sendJSON(w, http.StatusInternalServerError, map[string]string{"error": "Database error"})
		return
	}

	sendJSON(w, http.StatusOK, map[string]interface{}{
		"status":  "success",
		"booking": booking,
	})
}

// CancelBooking - Protected (POST /api/bookings/{id}/cancel)
func CancelBooking(w http.ResponseWriter, r *http.Request) {
	userIDStr, ok := r.Context().Value(middleware.UserIDKey).(string)
	if !ok {
		sendJSON(w, http.StatusUnauthorized, map[string]string{"error": "Unauthorized"})
		return
	}
	userObjID, _ := primitive.ObjectIDFromHex(userIDStr)

	trimmed := strings.TrimPrefix(r.URL.Path, "/api/bookings/")
	idStr := strings.TrimSuffix(trimmed, "/cancel")
	bookingObjID, err := primitive.ObjectIDFromHex(idStr)
	if err != nil {
		sendJSON(w, http.StatusBadRequest, map[string]string{"error": "Invalid booking ID"})
		return
	}

	ctx, cancel := context.WithTimeout(r.Context(), 10*time.Second)
	defer cancel()

	var booking models.Booking
	err = config.DB.Collection("bookings").FindOne(ctx, bson.M{"_id": bookingObjID, "user_id": userObjID}).Decode(&booking)
	if err != nil {
		sendJSON(w, http.StatusNotFound, map[string]string{"error": "Booking not found"})
		return
	}

	if booking.BookingStatus == "CANCELLED" {
		sendJSON(w, http.StatusBadRequest, map[string]string{"error": "Booking is already cancelled"})
		return
	}

	refundStatus := booking.PaymentStatus
	if booking.PaymentStatus == "PAID" {
		refundStatus = "REFUNDED"
	}

	_, err = config.DB.Collection("bookings").UpdateOne(ctx, bson.M{"_id": bookingObjID}, bson.M{
		"$set": bson.M{
			"booking_status": "CANCELLED",
			"payment_status": refundStatus,
			"updated_at":     time.Now(),
		},
	})
	if err != nil {
		sendJSON(w, http.StatusInternalServerError, map[string]string{"error": "Failed to cancel booking"})
		return
	}

	// Release seats back to the train
	_ = services.ReleaseSeats(ctx, booking.TrainID, booking.ClassType, len(booking.Passengers))

	sendJSON(w, http.StatusOK, map[string]string{
		"status":  "success",
		"message": "Ticket cancelled and seats released successfully",
	})
}