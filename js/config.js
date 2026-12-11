/**
 * ============================================================================
 * YN TECHNOLOGY — GOOGLE SHEETS DATA STORE CONFIGURATION
 * ============================================================================
 * Your Google Sheet has been provisioned in yn.technologyy@gmail.com:
 *   Spreadsheet ID: 1bvpdz4IWHzerEdtES4GGh2nDO_LE7V-UtYiIlkSDZzI
 *   URL: https://docs.google.com/spreadsheets/d/1bvpdz4IWHzerEdtES4GGh2nDO_LE7V-UtYiIlkSDZzI/edit
 *
 * To let any public website visitor write directly from their browser into this
 * Google Sheet (frontend-only), deploy google-apps-script/Code.gs inside this
 * sheet (Extensions -> Apps Script -> Deploy -> Web app) and paste the /exec
 * URL into GOOGLE_SHEETS_WEB_APP_URL below (or inside the Data Console Ctrl+Shift+D).
 */
window.YN_CONFIG = {
  COMPANY_NAME: 'YN Technology',
  GOOGLE_SHEET_ID: '1bvpdz4IWHzerEdtES4GGh2nDO_LE7V-UtYiIlkSDZzI',
  GOOGLE_SHEET_DISPLAY_URL: 'https://docs.google.com/spreadsheets/d/1bvpdz4IWHzerEdtES4GGh2nDO_LE7V-UtYiIlkSDZzI/edit',
  GOOGLE_SHEETS_WEB_APP_URL: 'https://script.google.com/macros/s/AKfycbxGOBCfztV-dOSShloqZtcxbkzG8QkR1tDs6vbR9YJVnoRgTf8QZ42X0Veiuxo7VdMQrg/exec',
  SHARED_SECRET_TOKEN: 'YNT-DEEP-ANALYTICS-2026', // Must match Code.gs SHARED_TOKEN
  ENABLE_BEHAVIORAL_TELEMETRY: true,
  STORAGE_KEYS: {
    SUBMISSIONS: 'ynt_submissions_v1',
    BRIEF_CART: 'ynt_project_brief_cart_v1',
    CUSTOM_ENDPOINT: 'ynt_custom_sheets_url_v1',
    SESSION_ANALYTICS: 'ynt_session_telemetry_v1'
  }
};
