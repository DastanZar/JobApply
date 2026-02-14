#!/usr/bin/env python3
"""
Job Scout - A script to fetch and filter Python developer jobs from JSearch API
"""

import os
import requests
import json
from datetime import datetime, timezone
from typing import List, Dict, Any


# API Configuration
API_URL = "https://jsearch.p.rapidapi.com/search"
API_HOST = "jsearch.p.rapidapi.com"

# Search parameters
SEARCH_QUERY = "Junior Python Developer Remote India"
DATE_POSTED = "today"
NUM_PAGES = "1"


def get_api_key() -> str:
    """Get API key from environment variable."""
    api_key = os.environ.get("RAPIDAPI_KEY")
    if not api_key:
        print("ERROR: RAPIDAPI_KEY environment variable not set")
        exit(1)
    return api_key


def fetch_jobs(api_key: str) -> Dict[str, Any]:
    """Fetch jobs from JSearch API."""
    headers = {
        "X-RapidAPI-Key": api_key,
        "X-RapidAPI-Host": API_HOST
    }
    
    querystring = {
        "query": SEARCH_QUERY,
        "date_posted": DATE_POSTED,
        "num_pages": NUM_PAGES
    }
    
    try:
        response = requests.get(API_URL, headers=headers, params=querystring, timeout=30)
        response.raise_for_status()
        return response.json()
    except requests.exceptions.Timeout:
        raise Exception("Request timed out. Please try again later.")
    except requests.exceptions.ConnectionError:
        raise Exception("Connection error. Please check your internet connection.")
    except requests.exceptions.HTTPError as e:
        raise Exception(f"API error: {e.response.status_code} - {e.response.text}")
    except json.JSONDecodeError:
        raise Exception("Invalid response from API. Please try again later.")


def is_location_match(job: Dict[str, Any]) -> bool:
    """Check if job is in India or is Remote."""
    job_employment_type = (job.get("job_employment_type") or "").lower()
    job_title = (job.get("job_title") or "").lower()
    job_description = (job.get("job_description") or "").lower()
    job_city = (job.get("job_city") or "").lower()
    job_country = (job.get("job_country") or "").lower()
    
    is_remote = (
        "remote" in job_employment_type or
        "remote" in job_title or
        "remote" in job_description or
        "remote" in job_city
    )
    
    is_india = (
        "india" in job_country or
        "india" in job_city or
        job_country == "in"
    )
    
    return is_remote or is_india


def has_keywords(job: Dict[str, Any]) -> bool:
    """Check if job contains required keywords."""
    keywords = ["python", "developer", "engineer"]
    
    title = (job.get("job_title") or "").lower()
    description = (job.get("job_description") or "").lower()
    
    return any(keyword in title or keyword in description for keyword in keywords)


def filter_jobs(jobs: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
    """Filter jobs based on location and keyword criteria."""
    filtered = []
    
    for job in jobs:
        if is_location_match(job) and has_keywords(job):
            description = job.get("job_description") or ""
            description_snippet = description[:200] if len(description) > 200 else description
            
            location_parts = [job.get("job_city", ""), job.get("job_country", "")]
            location = ", ".join(part for part in location_parts if part)
            
            filtered.append({
                "id": job.get("job_id", ""),
                "title": job.get("job_title", ""),
                "company": job.get("employer_name", ""),
                "apply_link": job.get("job_apply_link", ""),
                "location": location,
                "posted_date": job.get("job_posted_at_datetime_utc", ""),
                "description_snippet": description_snippet
            })
    
    return filtered


def save_to_json(jobs: List[Dict[str, Any]], filename: str = "high_signal_jobs.json") -> None:
    """Save filtered jobs to a JSON file."""
    with open(filename, "w", encoding="utf-8") as f:
        json.dump(jobs, f, indent=2, ensure_ascii=False)


def main():
    """Main function to run the job scout script."""
    print("Fetching jobs from JSearch API...")
    
    # Get API key from environment
    api_key = get_api_key()
    
    try:
        # Fetch jobs from API
        data = fetch_jobs(api_key)
        
        # Extract job list from response
        jobs = data.get("data", [])
        
        print(f"Found {len(jobs)} total jobs")
        
        # Filter jobs based on criteria
        filtered_jobs = filter_jobs(jobs)
        
        # Save to JSON file
        save_to_json(filtered_jobs)
        
        print(f"After filtering: {len(filtered_jobs)} jobs saved to high_signal_jobs.json")
            
    except Exception as e:
        print(f"Error: {e}")


if __name__ == "__main__":
    main()
