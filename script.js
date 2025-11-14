// API Configuration
const API_CONFIG = {
    // Replace this URL with your server URL
    endpoint: 'https://your-server.com/api/age-verification',
    // For local testing
    // endpoint: 'http://localhost:3000/api/age-verification'
};

// Application state
const state = {
    stream: null,
    currentScreen: 'instructions'
};

// DOM elements
const screens = {
    instructions: document.getElementById('instructions-screen'),
    camera: document.getElementById('camera-screen'),
    processing: document.getElementById('processing-screen'),
    success: document.getElementById('success-screen'),
    failed: document.getElementById('failed-screen'),
    error: document.getElementById('error-screen')
};

const elements = {
    video: document.getElementById('video'),
    canvas: document.getElementById('canvas'),
    startBtn: document.getElementById('start-btn'),
    captureBtn: document.getElementById('capture-btn'),
    cancelBtn: document.getElementById('cancel-btn'),
    restartSuccessBtn: document.getElementById('restart-success-btn'),
    restartFailedBtn: document.getElementById('restart-failed-btn'),
    restartErrorBtn: document.getElementById('restart-error-btn'),
    errorMessage: document.getElementById('error-message')
};

// Function to change screen
function showScreen(screenName) {
    // Hide all screens
    Object.values(screens).forEach(screen => {
        screen.classList.remove('active');
    });
    
    // Show requested screen
    if (screens[screenName]) {
        screens[screenName].classList.add('active');
        state.currentScreen = screenName;
    }
}

// Start camera
async function startCamera() {
    try {
        // Request camera access
        const stream = await navigator.mediaDevices.getUserMedia({
            video: {
                facingMode: 'user', // Front camera
                width: { ideal: 1280 },
                height: { ideal: 720 }
            }
        });

        // Attach stream to video
        elements.video.srcObject = stream;
        state.stream = stream;

        // Show camera screen
        showScreen('camera');

    } catch (error) {
        console.error('Camera access error:', error);
        showError('Unable to access camera. Please check permissions.');
    }
}

// Stop camera
function stopCamera() {
    if (state.stream) {
        state.stream.getTracks().forEach(track => track.stop());
        state.stream = null;
    }
    if (elements.video.srcObject) {
        elements.video.srcObject = null;
    }
}

// Capture photo
function capturePhoto() {
    const video = elements.video;
    const canvas = elements.canvas;
    const context = canvas.getContext('2d');

    // Set canvas dimensions
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;

    // Draw video image on canvas (flip horizontally to match mirror view)
    context.translate(canvas.width, 0);
    context.scale(-1, 1);
    context.drawImage(video, 0, 0, canvas.width, canvas.height);

    // Convert to blob and send
    canvas.toBlob(async (blob) => {
        if (!blob) {
            showError('Error capturing photo');
            return;
        }

        // Stop camera
        stopCamera();

        // Show processing screen
        showScreen('processing');

        // Send to server
        await sendPhotoToServer(blob);
    }, 'image/jpeg', 0.95);
}

// Send photo to server
async function sendPhotoToServer(photoBlob) {
    try {
        // Create FormData
        const formData = new FormData();
        formData.append('image', photoBlob, 'photo.jpg');

        // Send request
        const response = await fetch(API_CONFIG.endpoint, {
            method: 'POST',
            body: formData,
            // You can add headers if necessary
            // headers: {
            //     'Authorization': 'Bearer your-token'
            // }
        });

        if (!response.ok) {
            throw new Error(`HTTP Error: ${response.status}`);
        }

        // Get response
        const result = await response.json();

        // Display result
        handleVerificationResult(result);

    } catch (error) {
        console.error('Send error:', error);
        showError('Error communicating with server. Please try again.');
    }
}

// Handle verification result
function handleVerificationResult(result) {
    // Server should return an object with at minimum:
    // { isAdult: true/false, age?: number, message?: string }
    
    if (result.isAdult) {
        // +18 years: show green check
        showScreen('success');
    } else {
        // -18 years: show red cross
        showScreen('failed');
    }
}

// Show error
function showError(message) {
    elements.errorMessage.textContent = message;
    showScreen('error');
}

// Restart
function restart() {
    stopCamera();
    showScreen('instructions');
}

// Event listeners
elements.startBtn.addEventListener('click', startCamera);
elements.captureBtn.addEventListener('click', capturePhoto);
elements.cancelBtn.addEventListener('click', restart);
elements.restartSuccessBtn.addEventListener('click', restart);
elements.restartFailedBtn.addEventListener('click', restart);
elements.restartErrorBtn.addEventListener('click', restart);

// Cleanup on page close
window.addEventListener('beforeunload', () => {
    stopCamera();
});

// Prevent scrolling/zooming on mobile
document.addEventListener('gesturestart', function(e) {
    e.preventDefault();
});

document.addEventListener('touchmove', function(e) {
    if (e.scale !== 1) {
        e.preventDefault();
    }
}, { passive: false });

// DEMO MODE for testing without server (remove in production)
const DEMO_MODE = true; // Set to false in production

if (DEMO_MODE) {
    console.log('%c🚀 DEMO MODE ACTIVATED', 'color: #22c55e; font-size: 16px; font-weight: bold;');
    console.log('Photos will not be sent to a real server.');
    console.log('To disable demo mode, change DEMO_MODE = false in script.js');
    
    // Replace sendPhotoToServer function in demo mode
    const originalSendFunction = sendPhotoToServer;
    sendPhotoToServer = async function(photoBlob) {
        console.log('📸 Photo captured:', photoBlob);
        
        // Simulate network delay
        await new Promise(resolve => setTimeout(resolve, 2000));
        
        // Simulate server response (alternating success/fail for demo)
        const demoResult = {
            isAdult: Math.random() > 0.5, // 50/50 chance
            age: Math.floor(Math.random() * 30) + 15,
            message: Math.random() > 0.5 ? 
                'You are 18 years or older' : 
                'You must be 18 years or older'
        };
        
        console.log('✅ Result (demo):', demoResult);
        handleVerificationResult(demoResult);
    };
}

// Startup log
console.log('🎥 Age verification app loaded');
console.log('📱 Optimized for mobile and tablet devices');
