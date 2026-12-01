package controllers

import (
	"context"
	"crypto/rand"
	"encoding/json"
	"fmt"
	"math/big"
	"net/http"
	"net/mail"
	"net/smtp"
	"os"
	"regexp"
	"strings"
	"time"

	"railway-ticket-booking/config"
	"railway-ticket-booking/middleware"
	"railway-ticket-booking/models"
	"railway-ticket-booking/utils"

	"go.mongodb.org/mongo-driver/bson"
	"go.mongodb.org/mongo-driver/bson/primitive"
	"go.mongodb.org/mongo-driver/mongo"
)

type RegisterRequest struct {
	Name     string `json:"name"`
	Email    string `json:"email"`
	Phone    string `json:"phone"`
	Password string `json:"password"`
}

type LoginRequest struct {
	Email    string `json:"email"`
	Password string `json:"password"`
}

func sendJSON(w http.ResponseWriter, status int, data interface{}) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(status)
	json.NewEncoder(w).Encode(data)
}

func Register(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodPost {
		w.Header().Set("Allow", http.MethodPost)
		sendJSON(w, http.StatusMethodNotAllowed, map[string]string{
			"error": "Method not allowed",
		})
		return
	}

	var req RegisterRequest
	r.Body = http.MaxBytesReader(w, r.Body, 1<<20)
	decoder := json.NewDecoder(r.Body)

	if err := decoder.Decode(&req); err != nil {
		sendJSON(w, http.StatusBadRequest, map[string]string{
			"error": "Invalid request body",
		})
		return
	}

	req.Name = strings.TrimSpace(req.Name)
	req.Email = strings.ToLower(strings.TrimSpace(req.Email))
	req.Phone = strings.TrimSpace(req.Phone)

	if req.Name == "" || req.Email == "" || req.Phone == "" || req.Password == "" {
		sendJSON(w, http.StatusBadRequest, map[string]string{
			"error": "Name, email, phone and password are required",
		})
		return
	}

	// Name mein sirf letters aur space allow karein (numbers ya symbols nahi)
	nameRegex := regexp.MustCompile(`^[a-zA-Z\s]{2,50}$`)
	if !nameRegex.MatchString(req.Name) {
		sendJSON(w, http.StatusBadRequest, map[string]string{
			"error": "Name must contain only alphabets and spaces (2-50 characters)",
		})
		return
	}

	// Phone number mein strictly 10 digits allow karein (Indian mobile: 6-9 se shuru)
	phoneRegex := regexp.MustCompile(`^[6-9]\d{9}$`)
	if !phoneRegex.MatchString(req.Phone) {
		sendJSON(w, http.StatusBadRequest, map[string]string{
			"error": "Phone number must be a valid 10-digit mobile number",
		})
		return
	}

	parsedEmail, err := mail.ParseAddress(req.Email)
	if err != nil || parsedEmail.Address != req.Email {
		sendJSON(w, http.StatusBadRequest, map[string]string{
			"error": "Invalid email address",
		})
		return
	}

	if len(req.Password) < 8 || len(req.Password) > 72 {
		sendJSON(w, http.StatusBadRequest, map[string]string{
			"error": "Password must be between 8 and 72 characters",
		})
		return
	}

	if config.DB == nil {
		sendJSON(w, http.StatusInternalServerError, map[string]string{
			"error": "Database is not available",
		})
		return
	}

	ctx, cancel := context.WithTimeout(r.Context(), 10*time.Second)
	defer cancel()

	users := config.DB.Collection("users")

	var existingUser models.User
	err = users.FindOne(ctx, bson.M{
		"email": req.Email,
	}).Decode(&existingUser)

	if err == nil {
		sendJSON(w, http.StatusConflict, map[string]string{
			"error": "Email is already registered",
		})
		return
	}

	if err != mongo.ErrNoDocuments {
		sendJSON(w, http.StatusInternalServerError, map[string]string{
			"error": "Could not check existing user",
		})
		return
	}

	hashedPassword, err := utils.HashPassword(req.Password)
	if err != nil {
		sendJSON(w, http.StatusInternalServerError, map[string]string{
			"error": "Password processing failed",
		})
		return
	}

	now := time.Now()

	user := models.User{
		ID:         primitive.NewObjectID(),
		Name:       req.Name,
		Email:      req.Email,
		Password:   hashedPassword,
		Phone:      req.Phone,
		Role:       "user",
		IsVerified: false,
		CreatedAt:  now,
		UpdatedAt:  now,
	}

	token, err := utils.GenerateJWT(user.ID.Hex(), user.Role)
	if err != nil {
		sendJSON(w, http.StatusInternalServerError, map[string]string{
			"error": "Token generation failed",
		})
		return
	}

	_, err = users.InsertOne(ctx, user)
	if err != nil {
		if mongo.IsDuplicateKeyError(err) {
			sendJSON(w, http.StatusConflict, map[string]string{
				"error": "Email is already registered",
			})
			return
		}

		sendJSON(w, http.StatusInternalServerError, map[string]string{
			"error": "Could not register user",
		})
		return
	}

	sendJSON(w, http.StatusCreated, map[string]interface{}{
		"status":  "success",
		"message": "User registered successfully",
		"token":   token,
		"user":    user,
	})
}

func Login(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodPost {
		w.Header().Set("Allow", http.MethodPost)
		sendJSON(w, http.StatusMethodNotAllowed, map[string]string{
			"error": "Method not allowed",
		})
		return
	}

	var req LoginRequest
	r.Body = http.MaxBytesReader(w, r.Body, 1<<20)
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		sendJSON(w, http.StatusBadRequest, map[string]string{
			"error": "Invalid request body",
		})
		return
	}

	req.Email = strings.ToLower(strings.TrimSpace(req.Email))

	if req.Email == "" || req.Password == "" {
		sendJSON(w, http.StatusBadRequest, map[string]string{
			"error": "Email and password are required",
		})
		return
	}

	if config.DB == nil {
		sendJSON(w, http.StatusInternalServerError, map[string]string{
			"error": "Database is not available",
		})
		return
	}

	ctx, cancel := context.WithTimeout(r.Context(), 10*time.Second)
	defer cancel()

	users := config.DB.Collection("users")

	var user models.User
	err := users.FindOne(ctx, bson.M{"email": req.Email}).Decode(&user)
	if err != nil {
		if err == mongo.ErrNoDocuments {
			sendJSON(w, http.StatusUnauthorized, map[string]string{
				"error": "Invalid email or password",
			})
			return
		}
		sendJSON(w, http.StatusInternalServerError, map[string]string{
			"error": "Database query failed",
		})
		return
	}

	if !utils.CheckPassword(req.Password, user.Password) {
		sendJSON(w, http.StatusUnauthorized, map[string]string{
			"error": "Invalid email or password",
		})
		return
	}

	token, err := utils.GenerateJWT(user.ID.Hex(), user.Role)
	if err != nil {
		sendJSON(w, http.StatusInternalServerError, map[string]string{
			"error": "Token generation failed",
		})
		return
	}

	sendJSON(w, http.StatusOK, map[string]interface{}{
		"status":  "success",
		"message": "Login successful",
		"token":   token,
		"user":    user,
	})
}

func GetProfile(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodGet {
		w.Header().Set("Allow", http.MethodGet)
		sendJSON(w, http.StatusMethodNotAllowed, map[string]string{
			"error": "Method not allowed",
		})
		return
	}

	userIDStr, ok := r.Context().Value(middleware.UserIDKey).(string)
	if !ok || userIDStr == "" {
		sendJSON(w, http.StatusUnauthorized, map[string]string{
			"error": "Unauthorized user",
		})
		return
	}

	objID, err := primitive.ObjectIDFromHex(userIDStr)
	if err != nil {
		sendJSON(w, http.StatusBadRequest, map[string]string{
			"error": "Invalid user ID in token",
		})
		return
	}

	ctx, cancel := context.WithTimeout(r.Context(), 10*time.Second)
	defer cancel()

	var user models.User
	err = config.DB.Collection("users").FindOne(ctx, bson.M{"_id": objID}).Decode(&user)
	if err != nil {
		sendJSON(w, http.StatusNotFound, map[string]string{
			"error": "User not found",
		})
		return
	}

	sendJSON(w, http.StatusOK, map[string]interface{}{
		"status": "success",
		"user":   user,
	})
}

type ForgotPasswordRequest struct {
	Email       string `json:"email"`
	Phone       string `json:"phone"`
	NewPassword string `json:"new_password"`
}

func ResetPassword(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodPost {
		w.Header().Set("Allow", http.MethodPost)
		sendJSON(w, http.StatusMethodNotAllowed, map[string]string{"error": "Method not allowed"})
		return
	}

	var req ForgotPasswordRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		sendJSON(w, http.StatusBadRequest, map[string]string{"error": "Invalid request body"})
		return
	}

	req.Email = strings.ToLower(strings.TrimSpace(req.Email))
	req.Phone = strings.TrimSpace(req.Phone)

	if req.Email == "" || req.Phone == "" || req.NewPassword == "" {
		sendJSON(w, http.StatusBadRequest, map[string]string{"error": "Email, phone, and new password are required"})
		return
	}

	if len(req.NewPassword) < 8 || len(req.NewPassword) > 72 {
		sendJSON(w, http.StatusBadRequest, map[string]string{"error": "New password must be between 8 and 72 characters"})
		return
	}

	ctx, cancel := context.WithTimeout(r.Context(), 10*time.Second)
	defer cancel()

	users := config.DB.Collection("users")

	// Check karein ki Email aur Phone dono same user ke hain ya nahi
	var user models.User
	err := users.FindOne(ctx, bson.M{
		"email": req.Email,
		"phone": req.Phone,
	}).Decode(&user)

	if err != nil {
		sendJSON(w, http.StatusNotFound, map[string]string{
			"error": "No account found matching this email and phone number",
		})
		return
	}

	hashedPassword, err := utils.HashPassword(req.NewPassword)
	if err != nil {
		sendJSON(w, http.StatusInternalServerError, map[string]string{"error": "Failed to process new password"})
		return
	}

	_, err = users.UpdateOne(
		ctx,
		bson.M{"_id": user.ID},
		bson.M{"$set": bson.M{
			"password":   hashedPassword,
			"updated_at": time.Now(),
		}},
	)
	if err != nil {
		sendJSON(w, http.StatusInternalServerError, map[string]string{"error": "Could not update password"})
		return
	}

	sendJSON(w, http.StatusOK, map[string]string{
		"status":  "success",
		"message": "Password reset successfully! Please login with your new password.",
	})
}

type SendOTPRequest struct {
	Email string `json:"email"`
}

type VerifyResetRequest struct {
	Email       string `json:"email"`
	OTP         string `json:"otp"`
	NewPassword string `json:"new_password"`
}

func sendOTPEmail(to, otp string) error {
	host := os.Getenv("SMTP_HOST")
	port := os.Getenv("SMTP_PORT")
	username := os.Getenv("SMTP_USERNAME")
	password := os.Getenv("SMTP_PASSWORD")
	from := os.Getenv("SMTP_FROM")
	if host == "" || port == "" || username == "" || password == "" || from == "" {
		return fmt.Errorf("SMTP settings are not configured")
	}
	if address, err := mail.ParseAddress(to); err != nil || address.Address != to {
		return fmt.Errorf("invalid recipient email address")
	}
	if address, err := mail.ParseAddress(from); err != nil || address.Address != from {
		return fmt.Errorf("invalid sender email address")
	}

	message := []byte("To: " + to + "\r\n" +
		"From: " + from + "\r\n" +
		"Subject: Password reset OTP\r\n" +
		"MIME-Version: 1.0\r\n" +
		"Content-Type: text/plain; charset=UTF-8\r\n\r\n" +
		"Your password reset OTP is " + otp + ". It expires in 10 minutes.\r\n")
	auth := smtp.PlainAuth("", username, password, host)
	return smtp.SendMail(host+":"+port, auth, from, []string{to}, message)
}

func SendResetOTP(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodPost {
		w.Header().Set("Allow", http.MethodPost)
		sendJSON(w, http.StatusMethodNotAllowed, map[string]string{"error": "Method not allowed"})
		return
	}

	var req SendOTPRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		sendJSON(w, http.StatusBadRequest, map[string]string{"error": "Invalid request body"})
		return
	}

	req.Email = strings.ToLower(strings.TrimSpace(req.Email))
	if req.Email == "" {
		sendJSON(w, http.StatusBadRequest, map[string]string{"error": "Email is required"})
		return
	}

	ctx, cancel := context.WithTimeout(r.Context(), 10*time.Second)
	defer cancel()

	users := config.DB.Collection("users")
	var user models.User
	if err := users.FindOne(ctx, bson.M{"email": req.Email}).Decode(&user); err != nil {
		sendJSON(w, http.StatusNotFound, map[string]string{"error": "No account found with this email"})
		return
	}

	otpNumber, err := rand.Int(rand.Reader, big.NewInt(1000000))
	if err != nil {
		sendJSON(w, http.StatusInternalServerError, map[string]string{"error": "Failed to generate OTP"})
		return
	}
	otp := fmt.Sprintf("%06d", otpNumber.Int64())

	expiry := time.Now().Add(10 * time.Minute)
	_, err = users.UpdateOne(ctx, bson.M{"_id": user.ID}, bson.M{
		"$set": bson.M{
			"reset_otp":        otp,
			"reset_otp_expiry": expiry,
		},
	})
	if err != nil {
		sendJSON(w, http.StatusInternalServerError, map[string]string{"error": "Could not save OTP"})
		return
	}

	if err := sendOTPEmail(req.Email, otp); err != nil {
		sendJSON(w, http.StatusInternalServerError, map[string]string{"error": "Failed to send OTP email: " + err.Error()})
		return
	}

	sendJSON(w, http.StatusOK, map[string]string{
		"status":  "success",
		"message": "6-digit OTP sent to your email!",
	})
}

func VerifyOTPAndResetPassword(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodPost {
		w.Header().Set("Allow", http.MethodPost)
		sendJSON(w, http.StatusMethodNotAllowed, map[string]string{"error": "Method not allowed"})
		return
	}

	var req VerifyResetRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		sendJSON(w, http.StatusBadRequest, map[string]string{"error": "Invalid request body"})
		return
	}

	req.Email = strings.ToLower(strings.TrimSpace(req.Email))
	req.OTP = strings.TrimSpace(req.OTP)

	if req.Email == "" || req.OTP == "" || req.NewPassword == "" {
		sendJSON(w, http.StatusBadRequest, map[string]string{"error": "Email, OTP, and new password are required"})
		return
	}

	if len(req.NewPassword) < 8 || len(req.NewPassword) > 72 {
		sendJSON(w, http.StatusBadRequest, map[string]string{"error": "New password must be between 8 and 72 characters"})
		return
	}

	ctx, cancel := context.WithTimeout(r.Context(), 10*time.Second)
	defer cancel()

	users := config.DB.Collection("users")
	var userDoc bson.M
	if err := users.FindOne(ctx, bson.M{"email": req.Email}).Decode(&userDoc); err != nil {
		sendJSON(w, http.StatusNotFound, map[string]string{"error": "User not found"})
		return
	}

	savedOTP, _ := userDoc["reset_otp"].(string)
	if savedOTP == "" || savedOTP != req.OTP {
		sendJSON(w, http.StatusBadRequest, map[string]string{"error": "Invalid OTP"})
		return
	}

	if expiry, ok := userDoc["reset_otp_expiry"].(primitive.DateTime); ok {
		if time.Now().After(expiry.Time()) {
			sendJSON(w, http.StatusBadRequest, map[string]string{"error": "OTP has expired. Please request a new one."})
			return
		}
	}

	hashedPassword, err := utils.HashPassword(req.NewPassword)
	if err != nil {
		sendJSON(w, http.StatusInternalServerError, map[string]string{"error": "Password processing failed"})
		return
	}

	_, err = users.UpdateOne(ctx, bson.M{"email": req.Email}, bson.M{
		"$set": bson.M{
			"password":   hashedPassword,
			"updated_at": time.Now(),
		},
		"$unset": bson.M{
			"reset_otp":        "",
			"reset_otp_expiry": "",
		},
	})
	if err != nil {
		sendJSON(w, http.StatusInternalServerError, map[string]string{"error": "Failed to update password"})
		return
	}

	sendJSON(w, http.StatusOK, map[string]string{
		"status":  "success",
		"message": "Password reset successfully! Redirecting to login...",
	})
}
