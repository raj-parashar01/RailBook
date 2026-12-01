package services

import (
	"bytes"
	"crypto/hmac"
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"errors"
	"fmt"
	"net/http"
	"os"
	"time"
)

type RazorpayOrderResponse struct {
	ID       string `json:"id"`
	Amount   int    `json:"amount"`
	Currency string `json:"currency"`
	Receipt  string `json:"receipt"`
	Status   string `json:"status"`
}

func CreateRazorpayOrder(amountINR float64, receipt string) (*RazorpayOrderResponse, error) {
	keyID := os.Getenv("RAZORPAY_KEY_ID")
	keySecret := os.Getenv("RAZORPAY_KEY_SECRET")
	amountPaise := int(amountINR * 100)

	// If real Razorpay test keys are not configured yet, return a mock order for local testing
	if keyID == "" || keySecret == "" || keyID == "your_test_key_id" {
		return &RazorpayOrderResponse{
			ID:       fmt.Sprintf("order_test_%d", time.Now().UnixNano()/1e6),
			Amount:   amountPaise,
			Currency: "INR",
			Receipt:  receipt,
			Status:   "created",
		}, nil
	}

	payload := map[string]interface{}{
		"amount":   amountPaise,
		"currency": "INR",
		"receipt":  receipt,
	}
	bodyBytes, _ := json.Marshal(payload)

	req, err := http.NewRequest(http.MethodPost, "https://api.razorpay.com/v1/orders", bytes.NewBuffer(bodyBytes))
	if err != nil {
		return nil, err
	}
	req.SetBasicAuth(keyID, keySecret)
	req.Header.Set("Content-Type", "application/json")

	client := &http.Client{Timeout: 10 * time.Second}
	resp, err := client.Do(req)
	if err != nil {
		return nil, err
	}
	defer resp.Body.Close()

	if resp.StatusCode != http.StatusOK && resp.StatusCode != http.StatusCreated {
		return nil, fmt.Errorf("razorpay order creation failed with status: %d", resp.StatusCode)
	}

	var orderResp RazorpayOrderResponse
	if err := json.NewDecoder(resp.Body).Decode(&orderResp); err != nil {
		return nil, err
	}

	return &orderResp, nil
}

func VerifyRazorpaySignature(orderID, paymentID, signature string) error {
	keySecret := os.Getenv("RAZORPAY_KEY_SECRET")

	// Allow local mock verification if test keys are still placeholders
	if keySecret == "" || keySecret == "your_test_key_secret" {
		if signature == "test_valid_signature" {
			return nil
		}
		return errors.New("invalid test signature (use 'test_valid_signature' when Razorpay keys are placeholders)")
	}

	data := orderID + "|" + paymentID
	h := hmac.New(sha256.New, []byte(keySecret))
	h.Write([]byte(data))
	expectedSignature := hex.EncodeToString(h.Sum(nil))

	if !hmac.Equal([]byte(expectedSignature), []byte(signature)) {
		return errors.New("payment signature verification failed")
	}

	return nil
}