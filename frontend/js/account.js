document.addEventListener('DOMContentLoaded', () => {
    if (!isLoggedIn()) {
        window.location.href = 'login.html';
        return;
    }
    loadProfile();
});

async function loadProfile() {
    try {
        const data = await apiRequest('/auth/me');
        document.getElementById('profile-name').value = data.user.name || '';
        document.getElementById('profile-lastname').value = data.user.lastname || '';
        document.getElementById('profile-address').value = data.user.address || '';
        document.getElementById('profile-favorite-category').value = data.user.preferences?.favoriteCategory || '';
    } catch (error) {
        showToast(error.message, 'error');
    }
}

document.getElementById('profile-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const errorBox = document.getElementById('profile-error');
    errorBox.classList.add('d-none');

    try {
        const data = await apiRequest('/auth/me', {
            method: 'PUT',
            body: {
                name: document.getElementById('profile-name').value.trim(),
                lastname: document.getElementById('profile-lastname').value.trim(),
                address: document.getElementById('profile-address').value.trim(),
                preferences: {
                    favoriteCategory: document.getElementById('profile-favorite-category').value || null
                }
            }
        });
        // Aggiorniamo anche i dati salvati in sessione, così la navbar/altre pagine restano coerenti
        saveSession(getToken(), data.user);
        showToast('Profilo aggiornato.', 'success');
    } catch (error) {
        errorBox.textContent = error.message;
        errorBox.classList.remove('d-none');
    }
});

document.getElementById('password-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const errorBox = document.getElementById('password-error');
    const successBox = document.getElementById('password-success');
    errorBox.classList.add('d-none');
    successBox.classList.add('d-none');

    const newPassword = document.getElementById('new-password').value;
    if (newPassword.length < 6) {
        errorBox.textContent = 'La nuova password deve contenere almeno 6 caratteri.';
        errorBox.classList.remove('d-none');
        return;
    }

    try {
        await apiRequest('/auth/me/password', {
            method: 'PUT',
            body: {
                currentPassword: document.getElementById('current-password').value,
                newPassword: document.getElementById('new-password').value
            }
        });
        document.getElementById('password-form').reset();
        successBox.textContent = 'Password aggiornata con successo.';
        successBox.classList.remove('d-none');
    } catch (error) {
        errorBox.textContent = error.message;
        errorBox.classList.remove('d-none');
    }
});

document.getElementById('delete-account-btn').addEventListener('click', async () => {
    if (!confirm('Sei sicuro di voler eliminare definitivamente il tuo account? Questa azione non è reversibile.')) return;

    try {
        await apiRequest('/auth/me', { method: 'DELETE' });
        clearSession();
        window.location.href = 'index.html';
    } catch (error) {
        showToast(error.message, 'error');
    }
});

document.getElementById('account-logout-btn').addEventListener('click', () => {
    clearSession();
    window.location.href = 'index.html';
});

document.querySelectorAll('.toggle-pw-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
        const input = document.getElementById(btn.dataset.target);
        const icon = btn.querySelector('i');
        const isHidden = input.type === 'password';
        input.type = isHidden ? 'text' : 'password';
        icon.className = isHidden ? 'bi bi-eye-slash' : 'bi bi-eye';
    });
});