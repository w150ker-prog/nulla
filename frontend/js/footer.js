function renderFooter() {
    const container = document.getElementById('ff-footer');
    if (!container) return;

    container.innerHTML = `
        <footer style="border-top: 1px solid rgba(245,241,234,0.08); padding: 20px 0; margin-top: 40px;">
            <div class="container d-flex align-items-center justify-content-between flex-wrap gap-2">
                <span class="ff-display" style="font-size: 13px; color: var(--ff-text-muted);">FASTFOOD</span>
                <span style="font-size: 12px; color: var(--ff-text-muted);">Progetto Programmazione Web e Mobile — A.A. 2025/2026</span>
            </div>
        </footer>
    `;
}

document.addEventListener('DOMContentLoaded', renderFooter);