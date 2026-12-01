package services

import (
	"context"
	"crypto/rand"
	"errors"
	"fmt"
	"math/big"
	"time"

	"railway-ticket-booking/config"
	"railway-ticket-booking/models"

	"go.mongodb.org/mongo-driver/bson"
	"go.mongodb.org/mongo-driver/bson/primitive"
	"go.mongodb.org/mongo-driver/mongo"
	"go.mongodb.org/mongo-driver/mongo/options"
)

func GeneratePNR() (string, error) {
	// 10-digit numeric PNR starting with non-zero digit
	n, err := rand.Int(rand.Reader, big.NewInt(9000000000))
	if err != nil {
		return "", err
	}
	return fmt.Sprintf("%d", n.Int64()+1000000000), nil
}

// ReserveSeatsAtomically decrements available_seats only if enough seats exist, preventing overbooking
func ReserveSeatsAtomically(ctx context.Context, trainID primitive.ObjectID, classType string, seatCount int) (*models.Train, float64, []string, error) {
	trainsCol := config.DB.Collection("trains")

	filter := bson.M{
		"_id": trainID,
		"classes": bson.M{
			"$elemMatch": bson.M{
				"class_type":      classType,
				"available_seats": bson.M{"$gte": seatCount},
			},
		},
	}

	update := bson.M{
		"$inc": bson.M{
			"classes.$.available_seats": -seatCount,
		},
		"$set": bson.M{
			"updated_at": time.Now(),
		},
	}

	opts := options.FindOneAndUpdate().SetReturnDocument(options.Before)
	var trainBefore models.Train
	err := trainsCol.FindOneAndUpdate(ctx, filter, update, opts).Decode(&trainBefore)
	if err != nil {
		if err == mongo.ErrNoDocuments {
			return nil, 0, nil, errors.New("insufficient seats available or invalid train/class")
		}
		return nil, 0, nil, err
	}

	var fare float64
	var startSeat int
	for _, cls := range trainBefore.Classes {
		if cls.ClassType == classType {
			fare = cls.Fare
			bookedBefore := cls.TotalSeats - cls.AvailableSeats
			startSeat = bookedBefore + 1
			break
		}
	}

	allocatedSeats := make([]string, seatCount)
	for i := 0; i < seatCount; i++ {
		allocatedSeats[i] = fmt.Sprintf("%s-%d", classType, startSeat+i)
	}

	return &trainBefore, fare * float64(seatCount), allocatedSeats, nil
}

// ReleaseSeats restores seats back to the train if payment fails or booking is cancelled
func ReleaseSeats(ctx context.Context, trainID primitive.ObjectID, classType string, seatCount int) error {
	filter := bson.M{
		"_id":                trainID,
		"classes.class_type": classType,
	}
	update := bson.M{
		"$inc": bson.M{
			"classes.$.available_seats": seatCount,
		},
		"$set": bson.M{
			"updated_at": time.Now(),
		},
	}
	_, err := config.DB.Collection("trains").UpdateOne(ctx, filter, update)
	return err
}