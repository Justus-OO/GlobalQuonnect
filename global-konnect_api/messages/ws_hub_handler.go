package messages

import (
	"fmt"
	"global-konnect-api/auth"
	"net/http"
	"os"
	"strings"
	"sync"
	"time"

	"github.com/gin-gonic/gin"

	"github.com/gorilla/websocket"
)

// Configure the Upgrader to upgrade HTTP connections to WebSockets
var upgrader = websocket.Upgrader{
	CheckOrigin: func(r *http.Request) bool {
		origin := r.Header.Get("Origin")
		if origin == "" {
			return false
		}

		for _, allowedOrigin := range allowedWebSocketOrigins() {
			if origin == allowedOrigin {
				return true
			}
		}

		return false
	},
}

func allowedWebSocketOrigins() []string {
	origins := []string{"http://localhost:5173"}

	if frontendURL := strings.TrimSpace(os.Getenv("FRONTEND_URL")); frontendURL != "" {
		origins = append(origins, frontendURL)
	}

	for _, origin := range strings.Split(os.Getenv("CORS_ALLOWED_ORIGINS"), ",") {
		if trimmed := strings.TrimSpace(origin); trimmed != "" {
			origins = append(origins, trimmed)
		}
	}

	return origins
}

// ClientManager safely maps User IDs to their active WebSocket connection
type ClientManager struct {
	sync.RWMutex
	clients map[string]*websocket.Conn
}

// Global Hub Instance
var Hub = &ClientManager{
	clients: make(map[string]*websocket.Conn),
}

// WSNotification is the JSON payload sent to the frontend
type WSNotification struct {
	Type           string  `json:"type"` // e.g., "NEW_MESSAGE"
	ConversationID string  `json:"conversationId"`
	Message        Message `json:"message"`
}

func RegisterConnection(c *gin.Context) {
	tokenString := c.Query("token")
	if tokenString == "" {
		fmt.Println("[WS] Rejected: No token provided")
		c.AbortWithStatus(http.StatusUnauthorized)
		return
	}

	// Now correctly using the updated auth package
	claims, err := auth.ValidateToken(tokenString)
	if err != nil {
		fmt.Printf("[WS ERROR] Auth failed: %v\n", err)
		c.AbortWithStatus(http.StatusUnauthorized)
		return
	}

	// Convert UUID to string for your map key
	userIDStr := claims.UserID.String()

	// Upgrade connection
	conn, err := upgrader.Upgrade(c.Writer, c.Request, nil)
	if err != nil {
		fmt.Printf("[WS ERROR] Upgrade failed: %v\n", err)
		return
	}

	conn.SetReadLimit(512)
	conn.SetReadDeadline(time.Now().Add(60 * time.Second))
	conn.SetPongHandler(func(string) error {
		conn.SetReadDeadline(time.Now().Add(60 * time.Second))
		return nil
	})

	Hub.Lock()
	Hub.clients[userIDStr] = conn // Use the stringified UUID
	Hub.Unlock()
	fmt.Printf("[WS HUB] User %s connected.\n", userIDStr)

	defer func() {
		Hub.Lock()
		delete(Hub.clients, userIDStr)
		Hub.Unlock()
		conn.Close()
		fmt.Printf("[WS HUB] User %s disconnected.\n", userIDStr)
	}()

	for {
		_, _, err := conn.ReadMessage()
		if err != nil {
			break
		}
	}
}

// SendToUser pushes a JSON payload directly to a specific user if they are online
func (hub *ClientManager) SendToUser(userID string, payload interface{}) {
	hub.RLock()
	conn, exists := hub.clients[userID]
	hub.RUnlock()

	if exists {
		err := conn.WriteJSON(payload)
		if err != nil {
			fmt.Printf("[WS SEND ERROR] Failed to send to %s: %v\n", userID, err)
			conn.Close()
			hub.Lock()
			delete(hub.clients, userID)
			hub.Unlock()
		}
	}
}
