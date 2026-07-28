# BODYNEX Admin Web Dashboard

Plain HTML + CSS + JavaScript. Talks to the same Spring Boot backend over REST.

## Run it
Open this folder in VS Code and use the "Live Server" extension:
  - install "Live Server" (by Ritwick Dey)
  - right-click index.html  ->  "Open with Live Server"
It opens at something like http://127.0.0.1:5500/index.html

(You can also just double-click index.html, but Live Server avoids browser
file:// quirks and auto-reloads on edits.)

## Sign in
  email:    admin@bodynex.com
  password: Admin@123

A normal USER account will be refused here — users sign in via the Android app.

## Files
  index.html        admin login page
  dashboard.html    the dashboard (stats, charts, users)
  css/styles.css    all styling
  js/config.js      API_BASE url (change if backend isn't on localhost:8080)
  js/login.js       login + role check + token storage
  js/dashboard.js   auth guard, data fetching, charts, user actions

## Notes
- The backend must be running (port 8080) and XAMPP MySQL up.
- Numbers start small because the database is fresh; they grow as real users
  register from the app. Charts render whatever the API returns.
