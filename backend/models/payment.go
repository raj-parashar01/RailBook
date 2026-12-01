package models

import (
	"time"

	"go.mongodb.org/mongo-driver/bson/primitive"
)

type Payment struct {
	ID                primitive.ObjectID `bson:"_id,omitempty" json:"id"`
	BookingID         primitive.ObjectID `bson:"booking_id" json:"booking_id"`
	UserID            primitive.ObjectID `bson:"user_id" json:"user_id"`
	PNR               string             `bson:"pnr" json:"pnr"`
	Amount            float64            `bson:"amount" json:"amount"`
	Currency          string             `bson:"currency" json:"currency"`
	RazorpayOrderID   string             `bson:"razorpay_order_id" json:"razorpay_order_id"`
	RazorpayPaymentID string             `bson:"razorpay_payment_id" json:"razorpay_payment_id"`
	RazorpaySignature string             `bson:"razorpay_signature" json:"razorpay_signature"`
	Status            string             `bson:"status" json:"status"` // "CREATED", "SUCCESS", "FAILED"
	CreatedAt         time.Time          `bson:"created_at" json:"created_at"`
}