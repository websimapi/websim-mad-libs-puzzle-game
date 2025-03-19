import React, { useState, useEffect } from 'react';
import ReactDOM from 'react-dom';
import { config } from './config.js';
import { SoloMode } from './components/SoloMode.js';
import { GlobalChat } from './components/GlobalChat.js';

// Initialize WebSocket for multiplayer features
const room = new WebsimSocket();

// Main App Component
function App() {
    const [activeTab, setActiveTab] = useState(config.ui.defaultTab);
    const [username, setUsername] = useState('');
    
    useEffect(() => {
        // Get creator's username
        async function fetchCreator() {
            const creator = await window.websim.getCreatedBy();
            setUsername(creator.username);
        }
        fetchCreator();
    }, []);

    return (
        <div className="container">
            <header className="header">
                <h1>Mad Libs Puzzle</h1>
                <div>Welcome, {username || 'Player'}</div>
            </header>
            
            <div className="tabs">
                <button 
                    className={`tab ${activeTab === 'solo' ? 'active' : ''}`}
                    onClick={() => setActiveTab('solo')}
                >
                    Solo Mode
                </button>
                <button 
                    className={`tab ${activeTab === 'chat' ? 'active' : ''}`}
                    onClick={() => setActiveTab('chat')}
                >
                    Global Chat
                </button>
            </div>
            
            {activeTab === 'solo' && <SoloMode room={room} />}
            {activeTab === 'chat' && <GlobalChat room={room} />}
        </div>
    );
}

// Render the App
ReactDOM.render(<App />, document.getElementById('app'));