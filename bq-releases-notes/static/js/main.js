// State Management
let releaseUpdates = [];
let selectedUpdates = new Set();
let currentFilter = 'all';
let searchQuery = '';

// DOM Elements
const updatesList = document.getElementById('updates-list');
const searchInput = document.getElementById('search-input');
const clearSearchBtn = document.getElementById('clear-search-btn');
const refreshBtn = document.getElementById('refresh-btn');
const refreshIcon = document.getElementById('refresh-icon');
const lastFetchedText = document.getElementById('last-fetched-text');
const loadingState = document.getElementById('loading-state');
const errorState = document.getElementById('error-state');
const errorMessage = document.getElementById('error-message');
const errorRetryBtn = document.getElementById('error-retry-btn');
const emptyState = document.getElementById('empty-state');
const resetFiltersBtn = document.getElementById('reset-filters-btn');

// Selection Bar Elements
const selectionBar = document.getElementById('selection-bar');
const selectionCountText = selectionBar.querySelector('.selection-count');
const tweetSelectionBtn = document.getElementById('tweet-selection-btn');
const clearSelectionBtn = document.getElementById('clear-selection-btn');

// Dialog Elements
const tweetDialog = document.getElementById('tweet-dialog');
const closeDialogBtn = document.getElementById('close-dialog-btn');
const tweetTextarea = document.getElementById('tweet-textarea');
const charCounter = document.getElementById('char-counter');
const dialogTweetBtn = document.getElementById('dialog-tweet-btn');
const progressCircle = tweetDialog.querySelector('.progress-ring__circle');

// Progress Circle Circumference
const circleRadius = 10;
const circumference = 2 * Math.PI * circleRadius;
if (progressCircle) {
    progressCircle.style.strokeDasharray = `${circumference} ${circumference}`;
    progressCircle.style.strokeDashoffset = circumference;
}

/* ==========================================================================
   INITIALIZATION & API CALLS
   ========================================================================== */
document.addEventListener('DOMContentLoaded', () => {
    fetchReleases();
    setupEventListeners();
});

// Fetch release notes from backend API
async function fetchReleases(force = false) {
    showLoading(true);
    
    try {
        const url = force ? '/api/releases?force=true' : '/api/releases';
        const response = await fetch(url);
        const data = await response.json();
        
        if (data.success) {
            releaseUpdates = data.updates;
            lastFetchedText.textContent = `Last fetched: ${data.fetched_at}`;
            
            // Pulse the status indicator green briefly
            const dot = document.querySelector('.status-dot');
            dot.classList.add('pulse');
            setTimeout(() => dot.classList.remove('pulse'), 3000);
            
            if (force) {
                showToast('Release notes feed refreshed successfully!', 'success');
            }
            
            // Clear selection on refresh
            clearSelection();
            
            renderUpdates();
        } else {
            showError(data.error || 'Failed to fetch release notes.');
        }
    } catch (err) {
        showError(err.message || 'Network error occurred while fetching updates.');
    } finally {
        showLoading(false);
        stopRefreshAnimation();
    }
}

/* ==========================================================================
   RENDER & FILTERING LOGIC
   ========================================================================== */
function renderUpdates() {
    // Filter the updates list based on active tab and search query
    const filtered = releaseUpdates.filter(update => {
        // 1. Category Filter
        let categoryMatch = false;
        if (currentFilter === 'all') {
            categoryMatch = true;
        } else if (currentFilter === 'Feature') {
            categoryMatch = update.type === 'Feature';
        } else if (currentFilter === 'Announcement') {
            categoryMatch = update.type === 'Announcement';
        } else if (currentFilter === 'Issue') {
            categoryMatch = update.type === 'Issue' || update.type === 'Fix';
        } else if (currentFilter === 'Other') {
            categoryMatch = !['Feature', 'Announcement', 'Issue', 'Fix'].includes(update.type);
        }
        
        // 2. Search Query Filter
        let searchMatch = true;
        if (searchQuery) {
            const query = searchQuery.toLowerCase();
            const textToSearch = [
                update.type,
                update.date,
                update.text
            ].join(' ').toLowerCase();
            searchMatch = textToSearch.includes(query);
        }
        
        return categoryMatch && searchMatch;
    });

    // Handle Empty State
    if (filtered.length === 0) {
        updatesList.style.display = 'none';
        emptyState.style.display = 'flex';
    } else {
        emptyState.style.display = 'none';
        updatesList.style.display = 'flex';
        
        updatesList.innerHTML = '';
        filtered.forEach(update => {
            const card = createCardElement(update);
            updatesList.appendChild(card);
        });
    }
}

// Generate the HTML Card element for a single update
function createCardElement(update) {
    const isSelected = selectedUpdates.has(update.id);
    const card = document.createElement('div');
    card.className = `update-card ${isSelected ? 'selected' : ''}`;
    card.setAttribute('data-id', update.id);
    card.setAttribute('tabindex', '0');
    
    // Determine badge style
    let badgeClass = 'badge-other';
    if (update.type === 'Feature') badgeClass = 'badge-feature';
    else if (update.type === 'Announcement') badgeClass = 'badge-announcement';
    else if (update.type === 'Issue' || update.type === 'Fix') badgeClass = 'badge-issue';
    
    card.innerHTML = `
        <div class="card-header">
            <div class="card-meta-left">
                <span class="badge ${badgeClass}">${update.type}</span>
                <span class="card-date">${update.date}</span>
            </div>
            <div class="card-meta-right">
                <a href="${update.link}" class="card-action-btn btn-open-link" target="_blank" rel="noopener noreferrer" title="Read original docs" aria-label="Open documentation link">
                    <svg viewBox="0 0 24 24" fill="none" class="icon" xmlns="http://www.w3.org/2005/svg">
                        <path d="M19 19H5V5H12V3H5C3.89 3 3 3.9 3 5V19C3 20.1 3.89 21 5 21H19C20.1 21 21 20.1 21 19V12H19V19ZM14 3V5H17.59L7.76 14.83L9.17 16.24L19 6.41V10H21V3H14Z" fill="currentColor"/>
                    </svg>
                </a>
                <button class="card-action-btn btn-share-tweet" title="Compose Tweet for this update" aria-label="Share update on X">
                    <svg class="x-icon" viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2005/svg">
                        <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
                    </svg>
                </button>
            </div>
        </div>
        <div class="card-content">
            ${update.html}
        </div>
        <div class="card-select-checkbox" aria-hidden="true"></div>
    `;
    
    // Add Click listener to select the card (ignore click on buttons or anchors)
    card.addEventListener('click', (e) => {
        if (e.target.closest('a') || e.target.closest('button')) {
            return; // Don't trigger selection on button/link clicks
        }
        toggleSelection(update.id, card);
    });
    
    // Keyboard accessibility for card selection
    card.addEventListener('keydown', (e) => {
        if (e.key === ' ' || e.key === 'Enter') {
            e.preventDefault();
            toggleSelection(update.id, card);
        }
    });
    
    // Tweet Share Button inside Card
    const tweetBtn = card.querySelector('.btn-share-tweet');
    tweetBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        openTweetComposer([update]);
    });
    
    return card;
}

/* ==========================================================================
   SELECTION STATE MANAGEMENT
   ========================================================================== */
function toggleSelection(id, cardElement) {
    if (selectedUpdates.has(id)) {
        selectedUpdates.delete(id);
        cardElement.classList.remove('selected');
    } else {
        selectedUpdates.add(id);
        cardElement.classList.add('selected');
    }
    
    updateFloatingSelectionBar();
}

function clearSelection() {
    selectedUpdates.clear();
    document.querySelectorAll('.update-card.selected').forEach(card => {
        card.classList.remove('selected');
    });
    updateFloatingSelectionBar();
}

function updateFloatingSelectionBar() {
    const count = selectedUpdates.size;
    if (count > 0) {
        selectionCountText.textContent = `${count} update${count > 1 ? 's' : ''} selected`;
        selectionBar.classList.add('active');
    } else {
        selectionBar.classList.remove('active');
    }
}

/* ==========================================================================
   TWEET COMPOSITION LOGIC
   ========================================================================== */
// Generate custom text preview for X/Twitter sharing
function buildTweetText(updates) {
    if (updates.length === 0) return '';
    
    if (updates.length === 1) {
        const up = updates[0];
        // Shorten content text to fit Twitter's limit comfortably
        let detail = up.text;
        
        // Compose standard Twitter templates
        const header = `🚀 #BigQuery ${up.type} (${up.date}):\n`;
        const footer = `\n\nRead details: ${up.link} #GoogleCloud`;
        
        const maxDetailLen = 280 - header.length - footer.length;
        
        if (detail.length > maxDetailLen) {
            detail = detail.substring(0, maxDetailLen - 4) + '...';
        }
        
        return `${header}${detail}${footer}`;
    } else {
        // Multi-select Tweet formatting
        // e.g. "🚀 Google BigQuery Updates (June 2026):\n• Feature: Add support... \n• Issue: Quota..."
        const dateSample = updates[0].date;
        const header = `🚀 Google #BigQuery updates (${dateSample}):\n`;
        const footer = `\n\nRead more details: https://docs.cloud.google.com/bigquery/docs/release-notes #GoogleCloud`;
        
        let listItems = '';
        let availableLen = 280 - header.length - footer.length;
        
        for (let i = 0; i < updates.length; i++) {
            const up = updates[i];
            const bullet = `• [${up.type}] ${up.text}`;
            
            // Check if adding this bullet will exceed space
            if (listItems.length + bullet.length + 3 > availableLen) {
                // If it's the first item and it's too long, truncate it
                if (listItems === '') {
                    const truncatedBullet = bullet.substring(0, availableLen - 6) + '...';
                    listItems += truncatedBullet;
                } else {
                    listItems += `\n• & more...`;
                }
                break;
            } else {
                listItems += (listItems === '' ? '' : '\n') + bullet;
            }
        }
        
        return `${header}${listItems}${footer}`;
    }
}

function openTweetComposer(updates) {
    const text = buildTweetText(updates);
    tweetTextarea.value = text;
    updateCharCounter();
    
    // Open Dialog
    tweetDialog.showModal();
}

function updateCharCounter() {
    const len = tweetTextarea.value.length;
    charCounter.textContent = `${len} / 280`;
    
    // Circle progress animation
    const progress = Math.min((len / 280) * 100, 100);
    const offset = circumference - (progress / 100) * circumference;
    
    if (progressCircle) {
        progressCircle.style.strokeDashoffset = offset;
    }
    
    // Warning styling if length > 280
    if (len > 280) {
        charCounter.classList.add('warning-char');
        progressCircle?.classList.add('warning-ring');
        dialogTweetBtn.disabled = true;
    } else {
        charCounter.classList.remove('warning-char');
        progressCircle?.classList.remove('warning-ring');
        dialogTweetBtn.disabled = false;
    }
}

/* ==========================================================================
   EVENT LISTENERS SETUP
   ========================================================================== */
function setupEventListeners() {
    // Search input handlers
    searchInput.addEventListener('input', (e) => {
        searchQuery = e.target.value;
        if (searchQuery) {
            clearSearchBtn.style.display = 'block';
        } else {
            clearSearchBtn.style.display = 'none';
        }
        renderUpdates();
    });
    
    clearSearchBtn.addEventListener('click', () => {
        searchInput.value = '';
        searchQuery = '';
        clearSearchBtn.style.display = 'none';
        renderUpdates();
        searchInput.focus();
    });
    
    // Filter Category Tabs
    document.querySelectorAll('.filter-tab').forEach(tab => {
        tab.addEventListener('click', () => {
            document.querySelectorAll('.filter-tab').forEach(t => {
                t.classList.remove('active');
                t.setAttribute('aria-selected', 'false');
            });
            tab.classList.add('active');
            tab.setAttribute('aria-selected', 'true');
            
            currentFilter = tab.getAttribute('data-filter');
            renderUpdates();
        });
    });
    
    // Refresh Button Click
    refreshBtn.addEventListener('click', () => {
        startRefreshAnimation();
        fetchReleases(true);
    });
    
    // Retry Buttons
    errorRetryBtn.addEventListener('click', () => {
        fetchReleases(true);
    });
    
    resetFiltersBtn.addEventListener('click', () => {
        searchInput.value = '';
        searchQuery = '';
        clearSearchBtn.style.display = 'none';
        
        document.querySelectorAll('.filter-tab').forEach(t => {
            t.classList.remove('active');
            t.setAttribute('aria-selected', 'false');
        });
        const allTab = document.querySelector('.filter-tab[data-filter="all"]');
        allTab.classList.add('active');
        allTab.setAttribute('aria-selected', 'true');
        
        currentFilter = 'all';
        renderUpdates();
    });
    
    // Selection Bar actions
    clearSelectionBtn.addEventListener('click', () => {
        clearSelection();
    });
    
    tweetSelectionBtn.addEventListener('click', () => {
        const selectedList = releaseUpdates.filter(u => selectedUpdates.has(u.id));
        openTweetComposer(selectedList);
    });
    
    // Dialog modal handlers
    closeDialogBtn.addEventListener('click', () => {
        tweetDialog.close();
    });
    
    // Close modal on clicking backdrop
    tweetDialog.addEventListener('click', (e) => {
        const rect = tweetDialog.getBoundingClientRect();
        const isInDialog = (rect.top <= e.clientY && e.clientY <= rect.top + rect.height &&
                            rect.left <= e.clientX && e.clientX <= rect.left + rect.width);
        if (!isInDialog) {
            tweetDialog.close();
        }
    });
    
    tweetTextarea.addEventListener('input', updateCharCounter);
    
    // Tweet on X / Twitter Button Action
    dialogTweetBtn.addEventListener('click', () => {
        const text = tweetTextarea.value;
        const tweetUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}`;
        window.open(tweetUrl, '_blank', 'noopener,noreferrer');
        tweetDialog.close();
        showToast('Opened Twitter share composer!', 'success');
    });
}

/* ==========================================================================
   UI UTILITY FUNCTIONS
   ========================================================================== */
function showLoading(show) {
    if (show) {
        loadingState.style.display = 'flex';
        updatesList.style.display = 'none';
        errorState.style.display = 'none';
        emptyState.style.display = 'none';
    } else {
        loadingState.style.display = 'none';
    }
}

function showError(msg) {
    errorMessage.textContent = msg;
    errorState.style.display = 'flex';
    updatesList.style.display = 'none';
    loadingState.style.display = 'none';
    emptyState.style.display = 'none';
    showToast('Failed to fetch latest release notes.', 'error');
}

function startRefreshAnimation() {
    refreshBtn.disabled = true;
    refreshIcon.classList.add('spinning');
    updatesList.classList.add('refreshing');
}

function stopRefreshAnimation() {
    refreshBtn.disabled = false;
    refreshIcon.classList.remove('spinning');
    updatesList.classList.remove('refreshing');
}

// Toast Notifications System
function showToast(message, type = 'info') {
    const container = document.getElementById('toast-container');
    if (!container) return;
    
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    
    // Choose icon
    let iconSvg = '';
    if (type === 'success') {
        iconSvg = `<svg viewBox="0 0 24 24" fill="none" class="icon" xmlns="http://www.w3.org/2005/svg"><path d="M9 16.17L4.83 12L3.41 13.41L9 19L21 7L19.59 5.59L9 16.17Z" fill="currentColor"/></svg>`;
    } else if (type === 'error') {
        iconSvg = `<svg viewBox="0 0 24 24" fill="none" class="icon" xmlns="http://www.w3.org/2005/svg"><path d="M12 2C6.48 2 2 6.48 2 12C2 17.52 6.48 22 12 22C17.52 22 22 17.52 22 12C22 6.48 17.52 2 12 2ZM13 17H11V15H13V17ZM13 13H11V7H13V13Z" fill="currentColor"/></svg>`;
    } else {
        iconSvg = `<svg viewBox="0 0 24 24" fill="none" class="icon" xmlns="http://www.w3.org/2005/svg"><path d="M12 2C6.48 2 2 6.48 2 12C2 17.52 6.48 22 12 22C17.52 22 22 17.52 22 12C22 6.48 17.52 2 12 2ZM13 11H11V7H13V11ZM13 17H11V13H13V17Z" fill="currentColor"/></svg>`;
    }
    
    toast.innerHTML = `
        ${iconSvg}
        <span>${message}</span>
    `;
    
    container.appendChild(toast);
    
    // Trigger transition animation
    setTimeout(() => {
        toast.classList.add('show');
    }, 10);
    
    // Auto-remove toast after 4 seconds
    setTimeout(() => {
        toast.classList.remove('show');
        // Wait for sliding transition to end before destroying element
        toast.addEventListener('transitionend', () => {
            toast.remove();
        });
    }, 4000);
}
