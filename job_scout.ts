#!/usr/bin/env bun
/**
 * Job Scout - A script to fetch and filter Python developer jobs from JSearch API
 */

// API Configuration
const API_URL = "https://jsearch.p.rapidapi.com/search";
const API_HOST = "jsearch.p.rapidapi.com";

// Search parameters
const SEARCH_QUERY = "Junior Python Developer Remote India";
const DATE_POSTED = "today";
const NUM_PAGES = "1";

interface Job {
  job_id?: string;
  job_title?: string;
  employer_name?: string;
  job_apply_link?: string;
  job_city?: string;
  job_country?: string;
  job_posted_at_datetime_utc?: string;
  job_description?: string;
  job_employment_type?: string;
}

interface FilteredJob {
  id: string;
  title: string;
  company: string;
  apply_link: string;
  location: string;
  posted_date: string;
  description_snippet: string;
}

function getApiKey(): string {
  const apiKey = process.env.RAPIDAPI_KEY;
  if (!apiKey) {
    console.error("ERROR: RAPIDAPI_KEY environment variable not set");
    process.exit(1);
  }
  return apiKey;
}

async function fetchJobs(apiKey: string): Promise<{ data: Job[] }> {
  const url = new URL(API_URL);
  url.searchParams.set("query", SEARCH_QUERY);
  url.searchParams.set("date_posted", DATE_POSTED);
  url.searchParams.set("num_pages", NUM_PAGES);

  const headers = {
    "X-RapidAPI-Key": apiKey,
    "X-RapidAPI-Host": API_HOST,
  };

  try {
    const response = await fetch(url.toString(), { headers });
    if (!response.ok) {
      throw new Error(`API error: ${response.status} - ${await response.text()}`);
    }
    return await response.json();
  } catch (error) {
    if (error instanceof Error) {
      if (error.message.includes("fetch")) {
        throw new Error("Connection error. Please check your internet connection.");
      }
      throw error;
    }
    throw new Error("Unknown error occurred");
  }
}

function isLocationMatch(job: Job): boolean {
  const jobEmploymentType = (job.job_employment_type || "").toLowerCase();
  const jobTitle = (job.job_title || "").toLowerCase();
  const jobDescription = (job.job_description || "").toLowerCase();
  const jobCity = (job.job_city || "").toLowerCase();
  const jobCountry = (job.job_country || "").toLowerCase();

  const isRemote =
    jobEmploymentType.includes("remote") ||
    jobTitle.includes("remote") ||
    jobDescription.includes("remote") ||
    jobCity.includes("remote");

  const isIndia =
    jobCountry.includes("india") ||
    jobCity.includes("india") ||
    jobCountry === "in";

  return isRemote || isIndia;
}

function hasKeywords(job: Job): boolean {
  const keywords = ["python", "developer", "engineer"];

  const title = (job.job_title || "").toLowerCase();
  const description = (job.job_description || "").toLowerCase();

  return keywords.some((keyword) => title.includes(keyword) || description.includes(keyword));
}

function filterJobs(jobs: Job[]): FilteredJob[] {
  const filtered: FilteredJob[] = [];

  for (const job of jobs) {
    if (isLocationMatch(job) && hasKeywords(job)) {
      const description = job.job_description || "";
      const descriptionSnippet = description.length > 200 ? description.slice(0, 200) : description;

      const locationParts = [job.job_city || "", job.job_country || ""];
      const location = locationParts.filter(Boolean).join(", ");

      filtered.push({
        id: job.job_id || "",
        title: job.job_title || "",
        company: job.employer_name || "",
        apply_link: job.job_apply_link || "",
        location,
        posted_date: job.job_posted_at_datetime_utc || "",
        description_snippet: descriptionSnippet,
      });
    }
  }

  return filtered;
}

async function saveToJson(jobs: FilteredJob[], filename: string = "high_signal_jobs.json"): Promise<void> {
  await Bun.write(filename, JSON.stringify(jobs, null, 2));
}

async function main(): Promise<void> {
  console.log("Fetching jobs from JSearch API...");

  // Get API key from environment
  const apiKey = getApiKey();

  try {
    // Fetch jobs from API
    const data = await fetchJobs(apiKey);

    // Extract job list from response
    const jobs = data.data || [];

    console.log(`Found ${jobs.length} total jobs`);

    // Filter jobs based on criteria
    const filteredJobs = filterJobs(jobs);

    // Save to JSON file
    await saveToJson(filteredJobs);

    console.log(`After filtering: ${filteredJobs.length} jobs saved to high_signal_jobs.json`);
  } catch (error) {
    console.error(`Error: ${error instanceof Error ? error.message : error}`);
  }
}

main();
