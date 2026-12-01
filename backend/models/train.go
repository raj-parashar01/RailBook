package models

import (
	"time"

	"go.mongodb.org/mongo-driver/bson/primitive"
)

type SeatClass struct {
	ClassType      string  `bson:"class_type" json:"class_type"`           // e.g., "SL", "3A", "2A", "1A"
	Fare           float64 `bson:"fare" json:"fare"`                       // Ticket price per seat
	TotalSeats     int     `bson:"total_seats" json:"total_seats"`         // Total capacity
	AvailableSeats int     `bson:"available_seats" json:"available_seats"` // Remaining seats
}

type Train struct {
	ID            primitive.ObjectID `bson:"_id,omitempty" json:"id"`
	TrainNumber   string             `bson:"train_number" json:"train_number"`
	TrainName     string             `bson:"train_name" json:"train_name"`
	Source        string             `bson:"source" json:"source"`
	Destination   string             `bson:"destination" json:"destination"`
	DepartureTime string             `bson:"departure_time" json:"departure_time"` // e.g., "06:30"
	ArrivalTime   string             `bson:"arrival_time" json:"arrival_time"`     // e.g., "14:45"
	Duration      string             `bson:"duration" json:"duration"`             // e.g., "08h 15m"
	RunningDays   []string           `bson:"running_days" json:"running_days"`     // e.g., ["Mon", "Wed", "Fri"] or ["Daily"]
	Classes       []SeatClass        `bson:"classes" json:"classes"`
	CreatedAt     time.Time          `bson:"created_at" json:"created_at"`
	UpdatedAt     time.Time          `bson:"updated_at" json:"updated_at"`
}