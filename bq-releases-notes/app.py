from flask import Flask, render_template, jsonify, request
import urllib.request
import xml.etree.ElementTree as ET
from bs4 import BeautifulSoup
import re
import hashlib
import time
from datetime import datetime

app = Flask(__name__)

# Cache configuration
cache = {
    "data": None,
    "last_fetched": 0
}
CACHE_DURATION = 3600  # 1 hour in seconds
FEED_URL = "https://docs.cloud.google.com/feeds/bigquery-release-notes.xml"

def get_clean_text(html_content):
    """Converts HTML content to clean, readable plain text for tweets."""
    soup = BeautifulSoup(html_content, "html.parser")
    # Format link text followed by URL if they are links in text, but keep it simple
    # For a general text, get text and collapse spaces
    text = soup.get_text(separator=" ")
    text = re.sub(r'\s+', ' ', text).strip()
    return text

def parse_release_notes():
    """Fetches and parses the BigQuery release notes XML feed."""
    headers = {'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)'}
    req = urllib.request.Request(FEED_URL, headers=headers)
    
    with urllib.request.urlopen(req) as response:
        xml_data = response.read()
        
    root = ET.fromstring(xml_data)
    ns = {'atom': 'http://www.w3.org/2005/Atom'}
    entries = root.findall('atom:entry', ns)
    
    parsed_updates = []
    
    for entry in entries:
        date_str = entry.find('atom:title', ns).text.strip()
        
        # Link mapping
        link_elem = entry.find("atom:link[@rel='alternate']", ns)
        link_url = link_elem.attrib.get('href', '') if link_elem is not None else ''
        
        content_elem = entry.find('atom:content', ns)
        if content_elem is None or not content_elem.text:
            continue
            
        content_html = content_elem.text
        soup = BeautifulSoup(content_html, 'html.parser')
        
        # We find all h3 tags and group siblings until the next h3 tag
        current_type = "Update"
        current_siblings = []
        
        h3s = soup.find_all('h3')
        
        if not h3s:
            clean_text = get_clean_text(str(soup))
            update_id = hashlib.md5((date_str + clean_text).encode('utf-8')).hexdigest()
            parsed_updates.append({
                "id": update_id,
                "date": date_str,
                "link": link_url,
                "type": "Update",
                "html": str(soup),
                "text": clean_text
            })
            continue
            
        # Group sibling elements under each h3 heading
        for child in soup.contents:
            if child.name == 'h3':
                # Flush the previous section
                if current_siblings:
                    html_str = "".join(str(s) for s in current_siblings).strip()
                    if html_str:
                        clean_text = get_clean_text(html_str)
                        update_id = hashlib.md5((date_str + current_type + clean_text).encode('utf-8')).hexdigest()
                        parsed_updates.append({
                            "id": update_id,
                            "date": date_str,
                            "link": link_url,
                            "type": current_type,
                            "html": html_str,
                            "text": clean_text
                        })
                current_type = child.get_text().strip()
                current_siblings = []
            else:
                current_siblings.append(child)
                
        # Flush the last section
        if current_siblings:
            html_str = "".join(str(s) for s in current_siblings).strip()
            if html_str:
                clean_text = get_clean_text(html_str)
                update_id = hashlib.md5((date_str + current_type + clean_text).encode('utf-8')).hexdigest()
                parsed_updates.append({
                    "id": update_id,
                    "date": date_str,
                    "link": link_url,
                    "type": current_type,
                    "html": html_str,
                    "text": clean_text
                })
                
    return parsed_updates

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/api/releases')
def get_releases():
    force_refresh = request.args.get('force', 'false').lower() == 'true'
    current_time = time.time()
    
    if force_refresh or not cache["data"] or (current_time - cache["last_fetched"] > CACHE_DURATION):
        try:
            updates = parse_release_notes()
            cache["data"] = updates
            cache["last_fetched"] = current_time
            return jsonify({
                "success": True,
                "fetched_at": datetime.fromtimestamp(cache["last_fetched"]).strftime('%Y-%m-%d %H:%M:%S'),
                "updates": updates
            })
        except Exception as e:
            # If fetch fails but we have cached data, fall back to it
            if cache["data"]:
                return jsonify({
                    "success": False,
                    "error": str(e),
                    "warning": "Failed to fetch fresh data. Returning cached data.",
                    "fetched_at": datetime.fromtimestamp(cache["last_fetched"]).strftime('%Y-%m-%d %H:%M:%S'),
                    "updates": cache["data"]
                })
            return jsonify({
                "success": False,
                "error": str(e)
            }), 500
            
    return jsonify({
        "success": True,
        "fetched_at": datetime.fromtimestamp(cache["last_fetched"]).strftime('%Y-%m-%d %H:%M:%S'),
        "updates": cache["data"]
    })

if __name__ == '__main__':
    app.run(host='0.0.0.0', port=5001, debug=True)
