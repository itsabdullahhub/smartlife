document.addEventListener('DOMContentLoaded', () => {

    // Time-based greeting dynamically
    const greetingText = document.getElementById('greetingText');
    const hour = new Date().getHours();
    if (hour < 12) greetingText.innerHTML = "Good Morning, User 👋";
    else if (hour < 18) greetingText.innerHTML = "Good Afternoon, User 👋";
    else greetingText.innerHTML = "Good Evening, User 👋";

    // Theme Toggle Logic
    const themeToggleBtn = document.getElementById('themeToggle');
    const themeText = document.getElementById('themeText');

    themeToggleBtn.addEventListener('click', () => {
        document.body.classList.toggle('dark-mode');
        if (document.body.classList.contains('dark-mode')) {
            themeToggleBtn.innerHTML = '<i class="fa-solid fa-sun"></i><span id="themeText">Light Mode</span>';
        } else {
            themeToggleBtn.innerHTML = '<i class="fa-solid fa-moon"></i><span id="themeText">Dark Mode</span>';
        }
    });

    // Navigation Logic
    const navItems = document.querySelectorAll('.nav-item');
    const viewSections = document.querySelectorAll('.view-section');
    const aiSuggestion = document.getElementById('aiSuggestion');

    // AI Suggestions text mapping based on sections
    const suggestions = {
        'dashboard': 'AI Suggestion: Pay your electricity bill, it\'s due in 3 days.',
        'services': 'AI Suggestion: Looking for an electrician? 3 top-rated pros are within 2km.',
        'medicine': 'AI Suggestion: Remember to take Blood Pressure Med at 8:00 PM after food.',
        'bills': 'AI Suggestion: Add your internet bill to never miss a due date.',
        'docs': 'AI Suggestion: Your CNIC scan may be needed for recent bill verifications.',
        'about': 'AI Suggestion: Keep your profile up to date for personalized recommendations.'
    };

    let hasFetchedLocation = false;

    navItems.forEach(item => {
        item.addEventListener('click', (e) => {
            e.preventDefault();
            // Remove active from all nav
            navItems.forEach(nav => nav.classList.remove('active'));
            // Add active to clicked nav
            item.classList.add('active');

            // Hide all sections
            const targetId = item.getAttribute('data-view');
            viewSections.forEach(section => {
                section.classList.remove('active');
            });

            // Show target section
            document.getElementById(targetId).classList.add('active');

            // Update AI Suggestion based on view
            aiSuggestion.innerText = suggestions[targetId] || 'AI Suggestion: Stay safe and productive today!';
        });
    });

    // Mobile menu toggle placeholder log
    console.log("App Initialized successfully.");
});

// Function to switch view from dashboard cards
window.openSection = function (sectionId) {
    const navItem = document.querySelector(`.nav-item[data-view="${sectionId}"]`);
    if (navItem) {
        navItem.click(); // Trigger the click to handle both nav highlight and section toggle
    }
};

// Service chips click logic
const serviceChips = document.querySelectorAll('.service-chip');
let activeCategory = 'Electrician';
let currentSearchType = null; // 'auto' or 'manual'
let currentSearchVal = null; // Coordinates {lat, lng} or string 'Lahore'

serviceChips.forEach(chip => {
    chip.addEventListener('click', () => {
        serviceChips.forEach(c => c.classList.remove('active'));
        chip.classList.add('active');
        activeCategory = chip.innerText.trim();

        if (currentSearchType) {
            if (currentSearchType === 'auto') {
                loadGoogleMapAuto(currentSearchVal.lat, currentSearchVal.lng);
            } else {
                loadGoogleMapManual(currentSearchVal);
            }
        } else {
            document.getElementById('aiSuggestion').innerText = `AI Suggestion: Finding ${activeCategory}s near you...`;
            // Ask for location when a specific service is clicked to be opened
            if (typeof enableLocation === 'function') {
                enableLocation();
            }
        }
    });
});

// Location Logic
window.enableLocation = function () {
    const overlay = document.getElementById('mapOverlay');
    if (overlay) {
        overlay.innerHTML = '<div class="spinner"><i class="fa-solid fa-spinner fa-spin-pulse fa-3x mb-3 text-primary"></i></div><h3>Locating You...</h3>';
    }

    if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
            (position) => {
                const lat = position.coords.latitude;
                const lng = position.coords.longitude;
                currentSearchType = 'auto';
                currentSearchVal = { lat, lng };
                loadGoogleMapAuto(lat, lng);
            },
            (error) => {
                let errorMsg = "Location access denied or unavailable. Please enter manually.";
                if (error.code === 1) errorMsg = "Please allow location access in your browser settings to use auto-locate.";
                alert(errorMsg);
                // Reset to let them try manual
                if (overlay) {
                    overlay.innerHTML = `
                        <i class="fa-solid fa-map-location-dot fa-3x mb-3 text-primary"></i>
                        <h3>Interactive Map</h3>
                        <p>Allow location access or enter your location manually.</p>
                        <div class="input-group" style="width: 80%; max-width: 400px; margin-top: 1rem; display: flex; gap: 0.5rem; justify-content: center;">
                            <input type="text" id="manualLocation" class="form-control" placeholder="Enter your city or area (e.g. Lahore, Saddar)">
                            <button class="btn" onclick="useManualLocation()" style="width: auto;"><i class="fa-solid fa-search"></i></button>
                        </div>
                        <button class="btn mt-3" style="width: auto;" onclick="enableLocation()">Retry Auto Location</button>
                    `;
                }
            },
            { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
        );
    } else {
        alert("Geolocation is not supported by this browser.");
    }
};

window.useManualLocation = function () {
    const input = document.getElementById('manualLocation') ? document.getElementById('manualLocation').value : null;
    if (!input) {
        alert("Please enter a location first.");
        return;
    }

    currentSearchType = 'manual';
    currentSearchVal = input;

    const overlay = document.getElementById('mapOverlay');
    if (overlay) {
        overlay.innerHTML = '<div class="spinner"><i class="fa-solid fa-spinner fa-spin-pulse fa-3x mb-3 text-primary"></i></div><h3>Searching...</h3>';
    }

    setTimeout(() => {
        loadGoogleMapManual(input);
    }, 500);
};

let mapInstance = null; // not used for Google Maps natively but kept for tracking state if needed

function loadGoogleMapAuto(lat, lng) {
    const overlay = document.getElementById('mapOverlay');
    if (overlay) overlay.style.display = 'none';

    currentSearchType = 'auto';
    currentSearchVal = { lat, lng };

    // Show the nearby services on the map relative to coordinates
    const query = `${activeCategory} near ${lat},${lng}`;
    const src = `https://maps.google.com/maps?q=${encodeURIComponent(query)}&z=13&output=embed`;

    const mapContainer = document.querySelector('.map-placeholder');
    mapContainer.innerHTML = `<iframe width="100%" height="100%" frameborder="0" style="border:0;" allowfullscreen src="${src}"></iframe>`;

    document.getElementById('aiSuggestion').innerText = `AI Suggestion: Pinpointing your live location. Here are ${activeCategory}s nearby.`;

    displayProfiles();
}

function loadGoogleMapManual(locationStr) {
    const overlay = document.getElementById('mapOverlay');
    if (overlay) overlay.style.display = 'none';

    currentSearchType = 'manual';
    currentSearchVal = locationStr;

    // Show the nearby services on the manual location map
    const query = `${activeCategory} near ${locationStr}`;
    const src = `https://maps.google.com/maps?q=${encodeURIComponent(query)}&z=14&output=embed`;

    const mapContainer = document.querySelector('.map-placeholder');
    mapContainer.innerHTML = `<iframe width="100%" height="100%" frameborder="0" style="border:0;" allowfullscreen src="${src}"></iframe>`;

    document.getElementById('aiSuggestion').innerText = `AI Suggestion: Displaying map for ${locationStr}. Here are ${activeCategory}s in this area.`;

    displayProfiles();
}

function focusMapOn(name) {
    const overlay = document.getElementById('mapOverlay');
    if (overlay) overlay.style.display = 'none';

    let locationParam = '';
    if (currentSearchType === 'auto' && currentSearchVal) {
        locationParam = `${currentSearchVal.lat},${currentSearchVal.lng}`;
    } else if (currentSearchVal) {
        locationParam = currentSearchVal;
    } else {
        locationParam = 'Pakistan';
    }

    const query = `${name} ${activeCategory} near ${locationParam}`;
    const src = `https://maps.google.com/maps?q=${encodeURIComponent(query)}&z=15&output=embed`;

    const mapContainer = document.querySelector('.map-placeholder');
    mapContainer.innerHTML = `<iframe width="100%" height="100%" frameborder="0" style="border:0;" allowfullscreen src="${src}"></iframe>`;

    document.getElementById('aiSuggestion').innerText = `AI Suggestion: Showing location for ${name} on the map.`;

    // Scroll up to map
    document.querySelector('.map-container').scrollIntoView({ behavior: 'smooth' });
}

// Dummy profiles data
const dummyProfiles = {
    'Electrician': [
        { name: 'Ali Raza', price: 'Rs 500/hr', phone: '0300-1234567', rating: 4.8, distance: '1.2 km' },
        { name: 'Usman Tariq', price: 'Rs 600/hr', phone: '0321-7654321', rating: 4.5, distance: '2.5 km' },
        { name: 'Zeeshan Khan', price: 'Rs 450/hr', phone: '0333-9876543', rating: 4.9, distance: '3.0 km' }
    ],
    'Plumber': [
        { name: 'Kamran Ali', price: 'Rs 700/hr', phone: '0301-1122334', rating: 4.6, distance: '1.5 km' },
        { name: 'Bilal Ahmed', price: 'Rs 650/hr', phone: '0312-5566778', rating: 4.2, distance: '2.8 km' }
    ],
    'Doctor': [
        { name: 'Dr. Faisal', price: 'Rs 1500/visit', phone: '0300-9988776', rating: 4.9, distance: '1.0 km' },
        { name: 'Dr. Ayesha', price: 'Rs 2000/visit', phone: '0321-4433221', rating: 4.8, distance: '4.5 km' }
    ],
    'Mechanic': [
        { name: 'Imran Autos', price: 'Rs 1000/visit', phone: '0345-1212121', rating: 4.4, distance: '0.8 km' },
        { name: 'Shafiq Mechanic', price: 'Rs 800/visit', phone: '0333-3434343', rating: 4.5, distance: '3.2 km' }
    ],
    'Petrol Pump': [
        { name: 'PSO City Station', price: 'Standard Rates', phone: '042-1111111', rating: 4.3, distance: '0.5 km' },
        { name: 'Shell View', price: 'Standard Rates', phone: '042-2222222', rating: 4.6, distance: '2.1 km' }
    ],
    'Restaurant': [
        { name: 'Nawabi Karahi', price: 'Rs 1500/head', phone: '0300-1112223', rating: 4.7, distance: '0.4 km' },
        { name: 'Pizza Point', price: 'Rs 1000/head', phone: '0321-4445556', rating: 4.1, distance: '1.9 km' }
    ]
};

function displayProfiles() {
    const container = document.getElementById('profilesContainer');
    const grid = document.getElementById('profilesGrid');
    if (!container || !grid) return;

    // Get profiles for active category
    const profiles = dummyProfiles[activeCategory] || [];

    container.style.display = 'block';
    grid.innerHTML = '';

    if (profiles.length === 0) {
        grid.innerHTML = '<p class="text-muted" style="grid-column: span 3;">No providers found for this category nearby.</p>';
        return;
    }

    profiles.forEach(p => {
        grid.innerHTML += `
            <div class="card" style="cursor: pointer;" onclick="focusMapOn('${p.name}')">
                <div style="display: flex; align-items: center; gap: 1rem; margin-bottom: 1rem;">
                    <div style="width: 50px; height: 50px; background: rgba(99, 102, 241, 0.1); border-radius: 50%; display: flex; align-items: center; justify-content: center; color: var(--primary-color); font-size: 1.5rem; flex-shrink: 0;">
                        <i class="fa-solid fa-user"></i>
                    </div>
                    <div>
                        <h4 style="margin: 0; font-size: 1.1rem; color: var(--text-main);">${p.name}</h4>
                        <div style="color: #f59e0b; font-size: 0.9rem;">
                            <i class="fa-solid fa-star"></i> ${p.rating} &bull; <span style="color: var(--text-muted);">${p.distance}</span>
                        </div>
                    </div>
                </div>
                <div style="margin-bottom: 1rem; padding-bottom: 1rem; border-bottom: 1px solid var(--glass-border);">
                    <div style="display: flex; justify-content: space-between; margin-bottom: 0.5rem;">
                        <span style="color: var(--text-muted);"><i class="fa-solid fa-tag" style="margin-right: 0.5rem;"></i>Price</span>
                        <strong style="color: var(--text-main);">${p.price}</strong>
                    </div>
                    <div style="display: flex; justify-content: space-between;">
                        <span style="color: var(--text-muted);"><i class="fa-solid fa-phone" style="margin-right: 0.5rem;"></i>Contact</span>
                        <strong style="color: var(--text-main);">${p.phone}</strong>
                    </div>
                </div>
                <div style="display: flex; gap: 0.5rem;">
                    <button class="btn" style="flex: 1; border-radius: 2rem;" onclick="event.stopPropagation(); location.href='tel:${p.phone}'">
                        <i class="fa-solid fa-phone-volume"></i> Call Now
                    </button>
                    <button class="btn btn-secondary" style="flex: 1; border-radius: 2rem;" onclick="event.stopPropagation(); focusMapOn('${p.name}')">
                        <i class="fa-solid fa-map-pin"></i> Locate
                    </button>
                </div>
            </div>
        `;
    });
}
