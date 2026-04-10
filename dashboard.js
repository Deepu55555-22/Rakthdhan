// Motivational quotes data
const motivationalQuotes = [
    {
        quote: "Every time you donate blood, you're giving someone a second chance at life. Your generosity could be the miracle a family is praying for.",
        author: "Indian Red Cross Society"
    },
    {
        quote: "Imagine the joy on a mother's face when she sees her child survive because of your blood. That's the power of your donation.",
        author: "Blood Donor Community"
    },
    {
        quote: "Your blood carries hope, courage, and life itself. In the darkest moments, you're the light that guides someone back to their loved ones.",
        author: "Anonymous Donor"
    },
    {
        quote: "A single donation can save three lives, but the love and compassion you share touches countless hearts. You're not just giving blood—you're giving hope.",
        author: "World Health Organization"
    },
    {
        quote: "Think of the families reunited, the children who get to grow up, the dreams that continue—all because of your selfless act of love.",
        author: "Red Cross Society"
    }
];

let currentQuoteIndex = 0;

function initializeQuotes() {
    updateQuoteDisplay();
    setupQuoteNavigation();
}

function updateQuoteDisplay() {
    const quoteElement = document.getElementById('daily-quote');
    const authorElement = quoteElement.nextElementSibling;
    const counterElement = document.getElementById('quote-counter');

    quoteElement.textContent = `"${motivationalQuotes[currentQuoteIndex].quote}"`;
    authorElement.textContent = `- ${motivationalQuotes[currentQuoteIndex].author}`;
    counterElement.textContent = `${currentQuoteIndex + 1} / ${motivationalQuotes.length}`;
}

function setupQuoteNavigation() {
    const prevBtn = document.getElementById('prev-quote');
    const nextBtn = document.getElementById('next-quote');

    prevBtn.addEventListener('click', () => {
        currentQuoteIndex = (currentQuoteIndex - 1 + motivationalQuotes.length) % motivationalQuotes.length;
        updateQuoteDisplay();
    });

    nextBtn.addEventListener('click', () => {
        currentQuoteIndex = (currentQuoteIndex + 1) % motivationalQuotes.length;
        updateQuoteDisplay();
    });
}

// Initialize dashboard when DOM is loaded
document.addEventListener('DOMContentLoaded', async function() {
    // Check authentication (then continue only if authenticated)
    const authenticated = await checkAuthentication();
    if (!authenticated) return;

    // Load user data
    loadUserData();

    // Initialize quotes
    initializeQuotes();

    // Initialize charts
    initializeCharts();

    // Setup event listeners
    setupEventListeners();
});

async function checkAuthentication() {
    const session = localStorage.getItem('userSession');
    if (!session) {
        window.location.href = 'login.html';
        return false;
    }

    let sessionData;
    try {
        sessionData = JSON.parse(session);
    } catch (e) {
        localStorage.removeItem('userSession');
        window.location.href = 'login.html';
        return false;
    }

    if (!sessionData.loggedIn || !sessionData.email) {
        localStorage.removeItem('userSession');
        window.location.href = 'login.html';
        return false;
    }

    try {
        const response = await fetch(`http://localhost:5000/user/${encodeURIComponent(sessionData.email)}`);
        if (!response.ok) {
            localStorage.removeItem('userSession');
            window.location.href = 'login.html';
            return false;
        }

        const userData = await response.json();
        if (!userData || !userData.email) {
            localStorage.removeItem('userSession');
            window.location.href = 'login.html';
            return false;
        }

        // Refresh localStorage data with authoritative DB state
        localStorage.setItem('userSession', JSON.stringify({
            ...sessionData,
            ...userData,
            loggedIn: true
        }));
        return true;
    } catch (error) {
        console.error('Auth validation request failed:', error);
        localStorage.removeItem('userSession');
        window.location.href = 'login.html';
        return false;
    }
}

// Debug function to check localStorage content
function debugDashboard() {
    console.log('=== RAKTHDHAN DEBUG INFO ===');
    const session = localStorage.getItem('userSession');
    console.log('Raw localStorage.userSession:', session);
    
    if (session) {
        try {
            const data = JSON.parse(session);
            console.log('Parsed userSession:', data);
            console.table({
                'LoggedIn': data.loggedIn,
                'Email': data.email,
                'First Name': data.firstName || '(empty)',
                'Last Name': data.lastName || '(empty)',
                'Blood Group': data.blood || '(empty)',
                'Address': data.address || '(empty)',
                'Total Donations': data.totalDonations || '(empty)'
            });
        } catch (e) {
            console.error('Failed to parse userSession:', e);
        }
    } else {
        console.warn('No userSession found in localStorage!');
    }
    console.log('=== END DEBUG ===');
}

// Make debug function global
window.debugDashboard = debugDashboard;

// Helper function to display user data
function displayUserData(userData) {
    if (!userData) return;
    
    console.log('Displaying user data:', userData);
    
    // Display name - use email as fallback if name is not available
    const firstName = userData.firstName || '';
    const lastName = userData.lastName || '';
    let fullName = `${firstName} ${lastName}`.trim();
    
    // If we don't have a name but have email, use email
    if (!fullName && userData.email) {
        fullName = userData.email.split('@')[0]; // Use part before @ as display name
    }
    
    document.getElementById('user-name').textContent = fullName || 'Donor';
    
    // Display blood group
    const bloodGroup = userData.blood || userData.bloodGroup || '';
    document.getElementById('blood-group').textContent = bloodGroup || 'Please update your profile';
    
    // Display location/address
    const city = userData.city || '';
    const state = userData.state || '';
    let location = '';
    if (city && state) {
        location = `${city}, ${state}`;
    } else if (city) {
        location = city;
    } else if (state) {
        location = state;
    }
    document.getElementById('location').textContent = location || 'Please add your location';
    const summaryBloodGroup = document.getElementById('summary-blood-group');
    if (summaryBloodGroup) summaryBloodGroup.textContent = bloodGroup || 'Not set';
    const summaryLocation = document.getElementById('summary-location');
    if (summaryLocation) summaryLocation.textContent = location || 'Please add your location';
    
    // Update welcome message
    const welcomeMessage = document.getElementById('welcome-message');
    if (welcomeMessage && firstName) {
        welcomeMessage.textContent = `Welcome back, ${firstName}!`;
    } else if (welcomeMessage) {
        welcomeMessage.textContent = 'Welcome to Your Dashboard';
    }
    
    // Update donation data
    updateDonationData(userData);
}

// Helper function to update donation-related data
function updateDonationData(userData) {
    if (!userData) return;
    
    const lastDonation = userData.lastDonation;
    const totalDonations = userData.totalDonations || 0;

    if (lastDonation) {
        document.getElementById('last-donation').textContent = formatDate(lastDonation);

        // Calculate next eligible date (56 days after last donation)
        const lastDonationDate = new Date(lastDonation);
        const nextEligibleDate = new Date(lastDonationDate);
        nextEligibleDate.setDate(lastDonationDate.getDate() + 56);

        document.getElementById('next-eligible').textContent = formatDate(nextEligibleDate.toISOString().split('T')[0]);

        // Calculate days remaining
        const today = new Date();
        const daysRemaining = Math.max(0, Math.ceil((nextEligibleDate - today) / (1000 * 60 * 60 * 24)));
        document.getElementById('days-remaining').textContent = daysRemaining + ' days';
    } else {
        document.getElementById('last-donation').textContent = 'No donations yet';
        document.getElementById('next-eligible').textContent = 'Eligible now';
        document.getElementById('days-remaining').textContent = '0 days';
    }

    document.getElementById('total-donations').textContent = totalDonations;
    const summaryTotal = document.getElementById('summary-total-donations');
    if (summaryTotal) summaryTotal.textContent = totalDonations;
    const summaryNextEligible = document.getElementById('summary-next-eligible');
    if (summaryNextEligible) summaryNextEligible.textContent = document.getElementById('next-eligible').textContent;
    updateBadges(totalDonations);
}

function loadUserData() {
    const session = localStorage.getItem('userSession');
    console.log('User session from localStorage:', session);
    
    if (!session) {
        window.location.href = 'login.html';
        return;
    }

    try {
        const sessionData = JSON.parse(session);
        if (!sessionData.loggedIn) {
            window.location.href = 'login.html';
            return;
        }

        // Display localStorage data immediately
        displayUserData(sessionData);

        const email = sessionData.email;

        // Fetch fresh user data from backend API in background
        fetch(`http://localhost:5000/user/${email}`)
            .then(response => {
                if (!response.ok) {
                    console.log('API response status:', response.status);
                    throw new Error(`HTTP error! status: ${response.status}`);
                }
                return response.json();
            })
            .then(userData => {
                console.log('Successfully fetched user data from API:', userData);
                // Update display with fresh API data
                displayUserData(userData);
            })
            .catch(error => {
                console.error('Error fetching from API:', error);
                console.log('Keeping localStorage data. Make sure backend is running at http://localhost:5000');
            });
    } catch (e) {
        console.error('Error parsing session:', e);
        window.location.href = 'login.html';
    }
}

function formatDate(dateString) {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
    });
}

function updateBadges(totalDonations) {
    // Badge criteria and progress
    const badges = {
        'first-donation': { threshold: 1, progress: Math.min(totalDonations / 1 * 100, 100) },
        'regular-donor': { threshold: 3, progress: Math.min(totalDonations / 3 * 100, 100) },
        'hero-donor': { threshold: 10, progress: Math.min(totalDonations / 10 * 100, 100) },
        'lifesaver': { threshold: 25, progress: Math.min(totalDonations / 25 * 100, 100) }
    };

    let earnedBadges = 0;
    let nextBadge = null;

    Object.keys(badges).forEach(badgeId => {
        const badgeElement = document.getElementById(badgeId);
        const progressElement = document.getElementById(`${badgeId}-progress`);
        const isEarned = totalDonations >= badges[badgeId].threshold;

        if (isEarned) {
            badgeElement.classList.add('active', 'earned');
            earnedBadges++;
        } else {
            badgeElement.classList.remove('active', 'earned');
            if (!nextBadge) nextBadge = badgeId;
        }

        // Update progress bar
        if (progressElement) {
            progressElement.style.width = `${badges[badgeId].progress}%`;
        }
    });

    // Update badge message
    const badgeMessage = document.getElementById('badge-message');
    if (badgeMessage) {
        if (earnedBadges === Object.keys(badges).length) {
            badgeMessage.textContent = 'Congratulations! You\'ve earned all badges. You\'re a true life saver!';
        } else if (nextBadge) {
            const remaining = badges[nextBadge].threshold - totalDonations;
            badgeMessage.textContent = `You're ${remaining} donation${remaining > 1 ? 's' : ''} away from your next badge: ${nextBadge.replace('-', ' ').replace(/\b\w/g, l => l.toUpperCase())}!`;
        } else {
            badgeMessage.textContent = 'Keep donating to unlock more achievements!';
        }
    }
}

function initializeCharts() {
    // State-wise blood requirements for major Indian states
    const ctx = document.getElementById('requirementsChart').getContext('2d');

    const stateRequirements = {
        labels: ['Maharashtra', 'Uttar Pradesh', 'Karnataka', 'Tamil Nadu', 'Gujarat', 'Rajasthan', 'West Bengal', 'Andhra Pradesh', 'Telangana', 'Delhi'],
        datasets: [{
            label: 'Blood Units Required',
            data: [450, 380, 320, 290, 250, 220, 200, 180, 160, 140],
            backgroundColor: 'rgba(220, 53, 69, 0.8)',
            borderColor: 'rgba(220, 53, 69, 1)',
            borderWidth: 1
        }]
    };

    new Chart(ctx, {
        type: 'bar',
        data: stateRequirements,
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
                y: {
                    beginAtZero: true,
                    title: {
                        display: true,
                        text: 'Units Required'
                    }
                },
                x: {
                    title: {
                        display: true,
                        text: 'Indian States'
                    }
                }
            },
            plugins: {
                legend: {
                    display: false
                },
                title: {
                    display: true,
                    text: 'Current Blood Requirements by Indian States'
                }
            }
        }
    });
}

function setupEventListeners() {
    // Logout functionality
    const logoutBtn = document.getElementById('logout-btn');
    const logoutAction = document.getElementById('logout-action');

    if (logoutBtn) {
        logoutBtn.addEventListener('click', handleLogout);
    }

    if (logoutAction) {
        logoutAction.addEventListener('click', handleLogout);
    }
}

function handleLogout() {
    // Clear any stored session data
    localStorage.removeItem('userSession');
    sessionStorage.removeItem('userSession');

    // Redirect to login page
    window.location.href = 'login.html';
}