import React, { useState, useEffect, useRef } from 'react';

// Global Chat Component
function GlobalChat() {
    const [messages, setMessages] = useState([]);
    const [newMessage, setNewMessage] = useState('');
    const messagesEndRef = useRef(null);
    
    // Initialize WebSocket for multiplayer features
    const room = new WebsimSocket();
    
    // Get stored messages when component mounts
    useEffect(() => {
        // Get initial chat messages
        const chatMessages = room.collection('chatMessage').getList();
        setMessages(chatMessages);
        
        // Subscribe to new messages
        room.collection('chatMessage').subscribe((updatedMessages) => {
            setMessages(updatedMessages);
            scrollToBottom();
        });
        
        // Scroll to bottom of chat
        scrollToBottom();
    }, []);
    
    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    };
    
    const handleSendMessage = async (e) => {
        e.preventDefault();
        if (!newMessage.trim()) return;
        
        try {
            // Add message to database
            await room.collection('chatMessage').create({
                content: newMessage
            });
            setNewMessage('');
        } catch (error) {
            console.error("Error sending message:", error);
        }
    };
    
    return (
        <div className="card chat-container">
            <h2>Global Chat</h2>
            <div className="chat-messages">
                {messages.length > 0 ? (
                    messages.map((msg) => (
                        <div 
                            key={msg.id} 
                            className={`message ${msg.username === room.party.client.username ? 'self' : 'other'}`}
                        >
                            <div className="message-info">
                                <span>{msg.username}</span>
                                <span>{new Date(msg.created_at).toLocaleTimeString()}</span>
                            </div>
                            <div>{msg.content}</div>
                        </div>
                    ))
                ) : (
                    <p>No messages yet. Be the first to say hello!</p>
                )}
                <div ref={messagesEndRef} />
            </div>
            
            <form onSubmit={handleSendMessage} className="chat-input">
                <input
                    type="text"
                    value={newMessage}
                    onChange={(e) => setNewMessage(e.target.value)}
                    placeholder="Type your message..."
                />
                <button type="submit" className="button">Send</button>
            </form>
        </div>
    );
}

export default GlobalChat;