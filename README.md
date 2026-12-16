# CarePoint Clinic

## Run on your computer
Install Node.js 18+, then double-click `start.bat` (or run `npm start`) and open http://localhost:3000.

Ready accounts, password `Clinic@2026`: admin@, doctor@, reception@, manager@, sara@ (all `@clinic.local`).
Change these passwords before real use.

## Put it online (opens on any phone)
1. Upload this folder to a GitHub repository.
2. On Render or Railway create a Node web service (start command `npm start`).
3. Add a persistent disk and set `DATA_DIR` to its path, or data is lost on restart.
4. Set `ADMIN_PASSWORD` before the first start. Use the HTTPS link the host gives you.
On the phone: open the link, then "Add to Home screen".

## Before using it with real patients
Not included yet: online payment gateway, SMS/email, password reset, doctor working hours and leave,
automated backups (copy data.json daily). Data is a JSON file, fit for one small clinic on one server.
