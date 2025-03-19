// Word suggestion lists by type
export const wordSuggestions = {
    adjective: ["happy", "brave", "silly", "elegant", "mysterious", "curious", "vibrant", "cozy", "bright", "fierce"],
    noun: ["mountain", "wizard", "monkey", "castle", "robot", "pizza", "treasure", "dragon", "monster", "spaceship"],
    verb: ["dance", "explode", "whisper", "gallop", "investigate", "discover", "transform", "imagine", "celebrate", "adventure"],
    adverb: ["quickly", "silently", "cheerfully", "carefully", "wildly", "mysteriously", "gracefully", "boldly", "perfectly", "suddenly"],
    name: ["Alex", "Luna", "Max", "Zoe", "Sam", "Riley", "Charlie", "Morgan", "Jordan", "Taylor"],
    place: ["forest", "island", "castle", "cave", "spaceship", "mountains", "laboratory", "underwater city", "desert", "cloud kingdom"],
    animal: ["dragon", "unicorn", "penguin", "tiger", "octopus", "phoenix", "wolf", "eagle", "dolphin", "fox"],
    color: ["purple", "turquoise", "crimson", "emerald", "silver", "golden", "rainbow", "azure", "coral", "amber"],
    number: ["seven", "thirteen", "ninety-nine", "three", "forty-two", "one thousand", "five", "twenty", "eight", "sixty-four"],
    food: ["pizza", "cupcake", "sushi", "chocolate", "taco", "pancakes", "ice cream", "cookies", "soup", "sandwich"],
    emotion: ["excited", "surprised", "curious", "delighted", "amazed", "joyful", "proud", "grateful", "inspired", "peaceful"]
};

// Get a random suggestion based on type
export const getRandomSuggestion = (type) => {
    // Convert type to lowercase and handle cases like "ADJECTIVE" -> "adjective"
    const normalizedType = type.toLowerCase();
    
    // Get the list for the type, or default to adjectives if type not found
    const suggestionList = wordSuggestions[normalizedType] || wordSuggestions.adjective;
    
    // Return a random item from the list
    return suggestionList[Math.floor(Math.random() * suggestionList.length)];
};