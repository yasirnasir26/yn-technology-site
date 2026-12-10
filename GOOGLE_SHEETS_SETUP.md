# Connecting Your Google Sheet to YN Technology (3-Minute Setup)

YN Technology is engineered as a **pure frontend (HTML, CSS, Vanilla JavaScript)** flagship platform that uses **your Google Sheet** as its structured deep-analysis data store.

Every customer submission automatically captures **42 deep-analysis columns**, including:
- **Commercial Intent & Lead Scoring**: Automated `0–100` Lead Score, Qualification Tier (`Tier 1 — Enterprise Priority`, `Tier 2`, `Tier 3`), selected practices, sub-services, budget band, delivery model, and estimated architecture.
- **Firmographics**: Full name, work email, phone, company, job title, company size, industry vertical, and operating region.
- **Behavioral Journey Telemetry**: Time on site, exact sections scrolled, practice tabs inspected, case studies opened, internal search queries used, UTM campaign tags, referrer, device type, and timezone.

---

## Step 1 — Open Your Already-Created Google Sheet
Your spreadsheet has already been created and formatted with all 6 analytics tabs inside **`yn.technologyy@gmail.com`**:
- **Spreadsheet:** [YN Technology - Customer Deep Analysis Database](https://docs.google.com/spreadsheets/d/1bvpdz4IWHzerEdtES4GGh2nDO_LE7V-UtYiIlkSDZzI/edit)
- **Spreadsheet ID:** `1bvpdz4IWHzerEdtES4GGh2nDO_LE7V-UtYiIlkSDZzI`

1. Open the link above while signed into `yn.technologyy@gmail.com`.
2. In the top menu, click **Extensions → Apps Script**.

## Step 2 — Paste the Backend Script
1. Delete any starter code in `Code.gs`.
2. Open [`google-apps-script/Code.gs`](google-apps-script/Code.gs) from this project, copy the entire file, and paste it into the Apps Script editor.
3. Click **Save** (`Ctrl+S`).
4. *(Optional)* Select `setupSheets` from the function dropdown and click **Run** once to immediately generate all 6 formatted tabs (`Executive_Dashboard`, `Master_Leads_Analytics`, `RFP_Project_Estimates`, `Consultation_Inquiries`, `Career_Applications`, `Content_and_Newsletter`).

## Step 3 — Deploy as a Web App
1. Click **Deploy → New deployment** (top right of Apps Script).
2. Click the gear icon next to *Select type* and choose **Web app**.
3. Set:
   - **Description**: `YN Technology Deep Analysis API v1`
   - **Execute as**: `Me`
   - **Who has access**: `Anyone`
4. Click **Deploy**, authorize permissions when prompted, and copy the **Web app URL** (it ends with `/exec`).

## Step 4 — Connect the URL to the Website
You have two options:

- **Permanent (for all visitors / production deployment):**
  Open `js/config.js` and paste your URL into `GOOGLE_SHEETS_WEB_APP_URL`:
  ```js
  GOOGLE_SHEETS_WEB_APP_URL: 'https://script.google.com/macros/s/YOUR_DEPLOYMENT_ID/exec',
  ```
- **Instant Live Testing (right inside the browser):**
  Open the website, click **Google Sheets Console** in the top utility bar (or press `Ctrl + Shift + D`), paste your Web App URL, click **Save & Connect**, and click **Sync Pending to Sheet** to flush any locally captured records immediately.

---

## Live Two-Way Status Tracking
Whenever your team updates **Column D (`Status`)** inside `Master_Leads_Analytics` (for example, changing it to `Proposal Sent — Principal Assigned`), customers who enter their Reference ID (e.g. `YNT-RFP-2026-4812`) in the website's **Client Request Tracker** automatically see the updated live status pulled straight from your Google Sheet.
