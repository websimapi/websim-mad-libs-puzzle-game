export const config = {
    // Story prompts and configuration
    storyConfig: {
        // Prompt for the LLM to generate stories with blanks
        storyPrompt: "Create a short adventure story with blanks for a Mad Libs style game. Include blanks for adjectives, nouns, verbs, etc. The story should be fun and suitable for all ages.",
        
        // Minimum blanks required in a story
        minBlanks: 5,
        
        // Maximum blanks for a good user experience
        maxBlanks: 12,
        
        // Types of blanks to include
        blankTypes: [
            "adjective",
            "noun",
            "verb",
            "adverb",
            "name",
            "place",
            "animal",
            "color",
            "number",
            "food",
            "emotion"
        ]
    },
    
    // Image generation settings
    imageGeneration: {
        // Default aspect ratio for puzzle images
        aspectRatio: "16:9",
        
        // Baseline prompt modifier for image generation
        basePrompt: "Create a clear, colorful illustration showing"
    },
    
    // UI configuration
    ui: {
        // Default tab to show on load
        defaultTab: "solo",
        
        // Animation duration (in ms)
        animationDuration: 300
    },
    
    // Game mechanics
    gameplay: {
        // Difficulty levels for future implementation
        difficultyLevels: ["easy", "medium", "hard"],
        
        // Default difficulty
        defaultDifficulty: "medium"
    }
};

