# Atmos Weather

A responsive live weather and forecast dashboard built with plain HTML, CSS, and JavaScript.

## Features

- Current weather conditions
- Hourly forecast for the next 24 hours
- Seven-day forecast
- City search using Open-Meteo geocoding
- Optional browser geolocation
- Celsius and Fahrenheit switching
- Responsive layout and accessible status messages
- Saved location and temperature preference using browser local storage
- Custom SVG favicon
- Privacy Policy and Terms and Conditions starter pages

## Run locally

Because the dashboard uses browser fetch requests, run it from a local web server rather than opening the HTML file directly.

### Option 1: VS Code Live Server
1. Open this folder in Visual Studio Code.
2. Install the Live Server extension.
3. Right-click `index.html` and select **Open with Live Server**.

### Option 2: Python
Run this command from the project folder:

```bash
python -m http.server 8000
```

Then open `http://localhost:8000`.

## Weather data

This project uses the Open-Meteo Forecast API and Geocoding API. No API key is required for the standard public endpoints. Check the provider's current terms, attribution requirements, and usage limits before deploying:
- https://open-meteo.com/

## Before public launch

- Buy or configure your own custom domain.
- Deploy the project to a static host and connect the domain.
- Enable HTTPS.
- Replace the privacy and terms templates with publisher details and policies that match your actual setup and jurisdiction.
- Add a real contact address for the site owner.
- Test city search, geolocation permission and denial, both temperature units, mobile layouts, and API failure states.
- Confirm the hosting provider's terms and the weather provider's current attribution requirements.
- Verify the favicon appears in the deployed browser tab.

The project intentionally contains no fake reviews, customer counters, testimonials, analytics counters, or third-party “made with” badge.

## Project structure

```text
live-weather-dashboard/
├── index.html
├── styles.css
├── app.js
├── favicon.svg
├── privacy.html
├── terms.html
└── README.md
```

## Note

The privacy and terms pages are starter templates, not legal advice. Update them before operating the site publicly.
