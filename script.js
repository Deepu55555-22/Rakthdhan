const userSessionKey = 'userSession';

const getById = (id) => document.getElementById(id);

const isValidPassword = (password) => {
    return password.length >= 8 &&
           /[a-z]/.test(password) &&
           /[A-Z]/.test(password) &&
           /\d/.test(password) &&
           /[!@#$%^&*]/.test(password);
};

const calculateAgeFromDob = (year, month, day) => {
    if (!year || !month || !day) {
        return null;
    }

    const dob = new Date(year, month - 1, day);
    if (Number.isNaN(dob.getTime())) {
        return null;
    }

    const today = new Date();
    let age = today.getFullYear() - dob.getFullYear();
    const monthDiff = today.getMonth() - dob.getMonth();
    const dayDiff = today.getDate() - dob.getDate();

    if (monthDiff < 0 || (monthDiff === 0 && dayDiff < 0)) {
        age -= 1;
    }

    return age;
};

const updateAgeField = () => {
    const year = getById('dob-year').value;
    const month = getById('dob-month').value;
    const day = getById('dob-day').value;
    const ageInput = getById('age');
    const ageNote = getById('age-note');

    if (!ageInput || !ageNote) {
        return;
    }

    const age = calculateAgeFromDob(year, month, day);

    if (Number.isInteger(age) && age >= 0) {
        ageInput.value = age;
        ageNote.style.display = age < 18 ? 'block' : 'none';
    } else {
        ageInput.value = '';
        ageNote.style.display = 'none';
    }

    // Enable/disable submit button based on age
    const submitBtn = getById('register-form').querySelector('button[type="submit"]');
    if (submitBtn) {
        submitBtn.disabled = !(Number.isInteger(age) && age >= 18);
    }
};

const initAgeCalculation = () => {
    const yearSelect = getById('dob-year');
    const monthSelect = getById('dob-month');
    const daySelect = getById('dob-day');
    if (!yearSelect || !monthSelect || !daySelect) {
        return;
    }

    // Populate years
    const currentYear = new Date().getFullYear();
    for (let year = currentYear; year >= 1900; year--) {
        const option = document.createElement('option');
        option.value = year;
        option.textContent = year;
        yearSelect.appendChild(option);
    }

    // Populate months
    const months = [
        'January', 'February', 'March', 'April', 'May', 'June',
        'July', 'August', 'September', 'October', 'November', 'December'
    ];
    months.forEach((month, index) => {
        const option = document.createElement('option');
        option.value = index + 1;
        option.textContent = month;
        monthSelect.appendChild(option);
    });

    // Populate days initially 1-31
    for (let day = 1; day <= 31; day++) {
        const option = document.createElement('option');
        option.value = day;
        option.textContent = day;
        daySelect.appendChild(option);
    }

    // Function to update days based on month and year
    const updateDays = () => {
        const selectedYear = yearSelect.value;
        const selectedMonth = monthSelect.value;
        if (!selectedYear || !selectedMonth) {
            return;
        }
        const daysInMonth = new Date(selectedYear, selectedMonth, 0).getDate();
        daySelect.innerHTML = '<option value="">Day</option>';
        for (let day = 1; day <= daysInMonth; day++) {
            const option = document.createElement('option');
            option.value = day;
            option.textContent = day;
            daySelect.appendChild(option);
        }
        // If current selected day is greater than days in month, reset
        if (daySelect.value > daysInMonth) {
            daySelect.value = '';
        }
    };

    yearSelect.addEventListener('change', updateDays);
    monthSelect.addEventListener('change', updateDays);

    // Add listeners for age calculation
    yearSelect.addEventListener('change', updateAgeField);
    monthSelect.addEventListener('change', updateAgeField);
    daySelect.addEventListener('change', updateAgeField);

    updateAgeField();
};

const initRegisterForm = () => {
    const form = getById('register-form');
    if (!form) {
        return;
    }

    // Real-time password validation
    const passwordInput = getById('register-password');
    const passwordError = getById('password-error');
    const confirmInput = getById('confirm-password');
    const confirmError = getById('confirm-error');

    passwordInput.addEventListener('input', () => {
        const password = passwordInput.value;
        if (password && !isValidPassword(password)) {
            passwordError.textContent = 'Password must be at least 8 characters with uppercase, lowercase, number, and special character.';
            passwordError.style.display = 'block';
        } else {
            passwordError.style.display = 'none';
        }
        // Also check confirm if it's filled
        if (confirmInput.value) {
            confirmInput.dispatchEvent(new Event('input'));
        }
    });

    confirmInput.addEventListener('input', () => {
        const password = passwordInput.value;
        const confirm = confirmInput.value;
        if (confirm && password !== confirm) {
            confirmError.textContent = 'Passwords do not match.';
            confirmError.style.display = 'block';
        } else {
            confirmError.style.display = 'none';
        }
    });

    form.addEventListener('submit', async (event) => {
        event.preventDefault();

        const age = parseInt(getById('age').value, 10);
        if (Number.isNaN(age) || age < 18) {
            alert('You must be at least 18 years old to donate blood.');
            return;
        }

        const password = getById('register-password').value;
        const confirmPassword = getById('confirm-password').value;

        if (password !== confirmPassword) {
            alert('Passwords do not match.');
            return;
        }

        if (!isValidPassword(password)) {
            alert('Password must be at least 8 characters long and contain at least one uppercase letter, one lowercase letter, one number, and one special character (!@#$%^&*).');
            return;
        }

        const payload = {
            firstName: getById('first-name').value.trim(),
            lastName: getById('last-name').value.trim(),
            email: getById('register-email').value.trim(),
            phone: getById('register-phone').value.trim(),
            dateOfBirth: `${getById('dob-year').value}-${String(getById('dob-month').value).padStart(2, '0')}-${String(getById('dob-day').value).padStart(2, '0')}`,
            age,
            blood: getById('blood-type').value,
            state: getById('state').value,
            city: getById('city').value,
            password: getById('register-password').value
        };

        try {
            const response = await fetch('http://localhost:5000/register', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });

            const result = await response.json();
            if (result.success) {
                alert('Registration successful! Please login.');
                window.location.href = 'login.html';
            } else {
                alert(result.message || 'Registration failed.');
            }
        } catch (error) {
            alert('Unable to connect to the registration server.');
        }
    });
};

const initLoginForm = () => {
    const form = getById('login-form');
    if (!form) {
        return;
    }

    form.addEventListener('submit', async (event) => {
        event.preventDefault();

        const email = getById('login-email').value.trim();
        const password = getById('login-password').value;

        try {
            const response = await fetch('http://localhost:5000/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email, password })
            });

            const result = await response.json();
            if (result.success) {
                const userSession = {
                    loggedIn: true,
                    email: result.user.email || '',
                    firstName: result.user.firstName || '',
                    lastName: result.user.lastName || '',
                    blood: result.user.blood || '',
                    state: result.user.state || '',
                    city: result.user.city || '',
                    phone: result.user.phone || ''
                };
                localStorage.setItem(userSessionKey, JSON.stringify(userSession));
                window.location.href = 'dashboard.html';
            } else {
                alert(result.message || 'Invalid email or password.');
            }
        } catch (error) {
            alert('Unable to connect to the login server.');
        }
    });
};

const DEMAND_SAMPLE_DATA = [
    { country: 'India', state: 'Andhra Pradesh', bloodGroup: 'O+', count: 8 },
    { country: 'India', state: 'Telangana', bloodGroup: 'A+', count: 4 },
    { country: 'USA', state: 'California', bloodGroup: 'B+', count: 7 },
    { country: 'UK', state: 'England', bloodGroup: 'AB-', count: 1 }
];

const DEMAND_EMOJI = {
    High: '🔴',
    Medium: '🟡',
    Low: '🟢'
};

const getDemandLevel = (count) => {
    if (count > 5) return 'High';
    if (count >= 3) return 'Medium';
    return 'Low';
};

const mapStateToCountry = (state) => {
    const normalized = state?.trim().toLowerCase();
    const indiaStates = [
        'andhra pradesh', 'telangana', 'karnataka', 'maharashtra', 'tamil nadu',
        'kerala', 'rajasthan', 'up', 'uttar pradesh', 'west bengal', 'bihar', 'punjab'
    ];
    if (!normalized) return 'India';
    if (indiaStates.includes(normalized)) return 'India';
    if (normalized === 'england') return 'UK';
    if (normalized === 'california') return 'USA';
    return 'India';
};

const initDashboardGuard = () => {
    if (!window.location.pathname.endsWith('dashboard.html')) {
        return;
    }

    const user = JSON.parse(localStorage.getItem(userSessionKey) || 'null');
    if (!user || !user.loggedIn) {
        window.location.href = 'login.html';
    }
};

const loadBloodDemandPrediction = async () => {
    if (!window.location.pathname.endsWith('dashboard.html')) {
        return;
    }

    const tableBody = getById('demand-prediction-table')?.querySelector('tbody');
    const summaryEl = getById('demand-prediction-summary');
    if (!tableBody || !summaryEl) {
        return;
    }

    const renderRows = (items) => {
        tableBody.innerHTML = items.map((item) => {
            const level = getDemandLevel(item.count);
            return `
                <tr>
                    <td>${item.country}</td>
                    <td>${item.state}</td>
                    <td>${item.bloodGroup}</td>
                    <td class="demand-cell ${level.toLowerCase()}">${DEMAND_EMOJI[level]} ${level}</td>
                </tr>
            `;
        }).join('');

        const sentences = items.map((item) => {
            const level = getDemandLevel(item.count).toLowerCase();
            return `${item.bloodGroup} blood group has ${level} demand in ${item.state}, ${item.country}`;
        });

        summaryEl.textContent = sentences.slice(0, 3).join('. ') + '. Based on this data, donors in these regions are encouraged to donate soon.';
    };

    try {
        const response = await fetch('http://localhost:5000/blood-demand-prediction');
        if (!response.ok) {
            throw new Error(`HTTP ${response.status}`);
        }
        const result = await response.json();
        if (!result.success || !Array.isArray(result.demand) || result.demand.length === 0) {
            throw new Error('No demand data');
        }

        const demandItems = result.demand.map((item) => ({
            country: item.country || mapStateToCountry(item.state),
            state: item.state || 'Unknown',
            bloodGroup: item.bloodGroup || 'Unknown',
            count: item.count ?? 0
        }));

        renderRows(demandItems);
    } catch (error) {
        renderRows(DEMAND_SAMPLE_DATA);
    }
};

const statesCitiesData = {
    'Andhra Pradesh': ['Anantapur', 'Chittoor', 'Guntur', 'Krishna', 'Kurnool', 'Nellore'],
    'Arunachal Pradesh': ['Tawang', 'Papum Pare'],
    'Assam': ['Guwahati', 'Dibrugarh', 'Silchar'],
    'Bihar': ['Patna', 'Gaya', 'Bhagalpur'],
    'Chhattisgarh': ['Raipur', 'Bilaspur', 'Durg'],
    'Goa': ['North Goa', 'South Goa'],
    'Gujarat': ['Ahmedabad', 'Surat', 'Vadodara', 'Rajkot'],
    'Haryana': ['Gurgaon', 'Faridabad', 'Panipat'],
    'Himachal Pradesh': ['Shimla', 'Kullu'],
    'Jharkhand': ['Ranchi', 'Jamshedpur'],
    'Karnataka': ['Bangalore', 'Mysore', 'Mangalore'],
    'Kerala': ['Kochi', 'Trivandrum', 'Kozhikode'],
    'Madhya Pradesh': ['Bhopal', 'Indore'],
    'Maharashtra': ['Mumbai', 'Pune', 'Nagpur'],
    'Manipur': ['Imphal'],
    'Meghalaya': ['Shillong'],
    'Mizoram': ['Aizawl'],
    'Nagaland': ['Kohima'],
    'Odisha': ['Bhubaneswar', 'Cuttack'],
    'Punjab': ['Amritsar', 'Ludhiana'],
    'Rajasthan': ['Jaipur', 'Udaipur', 'Jodhpur'],
    'Sikkim': ['Gangtok'],
    'Tamil Nadu': ['Chennai', 'Coimbatore', 'Madurai'],
    'Telangana': ['Hyderabad', 'Warangal'],
    'Tripura': ['Agartala'],
    'Uttar Pradesh': ['Lucknow', 'Kanpur', 'Varanasi'],
    'Uttarakhand': ['Dehradun'],
    'West Bengal': ['Kolkata', 'Howrah']
};

const initStateCityDropdowns = (stateSelectId = 'state', citySelectId = 'city') => {
    const stateSelect = getById(stateSelectId);
    const citySelect = getById(citySelectId);
    if (!stateSelect || !citySelect) {
        return;
    }

    const defaultStateOption = '<option value="">Select State</option>';
    const defaultCityOption = '<option value="">Select City</option>';
    stateSelect.innerHTML = defaultStateOption;
    citySelect.innerHTML = defaultCityOption;
    citySelect.disabled = true;

    Object.keys(statesCitiesData).forEach((state) => {
        const option = document.createElement('option');
        option.value = state;
        option.textContent = state;
        stateSelect.appendChild(option);
    });

    stateSelect.addEventListener('change', () => {
        const selectedState = stateSelect.value;
        citySelect.innerHTML = defaultCityOption;
        citySelect.disabled = true;

        if (!selectedState) {
            return;
        }

        statesCitiesData[selectedState].forEach((city) => {
            const option = document.createElement('option');
            option.value = city;
            option.textContent = city;
            citySelect.appendChild(option);
        });

        citySelect.disabled = false;
    });
};

const init = () => {
    initLoginForm();
    initAgeCalculation();
    initRegisterForm();
    initStateCityDropdowns();
    initDashboardGuard();
};

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
} else {
    init();
}
