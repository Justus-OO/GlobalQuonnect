package middleware

import (
	"log"
	"net/http"

	"github.com/gin-gonic/gin"
)

// GlobalErrorHandler intercepts all errors and formats them into a standard JSON response
func GlobalErrorHandler() gin.HandlerFunc {
	return func(c *gin.Context) {
		c.Next() // 1. Let the actual handler (like CreateJob) run first

		// 2. Check if the handler attached any errors
		if len(c.Errors) > 0 {
			// Log all errors internally for debugging (React won't see this)
			for _, e := range c.Errors {
				log.Printf("[GLOBAL ERROR] Path: %s | Error: %v\n", c.Request.URL.Path, e.Err)
			}

			// Get the last error that was thrown to send to the user
			err := c.Errors.Last()

			// Check what status code the handler requested (Default to 500 if none)
			status := c.Writer.Status()
			if status == http.StatusOK {
				status = http.StatusInternalServerError
			}

			// Send a perfectly standardized JSON response to React
			c.JSON(status, gin.H{
				"success": false,
				"error":   err.Error(),
			})
		}
	}
}
