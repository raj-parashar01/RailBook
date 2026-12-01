package models

import (
	"time"

	"go.mongodb.org/mongo-driver/bson/primitive"
)

type Passenger struct {
	Name       string `bson:"name" json:"name"`
	Age        int    `bson:"age" json:"age"`
	Gender     string `bson:"gender" json:"gender"`           // "Male", "Female", "Other"
	SeatNumber string `bson:"seat_number" json:"seat_number"` // e.g., "S1-24"
}

type Booking struct {
	ID              primitive.ObjectID `bson:"_id,omitempty" json:"id"`
	PNR             string             `bson:"pnr" json:"pnr"`
	UserID          primitive.ObjectID `bson:"user_id" json:"user_id"`
	TrainID         primitive.ObjectID `bson:"train_id" json:"train_id"`
	TrainNumber     string             `bson:"train_number" json:"train_number"`
	TrainName       string             `bson:"train_name" json:"train_name"`
	Source          string             `bson:"source" json:"source"`
	Destination     string             `bson:"destination" json:"destination"`
	JourneyDate     string             `bson:"journey_date" json:"journey_date"` // "YYYY-MM-DD"
	ClassType       string             `bson:"class_type" json:"class_type"`     // "SL", "3A", "2A", "1A"
	Passengers      []Passenger        `bson:"passengers" json:"passengers"`
	TotalAmount     float64            `bson:"total_amount" json:"total_amount"`
	BookingStatus   string             `bson:"booking_status" json:"booking_status"`   // "PENDING_PAYMENT", "CONFIRMED", "CANCELLED"
	PaymentStatus   string             `bson:"payment_status" json:"payment_status"`   // "PENDING", "PAID", "REFUNDED"
	RazorpayOrderID string             `bson:"razorpay_order_id" json:"razorpay_order_id"`
	CreatedAt       time.Time          `bson:"created_at" json:"created_at"`
	UpdatedAt       time.Time          `bson:"updated_at" json:"updated_at"`
}