/**
 * Admin Blood Request Management
 * Dashboard for viewing and managing blood requests
 */

const API_URL = 'http://localhost:5000';

// Load All Blood Requests (Admin)
async function loadAllRequests() {
    try {
        const response = await fetch(`${API_URL}/requests`);
        const body = await response.json();
        const requests = Array.isArray(body)
            ? body
            : (Array.isArray(body.requests) ? body.requests : []);

        if (!requests || requests.length === 0) {
            document.getElementById('all-requests-container').innerHTML = 
                '<p>No blood requests found.</p>';
            return;
        }

        // Store all requests for filtering
        allRequests = requests;
        
        // Populate dropdowns
        populateStateDropdown();

        displayAllRequests(requests);
        loadRequestStatistics();
    } catch (error) {
        console.error('Error loading requests:', error);
        document.getElementById('all-requests-container').innerHTML = 
            '<p style="color: #e74c3c;"><strong>⚠ Backend Connection Error</strong><br>Cannot connect to API at ' + API_URL + '<br><br>Make sure:<br>1. Backend server is running (node server.js)<br>2. MySQL is running<br>3. Port 5000 is accessible</p>';
    }
}

// Display All Requests (Pending/Approved only)
function displayAllRequests(requests) {
    // Filter to show only pending and approved requests
    const pendingRequests = requests.filter(r => {
        const status = getRequestField(r, 'status');
        return status === 'pending' || status === 'approved' || status === 'assigned';
    });
    
    const container = document.getElementById('all-requests-container');
    
    if (pendingRequests.length === 0) {
        container.innerHTML = '<p style="color: #999; text-align: center; padding: 30px;">No pending or approved requests.</p>';
        return;
    }
    
    const requestsHTML = pendingRequests.map(request => {
        const bloodType = getRequestField(request, 'bloodGroup', 'blood_type', 'blood') || 'N/A';
        const hospital = getRequestField(request, 'hospital', 'hospital_name') || 'Hospital';
        const email = getRequestField(request, 'email', 'requesterEmail', 'requester_email') || 'N/A';
        const phone = getRequestField(request, 'phone', 'contactPhone') || 'N/A';
        const userPhone = getRequestField(request, 'userPhone', 'user_phone') || 'N/A';
        const quantity = getRequestField(request, 'quantity', 'unitsNeeded', 'units') || 'N/A';
        const urgency = getRequestField(request, 'urgency') || 'Normal';
        const city = getRequestField(request, 'city') || 'City';
        const state = getRequestField(request, 'state') || 'State';
        const createdAt = getRequestField(request, 'created_at', 'createdAt') ? new Date(getRequestField(request, 'created_at', 'createdAt')).toLocaleDateString() : 'Unknown Date';
        const reason = getRequestField(request, 'reason', 'medicalCondition') || 'No reason provided';
        const requestId = getRequestField(request, 'id', 'requestId');
        const status = getRequestField(request, 'status') || 'pending';

        return `
        <div class="admin-request-card">
            <div class="request-header">
                <div>
                    <div class="blood-type-badge">${bloodType}</div>
                    <div class="request-details">
                        <p class="requester-email">${email}</p>
                        <p class="hospital-name">${hospital}</p>
                    </div>
                </div>
                <span class="status-indicator ${status}">${status.toUpperCase()}</span>
            </div>
            
            <div class="request-info">
                <table>
                    <tr>
                        <td><strong>📱 Contact Phone:</strong></td>
                        <td><a href="tel:${phone}" style="color: #4338ca; text-decoration: none; font-weight: 600;">${phone}</a></td>
                        <td><strong>📱 Registered Phone:</strong></td>
                        <td><a href="tel:${userPhone}" style="color: #16a34a; text-decoration: none; font-weight: 600;">${userPhone}</a></td>
                    </tr>
                    <tr>
                        <td><strong>Quantity:</strong></td>
                        <td>${quantity} units</td>
                        <td><strong>Urgency:</strong></td>
                        <td><span class="urgency-badge ${urgency}">${urgency}</span></td>
                    </tr>
                    <tr>
                        <td><strong>Location:</strong></td>
                        <td>${city}, ${state}</td>
                        <td><strong>Date:</strong></td>
                        <td>${createdAt}</td>
                    </tr>
                    <tr>
                        <td colspan="4"><strong>Reason:</strong> ${reason}</td>
                    </tr>
                </table>
            </div>

            <div class="request-actions">
                <button class="btn-primary" onclick="openCompleteModal('${requestId}')" style="width: 100%; padding: 12px;">
                    💉 Assign Donor
                </button>
                <select class="status-dropdown" data-request-id="${requestId}" data-current-status="${status}" onchange="updateRequestStatus(this)">
                    <option value="pending" ${status === 'pending' ? 'selected' : ''}>Pending</option>
                    <option value="approved" ${status === 'approved' ? 'selected' : ''}>Approved</option>
                    <option value="assigned" ${status === 'assigned' ? 'selected' : ''}>Assigned</option>
                    <option value="completed" ${status === 'completed' ? 'selected' : ''}>Completed</option>
                    <option value="cancelled" ${status === 'cancelled' ? 'selected' : ''}>Cancelled</option>
                </select>
            </div>
        </div>
    `;
    }).join('');

    container.innerHTML = requestsHTML;
}


// Update Request Status
async function updateRequestStatus(selectElement) {
    const requestId = selectElement.dataset.requestId;
    const newStatus = selectElement.value;
    const currentStatus = selectElement.dataset.currentStatus;

    if (newStatus === currentStatus) {
        return; // No change
    }

    try {
        const response = await fetch(`${API_URL}/request/${requestId}/status`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ status: newStatus })
        });

        const data = await response.json();

        if (data.success) {
            alert('✓ Request status updated successfully');
            selectElement.dataset.currentStatus = newStatus;
            loadAllRequests(); // Refresh the list
        } else {
            alert('Failed to update status');
            selectElement.value = currentStatus; // Revert
        }
    } catch (error) {
        console.error('Error updating request:', error);
        alert('Error updating request');
        selectElement.value = currentStatus; // Revert
    }
}

// Load Request Statistics
async function loadRequestStatistics() {
    try {
        const response = await fetch(`${API_URL}/requests-stats`);
        const body = await response.json();
        const stats = Array.isArray(body)
            ? body
            : (Array.isArray(body.stats) ? body.stats : []);

        if (!stats || stats.length === 0) return;

        const statsContainer = document.getElementById('requests-stats');
        if (!statsContainer) return;

        const statsHTML = stats.map(stat => `
            <div class="stat-card">
                <div class="stat-blood-type">${stat.blood_type}</div>
                <div class="stat-info">
                    <p><strong>Total:</strong> ${stat.total}</p>
                    <p><strong>Pending:</strong> <span style="color: #ff9800;">${stat.pending || 0}</span></p>
                    <p><strong>Fulfilled:</strong> <span style="color: #4caf50;">${stat.fulfilled || 0}</span></p>
                </div>
            </div>
        `).join('');

        statsContainer.innerHTML = statsHTML;
    } catch (error) {
        console.error('Error loading statistics:', error);
    }
}

// Helper to read request fields across backend payload variations
function getRequestField(request, ...keys) {
    for (const key of keys) {
        if (request && request[key] !== undefined && request[key] !== null) {
            return request[key];
        }
    }
    return undefined;
}

function parseRequestDate(request) {
    const dateValue = getRequestField(request, 'updatedAt', 'updated_at', 'createdAt', 'created_at');
    const parsedDate = new Date(dateValue);
    return isNaN(parsedDate.getTime()) ? null : parsedDate;
}

function findRequestById(requestId) {
    return allRequests.find(req => String(getRequestField(req, 'id', 'requestId')) === String(requestId));
}

// Store all requests and donors for filtering
let allRequests = [];
let allDonors = [];

// Load all donors from backend
async function loadAllDonors() {
    try {
        console.log('Fetching donors from:', `${API_URL}/users`);
        const response = await fetch(`${API_URL}/users`);
        
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        const body = await response.json();
        console.log('Donors response:', body);
        
        if (body.success && Array.isArray(body.users)) {
            allDonors = body.users;
            console.log(`✓ Loaded ${allDonors.length} donors`);
            populateStateDropdownFromDonors();
        } else if (Array.isArray(body)) {
            // Sometimes backend returns array directly
            allDonors = body;
            console.log(`✓ Loaded ${allDonors.length} donors (direct array)`);
            populateStateDropdownFromDonors();
        } else {
            console.error('Unexpected response format:', body);
        }
    } catch (error) {
        console.error('Error loading donors:', error);
        console.warn(`⚠ Could not fetch donors from ${API_URL}/users`);
    }
}

// Populate state dropdown from donors data
function populateStateDropdownFromDonors() {
    const states = [...new Set(allDonors.map(d => d.state))].filter(Boolean).sort();
    const stateSelect = document.getElementById('request-filter-state');
    
    stateSelect.innerHTML = '<option value="">Filter by State</option>';
    states.forEach(state => {
        const option = document.createElement('option');
        option.value = state;
        option.textContent = state;
        stateSelect.appendChild(option);
    });
}

// Populate state dropdown
function populateStateDropdown() {
    const states = [...new Set(allRequests.map(r => r.state))].filter(Boolean).sort();
    const stateSelect = document.getElementById('request-filter-state');
    
    stateSelect.innerHTML = '<option value="">Filter by State</option>';
    states.forEach(state => {
        const option = document.createElement('option');
        option.value = state;
        option.textContent = state;
        stateSelect.appendChild(option);
    });
}


// Display donors found from search
function displayDonorsFound(donors) {
    const container = document.getElementById('all-requests-container');
    
    if (!donors || donors.length === 0) {
        container.innerHTML = '<p style="color: #666; text-align: center; padding: 30px;">No donors found matching your criteria.</p>';
        return;
    }

    const donorsHTML = `
        <div style="background: #e8f5e9; padding: 20px; border-radius: 12px; margin-bottom: 20px; text-align: center;">
            <h3 style="color: #2e7d32; margin: 0 0 10px 0;">✓ Total Donors Found: <span style="font-size: 2em; color: #1976d2;">${donors.length}</span></h3>
            <p style="color: #555; margin: 0;">Matching your search criteria</p>
        </div>
        
        <div style="display: grid; gap: 12px;">
            ${donors.map(donor => `
                <div style="background: white; padding: 16px; border-radius: 10px; border-left: 4px solid #1976d2; box-shadow: 0 2px 4px rgba(0,0,0,0.1);">
                    <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 20px;">
                        <div>
                            <p style="margin: 0 0 8px 0; color: #666;"><strong>Name:</strong></p>
                            <p style="margin: 0 0 8px 0; color: #333;">${donor.firstName} ${donor.lastName}</p>
                            
                            <p style="margin: 8px 0; color: #666;"><strong>Blood Type:</strong></p>
                            <p style="margin: 0; color: #d32f2f; font-weight: bold; font-size: 1.2em;">${donor.blood}</p>
                        </div>
                        <div>
                            <p style="margin: 0 0 8px 0; color: #666;"><strong>Location:</strong></p>
                            <p style="margin: 0 0 8px 0; color: #333;">${donor.city}, ${donor.state}</p>
                            
                            <p style="margin: 8px 0; color: #666;"><strong>Contact:</strong></p>
                            <p style="margin: 0; color: #333;">📧 ${donor.email} | 📱 ${donor.phone}</p>
                        </div>
                    </div>
                </div>
            `).join('')}
        </div>
    `;

    container.innerHTML = donorsHTML;
}

// Apply filters - search for donors
function applyRequestFilters() {
    const bloodGroup = document.getElementById('request-filter-blood').value;
    const state = document.getElementById('request-filter-state').value;
    const city = document.getElementById('request-filter-city').value;

    if (!bloodGroup && !state && !city) {
        alert('Please select at least one filter criteria (Blood Group, State, or City)');
        return;
    }

    let filtered = allDonors;

    if (bloodGroup) {
        filtered = filtered.filter(d => d.blood === bloodGroup);
    }
    if (state) {
        filtered = filtered.filter(d => d.state === state);
    }
    if (city) {
        filtered = filtered.filter(d => d.city === city);
    }

    displayDonorsFound(filtered);
}

// Clear all filters and show message
function clearRequestFilters() {
    document.getElementById('request-filter-blood').value = '';
    document.getElementById('request-filter-state').value = '';
    document.getElementById('request-filter-city').value = '';
    document.getElementById('request-filter-city').disabled = true;
    
    document.getElementById('all-requests-container').innerHTML = 
        '<p style="color: #999; text-align: center; padding: 30px;">Select filters and click Search to find donors.</p>';
}

// Auto-refresh blood requests
function startAutoRefresh() {
    // Load requests immediately
    loadAllRequests();
    
    // Then load every 10 seconds
    autoRefreshInterval = setInterval(() => {
        loadAllRequests();
        console.log('[AUTO-REFRESH] Checking for new blood requests...');
    }, 10000);
    
    console.log('[AUTO-REFRESH] Started - checking every 10 seconds');
}

// Stop auto-refresh when leaving page
window.addEventListener('beforeunload', () => {
    if (autoRefreshInterval) {
        clearInterval(autoRefreshInterval);
    }
});

// Populate city dropdown based on selected state (for donors)
function populateCityDropdownForDonors() {
    const stateSelect = document.getElementById('request-filter-state');
    const citySelect = document.getElementById('request-filter-city');
    const selectedState = stateSelect.value;

    if (!selectedState) {
        citySelect.innerHTML = '<option value="">Filter by City</option>';
        citySelect.disabled = true;
        return;
    }

    const cities = [...new Set(
        allDonors
            .filter(d => d.state === selectedState)
            .map(d => d.city)
    )].filter(Boolean).sort();

    citySelect.innerHTML = '<option value="">Filter by City</option>';
    cities.forEach(city => {
        const option = document.createElement('option');
        option.value = city;
        option.textContent = city;
        citySelect.appendChild(option);
    });
    citySelect.disabled = false;
}

// Logout function
function logout() {
    if (confirm('Are you sure you want to logout?')) {
        // Clear session/localStorage if any
        localStorage.clear();
        sessionStorage.clear();

        // Redirect to login page
        window.location.href = 'admin-login.html';
    }
}

// ====================================================
// COMPLETED REQUESTS MANAGEMENT
// ====================================================

// Load completed requests with donor information
async function loadCompletedRequests() {
    try {
        const response = await fetch(`${API_URL}/requests?status=completed`);
        const body = await response.json();
        const requests = Array.isArray(body)
            ? body
            : (Array.isArray(body.requests) ? body.requests : []);

        if (!requests || requests.length === 0) {
            document.getElementById('completed-requests-container').innerHTML =
                '<p style="color: #999; text-align: center; padding: 30px;">No completed requests found.</p>';
            return;
        }

        displayCompletedRequests(requests);
    } catch (error) {
        console.error('Error loading completed requests:', error);
        document.getElementById('completed-requests-container').innerHTML =
            '<p style="color: #e74c3c; text-align: center; padding: 30px;">Error loading completed requests.</p>';
    }
}

// Display completed requests with donor information
function displayCompletedRequests(requests) {
    const container = document.getElementById('completed-requests-container');

    const requestsHTML = requests.map(request => {
        // Handle both original and mapped field names
        const bloodType = getRequestField(request, 'bloodGroup', 'blood_type', 'blood') || 'N/A';
        const patientName = getRequestField(request, 'patientName', 'patient_name', 'name') || 'Patient';
        const requesterName = getRequestField(request, 'requesterName', 'requester_name', 'name') || 'Requester';
        const units = getRequestField(request, 'unitsNeeded', 'quantity', 'units') || 'N/A';
        const completedDate = parseRequestDate(request);
        const completedDateText = completedDate ? completedDate.toLocaleDateString() : 'Unknown Date';
        const requestIdField = getRequestField(request, 'id', 'requestId');

        console.log('Request:', request.id, '- Donations:', request.donations);

        return `
        <div class="admin-request-card">
            <div class="request-header">
                <div class="request-header-left">
                    <div class="blood-type-badge">${bloodType}</div>
                    <div class="request-details">
                        <p class="request-title">${patientName}</p>
                        <p class="hospital-name">${request.hospital || getRequestField(request, 'hospital_name') || 'Hospital'}</p>
                    </div>
                </div>
                <span class="status-indicator completed">COMPLETED</span>
            </div>

            <div class="request-info">
                <div>
                    <strong>📱 Requester:</strong>
                    <p>${requesterName} (${getRequestField(request, 'email', 'requesterEmail', 'requester_email') || 'N/A'})</p>
                </div>
                <div>
                    <strong>🏥 Hospital:</strong>
                    <p>${getRequestField(request, 'hospital', 'hospital_name') || 'N/A'}, ${getRequestField(request, 'city') || 'City'}, ${getRequestField(request, 'state') || 'State'}</p>
                </div>
                <div>
                    <strong>🩸 Blood Needed:</strong>
                    <p>${units} units of ${bloodType}</p>
                </div>
                <div>
                    <strong>📅 Completed:</strong>
                    <p>${completedDateText}</p>
                </div>
            </div>

            ${request.donations && request.donations.length > 0 ? `
                <div class="donor-info">
                    <h4>💉 Donor Information:</h4>
                    ${request.donations.map(donation => `
                        <div style="background: white; padding: 12px; border-radius: 8px; margin: 8px 0; border-left: 3px solid #10b981;">
                            <p><strong>Donor:</strong> ${donation.donorName || donation.donor_email || donation.donorEmail} (${donation.donorEmail || donation.donor_email || 'N/A'})</p>
                            <p><strong>Units Donated:</strong> ${donation.unitsDonated || donation.units_donated || 'N/A'}</p>
                            <p><strong>Donation Date:</strong> ${new Date(getRequestField(donation, 'donationDate', 'donation_date')).toLocaleDateString()}</p>
                        </div>
                    `).join('')}
                </div>
            ` : `
                <div class="donor-info">
                    <p style="color: #ef4444;"><strong>⚠ No donor assigned yet</strong></p>
                    <button onclick="openCompleteModal('${requestIdField}')" class="btn-primary" style="margin-top: 10px; width: auto; padding: 8px 16px;">Assign Donor</button>
                </div>
            `}
        </div>
    `;
    }).join('');

    container.innerHTML = requestsHTML;
}

// Open complete request modal
async function openCompleteModal(requestId) {
    const modal = document.getElementById('completeRequestModal');
    const requestDetails = document.getElementById('request-details');
    const donorSelect = document.getElementById('donorEmail');
    const unitsInput = document.getElementById('unitsDonated');
    const dateInput = document.getElementById('donationDate');

    // Set default donation date to now
    const now = new Date();
    now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
    dateInput.value = now.toISOString().slice(0, 16);

    try {
        // Load request details
        let request = null;
        try {
            const requestResponse = await fetch(`${API_URL}/request/${requestId}`);
            const requestData = await requestResponse.json();
            if (requestData && requestData.success && requestData.request) {
                request = requestData.request;
            }
        } catch (innerError) {
            console.warn('Request detail endpoint unavailable, falling back to local cache:', innerError);
        }

        if (!request) {
            request = findRequestById(requestId);
        }

        if (!request) {
            throw new Error('Request not found');
        }

        const bloodType = getRequestField(request, 'bloodGroup', 'blood_type', 'blood') || 'N/A';
        const unitsNeeded = getRequestField(request, 'unitsNeeded', 'quantity', 'units') || '';

        requestDetails.innerHTML = `
                <div style="background: #f8faff; padding: 16px; border-radius: 12px; margin-bottom: 20px;">
                    <h4 style="margin: 0 0 12px 0; color: #4338ca;">Request Details</h4>
                    <p><strong>Patient:</strong> ${getRequestField(request, 'patientName', 'patient_name', 'name') || 'Patient'}</p>
                    <p><strong>Blood Type:</strong> ${bloodType} (${unitsNeeded} units needed)</p>
                    <p><strong>Hospital:</strong> ${getRequestField(request, 'hospital', 'hospital_name') || 'Hospital'}, ${getRequestField(request, 'city') || 'City'}, ${getRequestField(request, 'state') || 'State'}</p>
                    <p><strong>Requester:</strong> ${getRequestField(request, 'requesterName', 'requester_name', 'name') || 'Requester'} (${getRequestField(request, 'email', 'requesterEmail', 'requester_email') || 'N/A'})</p>
                </div>
            `;

        unitsInput.value = unitsNeeded;

        // Load eligible donors
        const donorsResponse = await fetch(`${API_URL}/users`);
        const donorsData = await donorsResponse.json();
        const donors = Array.isArray(donorsData) ? donorsData : (donorsData.users || []);

        // Filter donors by blood type and availability
        const eligibleDonors = donors.filter(donor => {
            const bloodMatch = donor.blood === bloodType;
            const lastDonation = donor.lastDonation ? new Date(donor.lastDonation) : null;
            const daysSinceLastDonation = lastDonation ?
                Math.floor((new Date() - lastDonation) / (1000 * 60 * 60 * 24)) : 999;

            // Donor is eligible if blood type matches and it's been at least 56 days since last donation
            return bloodMatch && daysSinceLastDonation >= 56;
        });

        donorSelect.innerHTML = '<option value="">Choose a donor...</option>';
        eligibleDonors.forEach(donor => {
            const lastDonation = donor.lastDonation ? new Date(donor.lastDonation).toLocaleDateString() : 'Never';
            const daysSince = donor.lastDonation ?
                Math.floor((new Date() - new Date(donor.lastDonation)) / (1000 * 60 * 60 * 24)) : 999;
            const available = daysSince >= 56;

            const option = document.createElement('option');
            option.value = donor.email;
            option.textContent = `${donor.firstName} ${donor.lastName} (${donor.blood}) - ${donor.city}, ${donor.state} - Last: ${lastDonation}`;
            if (!available) {
                option.disabled = true;
                option.textContent += ' (Not Available)';
            }
            donorSelect.appendChild(option);
        });

        // Store request ID for form submission
        document.getElementById('completeRequestForm').dataset.requestId = requestId;

        modal.classList.add('active');
    } catch (error) {
        console.error('Error loading modal data:', error);
        alert('Error loading request details');
    }
}

// Close complete request modal
function closeCompleteModal() {
    document.getElementById('completeRequestModal').classList.remove('active');
    document.getElementById('completeRequestForm').reset();
}

// Handle complete request form submission
document.getElementById('completeRequestForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();

    const form = e.target;
    const requestId = parseInt(form.dataset.requestId, 10);
    const donorEmail = document.getElementById('donorEmail').value?.trim();
    const unitsDonated = parseInt(document.getElementById('unitsDonated').value, 10);
    const donationDate = document.getElementById('donationDate').value?.trim();

    // Validation
    if (!requestId || !donorEmail || !unitsDonated || !donationDate) {
        alert('❌ Please fill in all fields');
        return;
    }

    if (isNaN(unitsDonated) || unitsDonated <= 0) {
        alert('❌ Units donated must be a positive number');
        return;
    }

    try {
        console.log('Submitting donation:', { requestId, donorEmail, unitsDonated, donationDate });

        // First, record the donation
        const donationResponse = await fetch(`${API_URL}/donations`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                requestId: requestId,
                donorEmail: donorEmail,
                unitsDonated: unitsDonated,
                donationDate: donationDate
            })
        });

        console.log('Donation response status:', donationResponse.status);

        if (!donationResponse.ok) {
            const errorText = await donationResponse.text();
            console.error('HTTP Error:', donationResponse.status, errorText);
            throw new Error(`HTTP ${donationResponse.status}: ${errorText}`);
        }

        const donationData = await donationResponse.json();
        console.log('Donation response data:', donationData);

        if (donationData.success) {
            // Update donor's donation history
            const updateDonorResponse = await fetch(`${API_URL}/users/${encodeURIComponent(donorEmail)}/donation`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    lastDonation: donationDate,
                    totalDonations: 1 // This will be incremented on the backend
                })
            });

            console.log('Update donor response status:', updateDonorResponse.status);

            if (!updateDonorResponse.ok) {
                const errorText = await updateDonorResponse.text();
                console.error('Donor update HTTP Error:', updateDonorResponse.status, errorText);
                alert('✅ Donation recorded but failed to update donor history. Please refresh the page.');
                closeCompleteModal();
                loadCompletedRequests();
                loadAllRequests();
                return;
            }

            const updateData = await updateDonorResponse.json();
            console.log('Update donor data:', updateData);

            if (updateData.success) {
                alert('✅ Request completed successfully! Donor information recorded.');
                closeCompleteModal();
                loadCompletedRequests();
                loadAllRequests(); // Refresh main requests list
            } else {
                alert('⚠️ Donation recorded but failed to update donor history: ' + (updateData.message || 'Unknown error'));
                closeCompleteModal();
                loadCompletedRequests();
            }
        } else {
            alert('❌ Failed to record donation: ' + (donationData.message || 'Unknown error'));
        }
    } catch (error) {
        console.error('Error completing request:', error);
        alert('❌ Error completing request: ' + error.message);
    }
});

// Initialize completed requests on page load
document.addEventListener('DOMContentLoaded', () => {
    loadAllRequests();
    loadAllDonors();
    loadCompletedRequests(); // Add this line

    // Add event listener to state dropdown
    const stateSelect = document.getElementById('request-filter-state');
    if (stateSelect) {
        stateSelect.addEventListener('change', populateCityDropdownForDonors);
    }

    // Auto-refresh blood requests every 10 seconds
    startAutoRefresh();
});
