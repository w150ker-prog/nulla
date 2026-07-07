function getToastContainer() {
    let container = document.getElementById('ff-toast-container');
    if (!container) {
        container = document.createElement('div');
        container.id = 'ff-toast-container';
        document.body.appendChild(container);
    }
    return container;
}

// type: 'info' | 'success' | 'error'
function showToast(message, type = 'info') {
    const container = getToastContainer();
    const toast = document.createElement('div');
    toast.className = `ff-toast ff-toast-${type}`;
    toast.textContent = message;
    container.appendChild(toast);

    requestAnimationFrame(() => toast.classList.add('show'));

    setTimeout(() => {
        toast.classList.remove('show');
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}