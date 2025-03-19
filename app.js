import React, { useState, useEffect, useRef } from 'react';
import ReactDOM from 'react-dom';
import { config } from './config.js';
import { getRandomSuggestion } from './suggestions.js';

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
            
            {activeTab === 'solo' && <SoloMode />}
            {activeTab === 'chat' && <GlobalChat />}
        </div>
    );
}

// Solo Mode Component
function SoloMode() {
    const [gameState, setGameState] = useState('start'); 
    const [story, setStory] = useState(null);
    const [userInputs, setUserInputs] = useState({});
    const [filledStory, setFilledStory] = useState('');
    const [puzzleImageUrl, setPuzzleImageUrl] = useState('');
    const [ghostTimes, setGhostTimes] = useState([]);
    const [isGeneratingImage, setIsGeneratingImage] = useState(false);
    const [inputError, setInputError] = useState('');
    
    // Fetch ghost times on component mount
    useEffect(() => {
        // Fetch ghost times from database
        fetchGhostTimes();
    }, []);
    
    const fetchGhostTimes = async () => {
        try {
            const times = room.collection('ghostTimes').getList();
            setGhostTimes(times);
            
            // Subscribe to changes
            room.collection('ghostTimes').subscribe((updatedTimes) => {
                setGhostTimes(updatedTimes);
            });
        } catch (error) {
            console.error("Error fetching ghost times:", error);
        }
    };
    
    const generateStoryTemplate = async () => {
        try {
            setGameState('loading');
            
            // Generate a story template using LLM
            const completion = await websim.chat.completions.create({
                messages: [
                    {
                        role: "system",
                        content: `You are a creative story generator. Create a short and fun story with blanks for a Mad Libs style game.
                        Include exactly 8-10 blanks for words like [ADJECTIVE], [NOUN], [VERB], etc.
                        Keep the story appropriate for all ages and make it entertaining.
                        Format your response as JSON with these fields:
                        - title: the story title
                        - template: the story text with blanks in [TYPE] format
                        - blanks: an array of objects with id, type, and description properties for each blank
                        
                        Example blank object:
                        { "id": "blank1", "type": "ADJECTIVE", "description": "describes how something looks or feels" }`,
                    },
                    {
                        role: "user",
                        content: config.storyConfig.storyPrompt
                    }
                ],
                json: true
            });
            
            const storyData = JSON.parse(completion.content);
            setStory(storyData);
            
            // Initialize userInputs with empty values for each blank
            const initialInputs = {};
            storyData.blanks.forEach(blank => {
                initialInputs[blank.id] = '';
            });
            setUserInputs(initialInputs);
            
            setGameState('input');
        } catch (error) {
            console.error("Error generating story template:", error);
            setInputError("Failed to generate story. Please try again.");
        }
    };
    
    const handleInputChange = (blankId, value) => {
        setUserInputs({
            ...userInputs,
            [blankId]: value
        });
        setInputError('');
    };
    
    const generateFilledStory = () => {
        // Auto-fill any empty blanks with suggestions
        const filledInputs = { ...userInputs };
        let hasEmptyInputs = false;
        
        story.blanks.forEach(blank => {
            if (!filledInputs[blank.id] || !filledInputs[blank.id].trim()) {
                // Generate a suggestion for this blank type
                filledInputs[blank.id] = getRandomSuggestion(blank.type);
            }
        });
        
        // Update the user inputs with any auto-filled values
        setUserInputs(filledInputs);
        setGameState('generating');
        
        // Replace blanks in story template with user inputs
        let filled = story.template;
        story.blanks.forEach(blank => {
            filled = filled.replace(`[${blank.type}]`, filledInputs[blank.id]);
        });
        
        setFilledStory(filled);
        generatePuzzleImage(filled);
    };
    
    const generatePuzzleImage = async (storyText) => {
        try {
            setIsGeneratingImage(true);
            
            // Generate image based on the filled story
            const result = await websim.imageGen({
                prompt: `${config.imageGeneration.basePrompt} ${storyText.slice(0, 200)}`, 
                aspect_ratio: config.imageGeneration.aspectRatio
            });
            
            setPuzzleImageUrl(result.url);
            
            // Save the results to database
            await savePuzzleResult(storyText, result.url);
            
            setGameState('puzzle');
            setIsGeneratingImage(false);
        } catch (error) {
            console.error("Error generating puzzle image:", error);
            setInputError("Failed to generate puzzle image. Please try again.");
            setGameState('input');
            setIsGeneratingImage(false);
        }
    };
    
    const savePuzzleResult = async (storyText, imageUrl) => {
        try {
            // Save story and puzzle to database
            await room.collection('puzzles').create({
                story: storyText,
                imageUrl: imageUrl,
                inputs: userInputs,
                storyTemplate: story.template,
                timeCompleted: new Date().toISOString()
            });
            
            // Record ghost time
            await room.collection('ghostTimes').create({
                puzzleId: Date.now().toString(),
                timeCompleted: new Date().toISOString(),
                inputCount: Object.keys(userInputs).length
            });
        } catch (error) {
            console.error("Error saving puzzle results:", error);
        }
    };
    
    const startGame = () => {
        setGameState('loading');
        generateStoryTemplate();
    };
    
    const resetGame = () => {
        setGameState('start');
        setUserInputs({});
        setFilledStory('');
        setPuzzleImageUrl('');
        setInputError('');
    };
    
    if (gameState === 'start') {
        return (
            <div className="card">
                <h2>Mad Libs Story Puzzle</h2>
                <p>Create a fun and unique story by filling in the blanks!</p>
                <button onClick={startGame} className="button">
                    Start Mad Libs
                </button>
                
                <div className="card" style={{marginTop: '20px'}}>
                    <h3>Ghost Times</h3>
                    <p>Compete against these times from other players:</p>
                    {ghostTimes.length > 0 ? (
                        <table className="leaderboard">
                            <thead>
                                <tr>
                                    <th>Player</th>
                                    <th>Completion Time</th>
                                    <th>Blanks Filled</th>
                                </tr>
                            </thead>
                            <tbody>
                                {ghostTimes.map((ghost) => (
                                    <tr key={ghost.id} className="ghost">
                                        <td>{ghost.username}</td>
                                        <td>{new Date(ghost.timeCompleted).toLocaleString()}</td>
                                        <td>{ghost.inputCount}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    ) : (
                        <p>No ghost times recorded yet. Be the first!</p>
                    )}
                </div>
            </div>
        );
    }
    
    if (gameState === 'loading') {
        return (
            <div className="card">
                <h2>Generating Story...</h2>
                <p>Please wait while we create a unique Mad Libs story for you.</p>
            </div>
        );
    }
    
    if (gameState === 'input') {
        // Convert template to JSX with inline input fields
        const renderStoryWithInputs = () => {
            if (!story) return null;
            
            let templateParts = story.template.split(/(\[.*?\])/g);
            let currentBlankIndex = 0;
            
            return (
                <div className="story-container" style={{marginBottom: '20px'}}>
                    {templateParts.map((part, index) => {
                        if (part.match(/\[.*?\]/)) {
                            // This is a blank, replace with input field
                            const blankType = part.replace(/[\[\]]/g, '');
                            const blankId = story.blanks[currentBlankIndex].id;
                            const placeholder = `Enter ${blankType.toLowerCase()}`;
                            
                            const inputField = (
                                <input
                                    key={`blank-${index}`}
                                    type="text"
                                    className="inline-input"
                                    value={userInputs[blankId] || ''}
                                    onChange={(e) => handleInputChange(blankId, e.target.value)}
                                    placeholder={placeholder}
                                />
                            );
                            
                            currentBlankIndex++;
                            return inputField;
                        } else {
                            // Regular text
                            return <span key={`text-${index}`}>{part}</span>;
                        }
                    })}
                </div>
            );
        };

        return (
            <div>
                <div className="card">
                    <h2>{story.title || 'Fill in the Blanks'}</h2>
                    
                    {renderStoryWithInputs()}
                    
                    {inputError && <div style={{color: 'red', margin: '10px 0'}}>{inputError}</div>}
                    
                    <div className="blank-hints">
                        <h3>Word List:</h3>
                        <ul>
                            {story.blanks.map((blank) => (
                                <li key={blank.id}>
                                    <strong>{blank.type.charAt(0).toUpperCase() + blank.type.slice(1).toLowerCase()}</strong>
                                    {blank.description ? ` - ${blank.description}` : ''}
                                    {!userInputs[blank.id] || !userInputs[blank.id].trim() ? 
                                        <span className="ghost"> (will auto-suggest a word)</span> : ''}
                                </li>
                            ))}
                        </ul>
                    </div>
                    
                    <button onClick={generateFilledStory} className="button">
                        Generate Story & Puzzle
                    </button>
                </div>
                
                <div className="card">
                    <h3>Ghost Times</h3>
                    <p>Compete against these times from other players:</p>
                    {ghostTimes.length > 0 ? (
                        <table className="leaderboard">
                            <thead>
                                <tr>
                                    <th>Player</th>
                                    <th>Completion Time</th>
                                    <th>Blanks Filled</th>
                                </tr>
                            </thead>
                            <tbody>
                                {ghostTimes.map((ghost) => (
                                    <tr key={ghost.id} className="ghost">
                                        <td>{ghost.username}</td>
                                        <td>{new Date(ghost.timeCompleted).toLocaleString()}</td>
                                        <td>{ghost.inputCount}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    ) : (
                        <p>No ghost times recorded yet. Be the first!</p>
                    )}
                </div>
            </div>
        );
    }
    
    if (gameState === 'generating') {
        return (
            <div className="card">
                <h2>Generating Your Puzzle</h2>
                <p>Please wait while we create your custom puzzle based on your story...</p>
            </div>
        );
    }
    
    if (gameState === 'puzzle') {
        return (
            <div>
                <div className="card">
                    <h2>{story.title || 'Your Story'}</h2>
                    <div className="story-container">
                        <p>{filledStory}</p>
                    </div>
                </div>
                
                <div className="card puzzle-section">
                    <h3>Your Story Puzzle</h3>
                    <img 
                        src={puzzleImageUrl} 
                        alt="Story puzzle" 
                        className="puzzle-image" 
                    />
                    <p>This image was generated based on your unique story!</p>
                    <button onClick={resetGame} className="button">
                        Create Another Story
                    </button>
                </div>
            </div>
        );
    }
}

// Global Chat Component
function GlobalChat() {
    const [messages, setMessages] = useState([]);
    const [newMessage, setNewMessage] = useState('');
    const messagesEndRef = useRef(null);
    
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

// Render the App
ReactDOM.render(<App />, document.getElementById('app'));