const loginForm = document.getElementById('login-form');
const registerForm = document.getElementById('register-form');


const togglePasswordBtn = document.getElementById('toggle-password');
if (togglePasswordBtn) {
    togglePasswordBtn.addEventListener('click', () => {
        const input = document.getElementById('password');
        const icon = document.getElementById('toggle-password-icon');
        const isHidden = input.type === 'password';
        input.type = isHidden ? 'text' : 'password';
        icon.className = isHidden ? 'bi bi-eye-slash' : 'bi bi-eye';
    });
}


if (loginForm) {
    loginForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const errorBox = document.getElementById('login-error');
        errorBox.classList.add('d-none');

        const email = document.getElementById('email').value.trim();
        const password = document.getElementById('password').value;

        try {
            const data = await apiRequest('/auth/login', {
                method: 'POST',
                body: { email, password }
            });
            saveSession(data.token, data.user);

            window.location.href = data.user.role === 'restaurant_owner'
                ? 'dashboard-owner.html'
                : 'index.html';
        } catch (error) {
            errorBox.textContent = error.message;
            errorBox.classList.remove('d-none');
        }
    });
}

if (registerForm) {
    const roleButtons = document.querySelectorAll('.role-btn');
    const roleInput = document.getElementById('role');

    roleButtons.forEach((btn) => {
        btn.addEventListener('click', () => {
            roleButtons.forEach((b) => b.classList.remove('active'));
            btn.classList.add('active');
            roleInput.value = btn.dataset.role;
        });
    });

   registerForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const errorBox = document.getElementById('register-error');
        errorBox.classList.add('d-none');

        const password = document.getElementById('password').value;
        if (password.length < 6) {
            errorBox.textContent = 'La password deve contenere almeno 6 caratteri.';
            errorBox.classList.remove('d-none');
            return;
        }

        const payload = {
            name: document.getElementById('name').value.trim(),
            lastname: document.getElementById('lastname').value.trim(),
            username: document.getElementById('username').value.trim(),
            email: document.getElementById('email').value.trim(),
            password: document.getElementById('password').value,
            role: roleInput.value,
            preferences: {
                favoriteCategory: document.getElementById('favorite-category').value || null
            }
        };

        try {
            const data = await apiRequest('/auth/register', {
                method: 'POST',
                body: payload
            });
            saveSession(data.token, data.user);

            window.location.href = data.user.role === 'restaurant_owner'
                ? 'dashboard-owner.html'
                : 'index.html';
        } catch (error) {
            errorBox.textContent = error.message;
            errorBox.classList.remove('d-none');
        }
    });
}