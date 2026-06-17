package messages

import (
	"fmt"
	"net/http"
	"sync"

	"github.com/gin-gonic/gin"
	"github.com/gorilla/websocket"
)

// Configure the Upgrader to upgrade HTTP connections to WebSockets
var upgrader = websocket.Upgrader{
	CheckOrigin: func(r *http.Request) bool {
		return true // Allow cross-origin requests from your React frontend
	},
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

// RegisterConnection upgrades the HTTP request and stores the connection
func RegisterConnection(c *gin.Context) {
	// 1. Extract UserID from query parameters since WS doesn't support Auth headers directly
	userID := c.Query("userId")
	if userID == "" {
		c.AbortWithStatus(http.StatusUnauthorized)
		return
	}

	// 2. Upgrade the HTTP connection to a WebSocket
	conn, err := upgrader.Upgrade(c.Writer, c.Request, nil)
	if err != nil {
		fmt.Printf("[WS ERROR] Upgrade failed: %v\n", err)
		return
	}

	// 3. Save connection to the Hub safely
	Hub.Lock()
	Hub.clients[userID] = conn
	Hub.Unlock()
	fmt.Printf("[WS HUB] User %s connected.\n", userID)

	// 4. Keep the connection alive and clean up on disconnect
	defer func() {
		Hub.Lock()
		delete(Hub.clients, userID)
		Hub.Unlock()
		conn.Close()
		fmt.Printf("[WS HUB] User %s disconnected.\n", userID)
	}()

	// Listen for incoming pings/messages from the client to keep connection alive
	for {
		_, _, err := conn.ReadMessage()
		if err != nil {
			break // Connection closed by client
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
