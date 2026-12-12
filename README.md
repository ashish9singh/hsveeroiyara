# सरस्वती विद्या निकेतन / राजकीयकृत उच्च विद्यालय वीर ओइयारा, धनरुआ (पटना) — Modern 3D School Website & Google Sheets CMS

## 1. Project Architecture
```text
school-website/
├── index.html                  # Public mobile-first 3D school portal
├── admin/
│   ├── login.html              # Secure admin login portal
│   ├── dashboard.html          # Role-based CMS dashboard
│   └── js/                     # Admin auth & module managers
├── css/                        # Modular CSS (variables, base, layout, components, animations, responsive, admin, print)
├── js/                         # Modular frontend JS (config, data, theme, navigation, notices, teachers, timetable, academics, integrations, main)
├── google-apps-script/         # Backend API (Code.gs, Auth.gs, Notices.gs, Teachers.gs, Timetable.gs, Marks.gs, Settings.gs, Utilities.gs)
├── sheets-template/            # Ready-to-import CSV templates for all 13 Google Sheet tabs (including Students_Marks)
└── README.md                   # Complete setup, security & deployment manual
```

## 2. Step-by-Step Google Sheets & Apps Script Setup
1. **Create Google Spreadsheet**:
   - Create a new Google Sheet named `SVN_Dhanarua_Website_CMS`.
   - Create these exact 13 tabs and import the corresponding CSV headers from `sheets-template/`:
     1. `Notices`
     2. `Teachers`
     3. `Class_Teachers`
     4. `Classes`
     5. `Timetable`
     6. `Academic_Calendar`
     7. `Downloads_Forms`
     8. `Website_Settings`
     9. `Gallery`
     10. `Quick_Links`
     11. `Admin_Users`
     12. `Activity_Log`
     13. `Students_Marks`
   - Copy the Spreadsheet ID from the URL (`https://docs.google.com/spreadsheets/d/<SPREADSHEET_ID>/edit`).

2. **Deploy Google Apps Script Backend**:
   - In your Google Sheet, open **Extensions → Apps Script**.
   - Create script files matching `google-apps-script/` (`Code.gs`, `Auth.gs`, `Notices.gs`, `Teachers.gs`, `Timetable.gs`, `Marks.gs`, `Settings.gs`, `Utilities.gs`) and paste their contents.
   - In `Utilities.gs`, set `SPREADSHEET_ID` to your new Spreadsheet ID.
   - Select `bootstrapInitialSuperAdmin` in the Apps Script toolbar and click **Run** once to initialize the `superadmin` account with salted SHA-256 credentials inside `ScriptProperties` (never stored in the sheet).
   - Click **Deploy → New deployment → Web app**:
     - **Execute as**: `Me`
     - **Who has access**: `Anyone`
   - Copy the generated Web App URL (`https://script.google.com/macros/s/.../exec`).

3. **Connect Frontend**:
   - Open `js/config.js` and replace `"REPLACE_WITH_DEPLOYED_APPS_SCRIPT_WEB_APP_URL"` with your Web App URL.
   - Log in at `admin/login.html` using `superadmin` and the initial password set in `bootstrapInitialSuperAdmin()`, then create staff accounts with appropriate roles (`Administrator`, `Editor`, `Viewer`).

## 3. GitHub Pages Deployment
1. Push the `school-website/` folder contents to your GitHub repository (`main` branch).
2. Open **Repository Settings → Pages → Source: Deploy from a branch (`main` / `/root`)**.
3. Your school website and `/admin/login.html` dashboard will be live over HTTPS.

## 4. Security Architecture & Limitations Assessment
- **Implemented Protections**: Salted SHA-256 password hashes stored strictly in `PropertiesService.getScriptProperties()` (never in public sheets or frontend code), 2-hour expiring session tokens in `CacheService`, 5-attempt login lockout rate limiting, `LockService` write concurrency protection, server-side RBAC enforcement, and server-side APAAR record matching so the entire student sheet is never exposed to browsers.
- **Production Security Note**: Google Apps Script Web Apps execute under the script owner's Google account and rely on custom bearer tokens passed in JSON payloads rather than `HttpOnly` secure cookies. For enterprise-grade identity requirements (SSO/MFA), pair the frontend with Firebase Authentication or Cloudflare Access in front of the API.
