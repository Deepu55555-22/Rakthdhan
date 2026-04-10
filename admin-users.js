const API_URL = 'http://localhost:5000';

async function fetchUsersFromApi() {
    try {
        const response = await fetch(`${API_URL}/users`, { cache: 'no-store' });
        if (!response.ok) {
            throw new Error(`HTTP ${response.status}`);
        }

        const data = await response.json();
        const users = Array.isArray(data) ? data : (Array.isArray(data.users) ? data.users : []);

        if (!Array.isArray(users)) {
            throw new Error('Invalid users payload');
        }

        return users;
    } catch (error) {
        console.error('Failed to fetch users:', error);
        return null;
    }
}

function renderUserTable(users) {
    const tbody = document.getElementById('users-table-body');
    const countEl = document.getElementById('user-count');

    if (!tbody || !countEl) {
        return;
    }

    if (!users || users.length === 0) {
        tbody.innerHTML = '<tr><td colspan="7" class="placeholder">No users found.</td></tr>';
        countEl.textContent = '0';
        return;
    }

    countEl.textContent = users.length.toString();

    tbody.innerHTML = users
        .map(user => {
            const fullName = `${user.firstName || ''} ${user.lastName || ''}`.trim();
            return `
                <tr>
                    <td>${escapeHtml(fullName) || '-'}</td>
                    <td>${escapeHtml(user.email || '-')}</td>
                    <td>${escapeHtml(user.phone || '-')}</td>
                    <td>${escapeHtml(user.blood || '-')}</td>
                    <td>${escapeHtml(user.state || '-')}</td>
                    <td>${escapeHtml(user.city || '-')}</td>
                    <td>
                        <button class="action-btn" onclick="openPasswordModal('${escapeHtml(user.email)}', '${escapeHtml(fullName)}')">🔑 Password</button>
                    </td>
                </tr>
            `;
        })
        .join('');
}

function escapeHtml(value) {
    return String(value)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function applySearchFilter(users) {
    const query = document.getElementById('users-search').value.trim().toLowerCase();
    if (!query) {
        renderUserTable(users);
        return;
    }

    const filtered = users.filter(user => {
        const fullName = `${user.firstName || ''} ${user.lastName || ''}`.toLowerCase();
        return (
            fullName.includes(query) ||
            (user.email || '').toLowerCase().includes(query) ||
            (user.phone || '').toLowerCase().includes(query) ||
            (user.city || '').toLowerCase().includes(query) ||
            (user.state || '').toLowerCase().includes(query) ||
            (user.blood || '').toLowerCase().includes(query)
        );
    });

    renderUserTable(filtered);
}

async function loadUsers() {
    const users = await fetchUsersFromApi();
    if (users === null) {
        document.getElementById('users-table-body').innerHTML = '<tr><td colspan="7" class="placeholder" style="color:#e74c3c;">Cannot load users. Backend may be down.</td></tr>';
        document.getElementById('user-count').textContent = '0';
        return;
    }

    window.adminUsersData = users;
    renderUserTable(users);
}

function setupEvents() {
    const searchInput = document.getElementById('users-search');
    const refreshBtn = document.getElementById('refresh-users');

    if (searchInput) {
        searchInput.addEventListener('input', () => applySearchFilter(window.adminUsersData || []));
    }

    if (refreshBtn) {
        refreshBtn.addEventListener('click', () => {
            loadUsers();
            if (searchInput) {
                searchInput.value = '';
            }
        });
    }
}

window.addEventListener('DOMContentLoaded', () => {
    setupEvents();
    loadUsers();
});

// Password Change Modal Functions
const API_URL_PASSWORD = 'http://localhost:5000';

function openPasswordModal(email, fullName) {
    document.getElementById('changePasswordForm').reset();
    document.getElementById('userEmail').value = email;
    document.getElementById('passwordMessage').style.display = 'none';
    document.getElementById('changePasswordModal').style.display = 'block';
}

function closePasswordModal() {
    document.getElementById('changePasswordModal').style.display = 'none';
    document.getElementById('changePasswordForm').reset();
    document.getElementById('passwordMessage').style.display = 'none';
}

async function submitPasswordChange(event) {
    event.preventDefault();

    const email = document.getElementById('userEmail').value;
    const newPassword = document.getElementById('newPassword').value;
    const confirmPassword = document.getElementById('confirmPassword').value;
    const messageDiv = document.getElementById('passwordMessage');

    // Validate passwords match
    if (newPassword !== confirmPassword) {
        messageDiv.innerHTML = '❌ Passwords do not match!';
        messageDiv.className = 'message message-error';
        messageDiv.style.display = 'block';
        return;
    }

    // Validate password length
    if (newPassword.length < 6) {
        messageDiv.innerHTML = '❌ Password must be at least 6 characters!';
        messageDiv.className = 'message message-error';
        messageDiv.style.display = 'block';
        return;
    }

    try {
        const response = await fetch(`${API_URL_PASSWORD}/admin/users/${email}/change-password`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ newPassword })
        });

        const data = await response.json();

        if (data.success) {
            messageDiv.innerHTML = '✅ Password changed successfully!';
            messageDiv.className = 'message message-success';
            messageDiv.style.display = 'block';
            
            setTimeout(() => {
                closePasswordModal();
            }, 1500);
        } else {
            messageDiv.innerHTML = `❌ ${data.message}`;
            messageDiv.className = 'message message-error';
            messageDiv.style.display = 'block';
        }
    } catch (error) {
        console.error('Error:', error);
        messageDiv.innerHTML = '❌ Error changing password!';
        messageDiv.className = 'message message-error';
        messageDiv.style.display = 'block';
    }
}

// Close modal when clicking outside
window.addEventListener('click', (event) => {
    const modal = document.getElementById('changePasswordModal');
    if (event.target === modal) {
        closePasswordModal();
    }
});