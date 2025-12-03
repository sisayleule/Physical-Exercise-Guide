const API_URL = 'http://localhost:3000/api';

// State
let exercises = [];
let isLoginMode = true;
let user = null;

// DOM Elements
const exerciseGrid = document.getElementById('exerciseGrid');
const authModal = document.getElementById('authModal');
const authTitle = document.getElementById('authTitle');
const authSwitch = document.getElementById('authSwitch');
const loginBtn = document.getElementById('loginBtn');
const registerBtn = document.getElementById('registerBtn');

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    fetchExercises();
    checkUserSession();
});

// Fetch Exercises
async function fetchExercises() {
    try {
        const res = await fetch(`${API_URL}/exercises`);
        exercises = await res.json();
        renderExercises(exercises);
    } catch (error) {
        console.error('Error fetching exercises:', error);
        exerciseGrid.innerHTML = '<p style="text-align:center; width:100%">Failed to load exercises. Ensure backend is running.</p>';
    }
}

// Render Exercises
function renderExercises(data) {
    exerciseGrid.innerHTML = '';
    data.forEach((ex, index) => {
        const card = document.createElement('div');
        card.className = 'card';
        card.style.animationDelay = `${index * 0.1}s`;

        // Create steps HTML
        const stepsHTML = ex.steps ? `
            <div class="exercise-steps">
                <h4>Step-by-Step Guide:</h4>
                <ol>
                    ${ex.steps.map(step => `<li>${step}</li>`).join('')}
                </ol>
            </div>
        ` : '';

        card.innerHTML = `
            <img src="${ex.image}" alt="${ex.title}" class="card-img">
            <div class="card-content">
                <div class="card-header">
                    <h3 class="card-title">${ex.title}</h3>
                    <span class="card-category">${ex.category}</span>
                </div>
                <p class="card-desc">${ex.description}</p>
                ${stepsHTML}
                <div class="card-actions">
                    <button class="download-btn" onclick="downloadExercisePDF(${ex.id}, '${ex.title.replace(/'/g, "\\'")}')">  
                        <i class="fas fa-download"></i> Download Guide
                    </button>
                    <button class="fav-btn" onclick="toggleFav(this)">
                        <i class="fas fa-heart"></i>
                    </button>
                </div>
            </div>
        `;
        exerciseGrid.appendChild(card);
    });
}

// Filter Logic
function filterExercises(category) {
    document.querySelectorAll('.filter-btn').forEach(btn => {
        btn.classList.remove('active');
        if (btn.innerText === category) btn.classList.add('active');
    });

    if (category === 'All') {
        renderExercises(exercises);
    } else {
        const filtered = exercises.filter(ex => ex.category === category);
        renderExercises(filtered);
    }
}

// Auth Modal Logic
function openAuthModal(mode = 'login') {
    isLoginMode = (mode === 'login');
    authTitle.innerText = isLoginMode ? 'Login' : 'Register';
    authSwitch.innerText = isLoginMode ? "Don't have an account? Register" : "Already have an account? Login";
    authModal.classList.add('show');
}

function closeAuthModal() {
    authModal.classList.remove('show');
}

function toggleAuthMode() {
    isLoginMode = !isLoginMode;
    authTitle.innerText = isLoginMode ? 'Login' : 'Register';
    authSwitch.innerText = isLoginMode ? "Don't have an account? Register" : "Already have an account? Login";
}

// Handle Login/Register

// Session Management
function checkUserSession() {
    const savedUser = localStorage.getItem('user');
    if (savedUser) {
        user = JSON.parse(savedUser);
        updateAuthUI();
    }
}

function updateAuthUI() {
    if (user) {
        // Hide login button, change register to logout
        if (loginBtn) loginBtn.style.display = 'none';
        if (registerBtn) {
            registerBtn.innerText = 'Logout';
            registerBtn.onclick = logout;
            registerBtn.style.background = 'linear-gradient(90deg, #ff4d4d, #4d79ff)';
        }
    } else {
        // Show both login and register buttons
        if (loginBtn) {
            loginBtn.style.display = 'inline-block';
            loginBtn.onclick = () => openAuthModal('login');
        }
        if (registerBtn) {
            registerBtn.innerText = 'Register';
            registerBtn.onclick = () => openAuthModal('register');
            registerBtn.style.background = 'linear-gradient(90deg, #4d79ff, #ff4d4d)';
        }
    }
}

function logout() {
    user = null;
    localStorage.removeItem('user');
    localStorage.removeItem('token');
    updateAuthUI();
    alert('✅ Logged out successfully!');
}

// Utility Functions
function scrollToSection(id) {
    const element = document.getElementById(id);
    if (element) {
        element.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
}

function toggleTheme() {
    const body = document.body;
    const currentTheme = body.getAttribute('data-theme');
    const newTheme = currentTheme === 'light' ? 'dark' : 'light';
    body.setAttribute('data-theme', newTheme);

    const icon = document.querySelector('.nav-links .fa-moon, .nav-links .fa-sun');
    if (newTheme === 'light') {
        icon.classList.replace('fa-moon', 'fa-sun');
    } else {
        icon.classList.replace('fa-sun', 'fa-moon');
    }
}

function toggleFav(btn) {
    btn.classList.toggle('active');
}

// PDF Generation Function
async function downloadExercisePDF(exerciseId, exerciseTitle) {
    try {
        // Show loading state
        const downloadBtn = event.target.closest('.download-btn');
        const originalHTML = downloadBtn.innerHTML;
        downloadBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Downloading...';
        downloadBtn.disabled = true;

        // Fetch from backend API
        const response = await fetch(`${API_URL}/download?id=${exerciseId}`);
        
        if (!response.ok) {
            throw new Error('Download failed');
        }

        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        
        const link = document.createElement('a');
        link.href = url;
        link.download = `${exerciseTitle.replace(/[^a-z0-9]/gi, '_')}_Guide.html`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        window.URL.revokeObjectURL(url);

        // Reset button
        downloadBtn.innerHTML = originalHTML;
        downloadBtn.disabled = false;

        // Show success message
        showNotification(`✅ ${exerciseTitle} guide downloaded successfully!`, 'success');
    } catch (error) {
        console.error('Download error:', error);
        showNotification('❌ Download failed. Please try again.', 'error');
        
        // Reset button on error
        const downloadBtn = event.target.closest('.download-btn');
        if (downloadBtn) {
            downloadBtn.innerHTML = '<i class="fas fa-download"></i> Download Guide';
            downloadBtn.disabled = false;
        }
    }
}

// Notification helper
function showNotification(message, type = 'info') {
    const notification = document.createElement('div');
    notification.className = `notification notification-${type}`;
    notification.textContent = message;
    notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        background: ${type === 'success' ? 'linear-gradient(135deg, #4caf50, #45a049)' : 'linear-gradient(135deg, #f44336, #e53935)'};
        color: white;
        padding: 15px 25px;
        border-radius: 10px;
        box-shadow: 0 5px 20px rgba(0,0,0,0.3);
        z-index: 10000;
        animation: slideIn 0.3s ease-out;
        font-weight: 500;
    `;
    
    document.body.appendChild(notification);
    
    setTimeout(() => {
        notification.style.animation = 'slideOut 0.3s ease-out';
        setTimeout(() => notification.remove(), 300);
    }, 3000);
}
