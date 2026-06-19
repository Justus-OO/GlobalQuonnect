package storage

import (
	"context"
	"fmt"
	"mime/multipart"
	"os"
	"path/filepath"

	"github.com/aws/aws-sdk-go-v2/aws"
	"github.com/aws/aws-sdk-go-v2/config"
	"github.com/aws/aws-sdk-go-v2/credentials"
	"github.com/aws/aws-sdk-go-v2/service/s3"
	"github.com/google/uuid"
)

var (
	s3Client    *s3.Client
	bucketName  string
	endpointURL string
)

// InitB2 initializes the Backblaze B2 client using S3 compatibility
func InitB2() error {
	keyID := os.Getenv("BACKBLAZE_KEY_ID")
	appKey := os.Getenv("BACKBLAZE_APP_KEY")
	region := os.Getenv("BACKBLAZE_REGION")
	endpointURL = os.Getenv("BACKBLAZE_ENDPOINT")
	bucketName = os.Getenv("BACKBLAZE_BUCKET")

	// Custom endpoint resolver for Backblaze B2
	customResolver := aws.EndpointResolverWithOptionsFunc(func(service, region string, options ...interface{}) (aws.Endpoint, error) {
		return aws.Endpoint{
			URL:           endpointURL,
			SigningRegion: region,
		}, nil
	})

	cfg, err := config.LoadDefaultConfig(context.TODO(),
		config.WithCredentialsProvider(credentials.NewStaticCredentialsProvider(keyID, appKey, "")),
		config.WithRegion(region),
		config.WithEndpointResolverWithOptions(customResolver),
	)
	if err != nil {
		return fmt.Errorf("unable to load SDK config: %v", err)
	}

	s3Client = s3.NewFromConfig(cfg)
	return nil
}

// UploadFile takes a Gin multipart file, uploads it to B2, and returns the public URL
func UploadFile(file *multipart.FileHeader, folderPath string) (string, error) {
	if s3Client == nil {
		return "", fmt.Errorf("storage client is not initialized")
	}

	src, err := file.Open()
	if err != nil {
		return "", err
	}
	defer src.Close()

	// Generate a unique filename: folderPath/uuid.ext
	ext := filepath.Ext(file.Filename)
	newFileName := fmt.Sprintf("%s/%s%s", folderPath, uuid.New().String(), ext)

	// Upload to Backblaze
	_, err = s3Client.PutObject(context.TODO(), &s3.PutObjectInput{
		Bucket: aws.String(bucketName),
		Key:    aws.String(newFileName),
		Body:   src,
	})
	if err != nil {
		return "", fmt.Errorf("failed to upload file to B2: %v", err)
	}

	// Construct and return the public URL (Path-style URL)
	publicURL := fmt.Sprintf("%s/%s/%s", endpointURL, bucketName, newFileName)
	return publicURL, nil
}
