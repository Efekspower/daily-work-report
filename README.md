# Daily Work Report v1.15 — GitHub Pages deployment

This web app is configured with the dedicated Daily-Work-Report Supabase project. It does not connect to Inventory QR.

## Deploy (no command line needed)

1. Extract this package and upload **all extracted files** to the root of Efekspower/daily-work-report using the GitHub web interface. Do not upload the ZIP itself or a containing directory.
2. Commit directly to main. Go to repository Settings > Pages.
3. Under Build and deployment, select "Deploy from a branch", then "main" and "/ (root)". Click Save and wait for deployment.
4. Open the URL displayed by GitHub Pages. Expected: https://efekspower.github.io/daily-work-report/

## Create the private login before use

Open https://supabase.com/dashboard/project/rryqzuajavzimmjdhdmg . The database schema and private photo bucket have already been created and checked. Do not run the schema SQL again unless setting up another empty project.

Under Authentication > Users, add your own user with the email and strong password you want to use in this app. Confirm the user email in the dashboard if appropriate. Disable public signup for a personal application in Authentication settings. Do not enter or commit your password anywhere in GitHub. The publishable API key included in config.js is intended for public browser use; database RLS is what protects work logs. Never put a service-role or secret key into the frontend.

Set the Site URL in the project's Authentication URL configuration to the exact deployed Pages URL. No GitHub login to the report app is required; sign in to the report app with the account you just created through Supabase.

## Version 1.1

- A weak or lost connection no longer signs you out; the app offers Retry.
- Unfinished entries are kept as a draft on the device until saved, discarded or signed out. Photos are not part of the draft.
- Large photos are resized before upload, previewed, and can be added in several steps.
- Report photos are shown whole, in rows of up to three, numbered, with an optional description (`photo_captions` column).
- Continue adds a new entry for an unfinished job; entries are linked by `thread_id` and reports show the start and completion dates.
- Pending and Blocked jobs record the reason (`hold_reason`); reports show the waiting period.
- Every job has a short ID made by the database: start date/number, e.g. 211226/1. Continued entries keep it.
- The Guide tab explains statuses, numbering and short forms.
- Job history has List and Calendar views. New jobs are added only there; the calendar fills in the selected date.
- Home shows one line a day from `quotes.js`: Malay proverbs and ancient quotes take turns.
- The Back button moves between pages, and saved PDFs are named by date and project.

## Releasing a change

Raise the `?v=` number on all four files in `index.html`. Browsers keep files for 10 minutes; the new number makes every device load the new version. The Account page shows the version in use.

## Development

The current version has no build dependencies. A4 PDF reports use the browser/mobile print dialog via Print / Save PDF. Use Save as PDF or a suitable Share/Print option.

Files are placed at the repository root to simplify web upload. The SQL file is for schema reference; real data, user accounts and job photos stay inside Supabase.

Live authentication, upload and phone PDF testing must be completed before entering operational/customer records.

## Inspection tab (v1.11)
Three monthly inspections (forklift, generator set, warehouse), visible only to approved accounts. The approved email addresses (`inspection_access`) and the machine details, form numbers and logo (`inspection_forms`) are stored in the database, never in this repository. Database triggers keep one job entry in `job_logs` for each inspection. The database changes are recorded in the project's Supabase migration history (`add_inspections`, `inspection_job_entry`, `inspection_types`); `supabase_inspections.sql` is the first of these.
