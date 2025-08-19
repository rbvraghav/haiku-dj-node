let selectedStyle = 'haiku';
let currentTheme = 'light';
let generatedContent = {};

// Initialize on page load
document.addEventListener('DOMContentLoaded', function() {
    // Load saved theme
    const savedTheme = localStorage.getItem('theme') || 'light';
    setTheme(savedTheme);
    
    // Initialize event listeners
    initializeEventListeners();
});

// Theme Management
function setTheme(theme) {
    currentTheme = theme;
    document.documentElement.setAttribute('data-theme', theme);
    
    const themeToggle = document.getElementById('theme-toggle');
    if (theme === 'dark') {
        themeToggle.textContent = '☀️ Light Mode';
        themeToggle.style.background = 'linear-gradient(135deg, #ffd700 0%, #ffed4e 100%)';
        themeToggle.style.color = '#333';
    } else {
        themeToggle.textContent = '🌙 Dark Mode';
        themeToggle.style.background = 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)';
        themeToggle.style.color = 'white';
    }
    
    localStorage.setItem('theme', theme);
}

function toggleTheme() {
    const newTheme = currentTheme === 'light' ? 'dark' : 'light';
    setTheme(newTheme);
}

// Initialize all event listeners
function initializeEventListeners() {
    // Theme toggle
    document.getElementById('theme-toggle').addEventListener('click', toggleTheme);
    
    // Style card selection
    document.querySelectorAll('.style-card').forEach(card => {
        card.addEventListener('click', () => selectStyle(card));
    });
    
    // Action buttons
    document.getElementById('generate-btn').addEventListener('click', () => generateVerse());
    document.getElementById('remix-btn').addEventListener('click', () => generateVerse(true));
    document.getElementById('random-btn').addEventListener('click', randomTopic);
    
    // Language tabs
    document.querySelectorAll('.language-tab').forEach(tab => {
        tab.addEventListener('click', () => switchLanguage(tab.dataset.lang));
    });
    
    // Enter key to generate
    document.getElementById('topic').addEventListener('keypress', function(e) {
        if (e.key === 'Enter') {
            generateVerse();
        }
    });
}

// Style selection with enhanced animations
function selectStyle(card) {
    // Remove selected class from all cards with animation
    document.querySelectorAll('.style-card').forEach(c => {
        c.classList.remove('selected');
        c.style.transform = 'scale(1)';
    });
    
    // Add selected class to clicked card with animation
    card.classList.add('selected');
    card.style.transform = 'scale(1.05)';
    
    // Update selected style
    selectedStyle = card.dataset.style;
    
    // Update display with animation
    const icon = card.querySelector('.card-icon').textContent;
    const title = card.querySelector('.card-title').textContent;
    const displayElement = document.getElementById('selected-display');
    
    // Fade out, change text, fade in
    displayElement.style.opacity = '0';
    setTimeout(() => {
        displayElement.textContent = `${icon} ${title}`;
        displayElement.style.opacity = '1';
    }, 150);
}

// Enhanced random topics with more variety
function randomTopic() {
    const topics = [
        "philosophical rubber ducks", "midnight grocery shopping", "coding with cats",
        "interdimensional pizza delivery", "robot meditation", "quantum laundry",
        "time-traveling baristas", "alien houseplants", "debugging dreams",
        "cosmic mac and cheese", "ninja librarians", "parallel universe emails",
        "chai और code", "bollywood में bugs", "delhi traffic में stuck",
        "ghar का khana", "exam के pehle panic", "cricket match ka tension",
        "monsoon की पहली बारिश", "street food adventure", "family whatsapp groups"
    ];
    
    const randomTopic = topics[Math.floor(Math.random() * topics.length)];
    const input = document.getElementById('topic');
    
    // Animate the input change
    input.style.transform = 'scale(1.05)';
    input.value = randomTopic;
    
    setTimeout(() => {
        input.style.transform = 'scale(1)';
    }, 200);
}

// Language tab switching
function switchLanguage(language) {
    // Update active tab
    document.querySelectorAll('.language-tab').forEach(tab => {
        tab.classList.remove('active');
    });
    document.querySelector(`[data-lang="${language}"]`).classList.add('active');
    
    // Show corresponding content
    document.querySelectorAll('.language-content').forEach(content => {
        content.classList.remove('active');
    });
    document.getElementById(`${language}-content`).classList.add('active');
}

// Enhanced generation function with language support
async function generateVerse(remix = false) {
    const topic = document.getElementById('topic').value.trim();
    if (!topic) {
        alert('Please enter a topic! / कृपया कोई विषय दर्ज करें!');
        return;
    }
    
    // Show output section and appropriate tabs
    const outputSection = document.getElementById('output-section');
    const languageTabs = document.getElementById('language-tabs');
    
    outputSection.style.display = 'block';
    
    if (selectedStyle === 'rap' || selectedStyle === 'limerick') {
        languageTabs.style.display = 'flex';
        showLoadingInAllLanguages(topic, remix);
    } else {
        languageTabs.style.display = 'none';
        showSimpleLoading(topic, remix);
    }
    
    // Disable buttons with enhanced visual feedback
    setButtonsEnabled(false);
    
    try {
        const response = await fetch('/api/generate', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ 
                topic, 
                style: selectedStyle,
                remix 
            })
        });
        
        const data = await response.json();
        
        if (data.error) {
            displayError(data.error);
        } else {
            if (selectedStyle === 'rap' || selectedStyle === 'limerick') {
                displayMultilingualContent(data);
            } else {
                displaySimpleContent(data.verses);
            }
        }
        
    } catch (error) {
        displayError('Network error. Please try again! / नेटवर्क त्रुटि। कृपया पुनः प्रयास करें!');
        console.error('Error:', error);
    } finally {
        setButtonsEnabled(true);
    }
}

// Loading states
function showLoadingInAllLanguages(topic, remix) {
    const loadingText = `${remix ? '🎭 Remixing' : '🎨 Creating'} ${selectedStyle}s about "${topic}"...`;
    document.getElementById('hinglish-content').innerHTML = `<div class="loading">${loadingText}</div>`;
    document.getElementById('english-content').innerHTML = `<div class="loading">${loadingText}</div>`;
}

function showSimpleLoading(topic, remix) {
    const loadingText = `${remix ? '🎭 Remixing' : '🎨 Creating'} ${selectedStyle}s about "${topic}"...`;
    document.getElementById('output').innerHTML = `<div class="loading">${loadingText}</div>`;
}

// Content display functions
function displayMultilingualContent(data) {
    document.getElementById('hinglish-content').innerHTML = data.hinglish || 'Loading...';
    document.getElementById('english-content').innerHTML = data.english || 'Loading...';
    
    // Store for potential future use
    generatedContent = data;
}

function displaySimpleContent(verses) {
    document.getElementById('output').innerHTML = verses;
}

function displayError(error) {
    const errorHtml = `<div style="color: #ff6b6b; text-align: center;">❌ ${error}</div>`;
    if (selectedStyle === 'rap' || selectedStyle === 'limerick') {
        document.getElementById('hinglish-content').innerHTML = errorHtml;
        document.getElementById('english-content').innerHTML = errorHtml;
    } else {
        document.getElementById('output').innerHTML = errorHtml;
    }
}

// Enhanced button states
function setButtonsEnabled(enabled) {
    const buttons = ['generate-btn', 'remix-btn', 'random-btn'];
    buttons.forEach(id => {
        const btn = document.getElementById(id);
        btn.disabled = !enabled;
        
        if (!enabled) {
            btn.style.transform = 'scale(0.95)';
            btn.style.opacity = '0.7';
        } else {
            btn.style.transform = 'scale(1)';
            btn.style.opacity = '1';
        }
    });
}

// Smooth scrolling to output
function scrollToOutput() {
    document.getElementById('output-section').scrollIntoView({ 
        behavior: 'smooth', 
        block: 'start' 
    });
}
