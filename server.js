const express = require('express');
const axios = require('axios');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(express.static('public'));
app.use(express.json());

// Test route
app.get('/api/test', (req, res) => {
    res.json({ 
        message: '🎤 Haiku DJ server is working!',
        apiKey: process.env.OPENROUTER_API_KEY ? 'API key loaded ✅' : 'API key missing ❌'
    });
});

// Helper function to generate content in a specific language
async function generateInLanguage(topic, style, language, remix = false) {
    const languagePrompts = {
        hinglish: {
            limerick: `You are a limerick expert. Write exactly 3 different limericks about the given topic in Hinglish (Hindi-English mix). Each limerick should have 5 lines following AABBA rhyme scheme and be humorous. Mix Hindi and English words naturally like "yaar", "bhai", "kya", "hai", etc. Number them 1., 2., 3. Return only the limericks, no explanations.`,
            
            rap: `You are a rap lyricist. Write exactly 3 different rap verses about the given topic in Hinglish (Hindi-English mix). Each verse should be 8-12 lines with strong internal rhymes, rhythm, and flow. Mix Hindi and English naturally like modern Indian rap. Use words like "bhai", "yaar", "scene", "game", etc. Number them 1., 2., 3. Return only the rap verses, no explanations.`
        },
        
        english: {
            limerick: `You are a limerick expert. Write exactly 3 different limericks about the given topic in English. Each limerick should have 5 lines following AABBA rhyme scheme and be humorous or witty. Lines 1, 2, and 5 should rhyme with each other and be longer. Lines 3 and 4 should rhyme with each other and be shorter. Number them 1., 2., 3. Return only the limericks, no explanations.`,
            
            rap: `You are a rap lyricist. Write exactly 3 different rap verses about the given topic in English. Each verse should be 8-12 lines with strong internal rhymes, rhythm, and flow. Use modern rap style with creative wordplay. Number them 1., 2., 3. Return only the rap verses, no explanations.`
        }
    };
    
    const systemPrompt = languagePrompts[language][style];
    const remixNote = remix ? " REMIX MODE: Be more creative and unexpected with imagery and word choices." : "";
    
    const response = await axios.post('https://openrouter.ai/api/v1/chat/completions', {
        model: "deepseek/deepseek-chat",
        messages: [
            {
                role: "system",
                content: systemPrompt + remixNote
            },
            {
                role: "user", 
                content: `Create 3 ${style}s about: ${topic}`
            }
        ],
        max_tokens: 600,
        temperature: remix ? 0.95 : 0.8
    }, {
        headers: {
            'Authorization': `Bearer ${process.env.OPENROUTER_API_KEY}`,
            'Content-Type': 'application/json'
        }
    });
    
    return response.data.choices[0].message.content.trim();
}

// Main generation endpoint
app.post('/api/generate', async (req, res) => {
    try {
        const { topic, style = 'haiku', remix = false } = req.body;
        
        console.log(`Generating ${style} about "${topic}" (remix: ${remix})`);
        
        if (!topic) {
            return res.status(400).json({ error: 'Topic is required' });
        }
        
        // For haiku, generate only in English
        if (style === 'haiku') {
            const systemPrompt = "You are a haiku master. Write exactly 3 different haikus about the given topic. Each haiku should be 3 lines with 5-7-5 syllables. Number them 1., 2., 3. Return only the haikus, no explanations.";
            const remixNote = remix ? " REMIX MODE: Be more creative and unexpected with imagery and word choices." : "";
            
            const response = await axios.post('https://openrouter.ai/api/v1/chat/completions', {
                model: "deepseek/deepseek-chat",
                messages: [
                    {
                        role: "system",
                        content: systemPrompt + remixNote
                    },
                    {
                        role: "user", 
                        content: `Create 3 haikus about: ${topic}`
                    }
                ],
                max_tokens: 400,
                temperature: remix ? 0.95 : 0.8
            }, {
                headers: {
                    'Authorization': `Bearer ${process.env.OPENROUTER_API_KEY}`,
                    'Content-Type': 'application/json'
                }
            });
            
            const verses = response.data.choices[0].message.content.trim();
            
            return res.json({ 
                verses,
                status: 'success',
                topic: topic,
                style: style
            });
        }
        
        // For limerick and rap, generate in only two languages (Hinglish and English)
        if (style === 'limerick' || style === 'rap') {
            console.log(`Generating multilingual ${style}...`);
            
            const [hinglishContent, englishContent] = await Promise.all([
                generateInLanguage(topic, style, 'hinglish', remix),
                generateInLanguage(topic, style, 'english', remix)
            ]);
            
            return res.json({
                hinglish: hinglishContent,
                english: englishContent,
                status: 'success',
                topic: topic,
                style: style,
                multilingual: true
            });
        }
        
        // Fallback (shouldn't reach here)
        return res.status(400).json({ error: 'Invalid style specified' });
        
    } catch (error) {
        console.error('API Error:', error.message);
        
        if (error.response?.status === 401) {
            res.status(500).json({ error: 'API key invalid. Please check your OpenRouter API key.' });
        } else if (error.response?.status === 429) {
            res.status(500).json({ error: 'Rate limit reached. Please try again in a moment.' });
        } else {
            res.status(500).json({ error: 'Failed to generate verses. Please try again.' });
        }
    }
});

// Health check endpoint
app.get('/health', (req, res) => {
    res.json({ 
        status: 'healthy', 
        timestamp: new Date().toISOString(),
        features: ['haiku-english', 'limerick-multilingual', 'rap-multilingual', 'dark-mode']
    });
});

// Start server
app.listen(PORT, () => {
    console.log(`🎤 Haiku DJ server running on http://localhost:${PORT}`);
    console.log(`API Key status: ${process.env.OPENROUTER_API_KEY ? '✅ Loaded' : '❌ Missing'}`);
    console.log(`✨ Features: Multilingual support (Hinglish/English), Dark mode, Enhanced animations`);
});
