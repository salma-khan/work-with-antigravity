# BigQuery Release Notes Hub 🚀

A premium, interactive web application built with **Python Flask** and **plain vanilla HTML, CSS, and JavaScript** that fetches, parses, structures, and presents Google Cloud BigQuery release notes in real time. It enables you to instantly search updates, filter by type (Features, Announcements, Issues, etc.), and share individual or multiple updates on X (Twitter).

## Features

- 💎 **Premium Dark Aesthetic**: Cohesive dark theme with modern Outfit and Inter typography, subtle gradients, and glassmorphic card layouts.
- ⚡ **Dynamic Feed Processing**: Automatically parses and groups release notes into clean, individual cards by category (Feature, Announcement, Issue, etc.).
- 🔄 **Smart Caching & Force Refresh**: Caches the feed locally for 1 hour to prevent redundant requests, with an interactive refresh button to force fetch.
- 🔍 **Real-Time Instant Search**: Live query filtering across dates, categories, titles, and body content as you type.
- 🏷️ **Category Filtering Tabs**: Quickly sort updates by Features, Announcements, Issues/Fixes, or other types.
- 🐦 **Interactive Twitter Sharing**:
  - **Single Tweet**: Click the share icon on any card to tweet a pre-formatted, character-counted summary of that update.
  - **Concatenated Sharing**: Select multiple cards by clicking them, then click the floating action bar to tweet a bundled summary of all selected updates.
- 📱 **Responsive Design**: Designed with flexbox/grid layout and media queries to look gorgeous on desktop, tablet, and mobile.
- 🗣️ **Accessible Modals & Toasts**: Uses native HTML5 `<dialog>` for tweet compositions and smooth, fading toasts for confirmation alerts.

## Project Structure

```text
bq-releases-notes/
├── app.py                  # Flask backend with Beautiful Soup Atom parsing
├── templates/
│   └── index.html          # Semantic HTML page with SVG icons & dialog modal
├── static/
│   ├── css/
│   │   └── style.css       # Clean design tokens, layouts, & transitions
│   └── js/
│       └── main.js         # Search, multi-select, and Tweet builder script
└── README.md               # Setup and usage guide
```

## Getting Started

### Prerequisites

- Python 3.9+
- A modern web browser

### Setup & Installation

1. Navigate to the project directory:
   ```bash
   cd bq-releases-notes
   ```

2. The virtual environment (`venv`) and python dependencies (`flask`, `requests`, `beautifulsoup4`) have already been installed for you.

3. Start the Flask application:
   ```bash
   ./venv/bin/python3 app.py
   ```

4. Open your browser and navigate to:
   ```text
   http://127.0.0.1:5001/
   ```

Enjoy tracking and sharing your BigQuery updates!
