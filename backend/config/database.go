package config

import (
	"context"
	"log"
	"os"
	"sync"
	"time"

	"go.mongodb.org/mongo-driver/bson"
	"go.mongodb.org/mongo-driver/mongo"
	"go.mongodb.org/mongo-driver/mongo/options"
)

var (
	DB       *mongo.Database
	initOnce sync.Once
)

func ConnectDB() *mongo.Database {
	initOnce.Do(func() {
		uri := os.Getenv("MONGO_URI")
		if uri == "" {
			log.Fatal("MONGO_URI environment variable is not set")
		}

		ctx, cancel := context.WithTimeout(
			context.Background(),
			10*time.Second,
		)
		defer cancel()

		clientOptions := options.Client().ApplyURI(uri)

		client, err := mongo.Connect(ctx, clientOptions)
		if err != nil {
			log.Fatal("MongoDB connection error:", err)
		}

		if err := client.Ping(ctx, nil); err != nil {
			log.Fatal("MongoDB ping failed:", err)
		}

		dbName := os.Getenv("DB_NAME")
		if dbName == "" {
			dbName = "railway_booking"
		}

		DB = client.Database(dbName)

		// Ensure email addresses are unique
		userIndex := mongo.IndexModel{
			Keys:    bson.D{{Key: "email", Value: 1}},
			Options: options.Index().SetUnique(true),
		}
		if _, err = DB.Collection("users").Indexes().CreateOne(ctx, userIndex); err != nil {
			log.Fatal("Could not create user email index:", err)
		}

		// Ensure train numbers are unique
		trainIndex := mongo.IndexModel{
			Keys:    bson.D{{Key: "train_number", Value: 1}},
			Options: options.Index().SetUnique(true),
		}
		if _, err = DB.Collection("trains").Indexes().CreateOne(ctx, trainIndex); err != nil {
			log.Fatal("Could not create train number index:", err)
		}

		log.Println("Connected to MongoDB Atlas")
		log.Println("Database unique indexes verified")
	})

	return DB
}