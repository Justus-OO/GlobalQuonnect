package storage

import (
	"context"
	"fmt"
	"mime/multipart"
	"net/http"
	"path/filepath"
	"time" // Added for presigned URL expiration

	"global-konnect-api/config" // Your custom DB config package

	"github.com/aws/aws-sdk-go-v2/aws"
	awsConfig "github.com/aws/aws-sdk-go-v2/config" // ALIASED to prevent conflict with your 'config' package
	"github.com/aws/aws-sdk-go-v2/credentials"
	"github.com/aws/aws-sdk-go-v2/service/s3"
	"github.com/google/uuid"
)

var (
	s3Client      *s3.Client
	presignClient *s3.PresignClient // Added to handle private bucket signatures
	bucketName    string
	endpointURL   string
)

func InitB2() error {
	keyID := config.Get("BACKBLAZE_KEY_ID", "")
	appKey := config.Get("BACKBLAZE_APP_KEY", "")
	region := config.Get("BACKBLAZE_REGION", "")
	endpointURL = config.Get("BACKBLAZE_ENDPOINT", "")
	bucketName = config.Get("BACKBLAZE_BUCKET", "")

	if keyID == "" || appKey == "" || endpointURL == "" || bucketName == "" {
		return fmt.Errorf("missing Backblaze B2 configuration in database system_configs")
	}

	customResolver := aws.EndpointResolverWithOptionsFunc(func(service, reg string, options ...interface{}) (aws.Endpoint, error) {
		return aws.Endpoint{
			URL:           endpointURL,
			SigningRegion: reg,
		}, nil
	})

	cfg, err := awsConfig.LoadDefaultConfig(context.TODO(),
		awsConfig.WithCredentialsProvider(credentials.NewStaticCredentialsProvider(keyID, appKey, "")),
		awsConfig.WithRegion(region),
		awsConfig.WithEndpointResolverWithOptions(customResolver),
	)
	if err != nil {
		return fmt.Errorf("unable to load SDK config: %v", err)
	}

	s3Client = s3.NewFromConfig(cfg)

	// Verify Bucket Access
	_, err = s3Client.HeadBucket(context.TODO(), &s3.HeadBucketInput{
		Bucket: aws.String(bucketName),
	})
	if err != nil {
		return fmt.Errorf("could not access bucket %s: %v", bucketName, err)
	}

	// Initialize the Presign Client for generating temporary URLs
	presignClient = s3.NewPresignClient(s3Client)

	return nil
}

func UploadFile(file *multipart.FileHeader, folderPath string) (string, error) {
	if s3Client == nil {
		return "", fmt.Errorf("storage client is not initialized")
	}

	fmt.Printf("[DEBUG] Starting upload for: %s (Size: %d bytes)\n", file.Filename, file.Size)

	const maxFileSize = 10 * 1024 * 1024
	if file.Size > maxFileSize {
		return "", fmt.Errorf("file size exceeds limit")
	}

	src, err := file.Open()
	if err != nil {
		fmt.Printf("[DEBUG] Failed to open file: %v\n", err)
		return "", err
	}
	defer src.Close()

	buffer := make([]byte, 512)
	_, err = src.Read(buffer)
	if err != nil && err.Error() != "EOF" {
		return "", err
	}
	contentType := http.DetectContentType(buffer)
	fmt.Printf("[DEBUG] Detected content type: %s\n", contentType)

	if _, err := src.Seek(0, 0); err != nil {
		return "", err
	}

	ext := filepath.Ext(file.Filename)
	newFileName := fmt.Sprintf("%s/%s%s", folderPath, uuid.New().String(), ext)
	fmt.Printf("[DEBUG] Uploading to path: %s\n", newFileName)

	_, err = s3Client.PutObject(context.TODO(), &s3.PutObjectInput{
		Bucket:      aws.String(bucketName),
		Key:         aws.String(newFileName),
		Body:        src,
		ContentType: aws.String(contentType),
		// REMOVED ACL: "public-read" -> Bucket stays private
	})

	if err != nil {
		fmt.Printf("[DEBUG] S3/B2 Upload failed: %v\n", err)
		return "", err
	}

	// FIX: Return ONLY the Key (newFileName) so it can be signed during feed retrieval
	fmt.Printf("[DEBUG] Successfully uploaded. Key saved to DB: %s\n", newFileName)
	return newFileName, nil
}

// GetPresignedURL generates a secure, temporary link for private bucket files
func GetPresignedURL(fileKey string) (string, error) {
	if presignClient == nil {
		// Fallback initialization just in case
		if s3Client == nil {
			return "", fmt.Errorf("storage client is not initialized")
		}
		presignClient = s3.NewPresignClient(s3Client)
	}

	req, err := presignClient.PresignGetObject(context.TODO(), &s3.GetObjectInput{
		Bucket: aws.String(bucketName),
		Key:    aws.String(fileKey),
	}, func(opts *s3.PresignOptions) {
		// Set the link to expire in 1 hour
		opts.Expires = time.Duration(1) * time.Hour
	})

	if err != nil {
		return "", fmt.Errorf("could not get presigned url: %v", err)
	}

	return req.URL, nil
}
