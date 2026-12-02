# Skyday — Weather App

A fast, installable weather web app: current conditions, hourly and multi-day forecasts for any city, in English and Egyptian Arabic.

**Live site:** https://skyday-app.github.io/

## Features

- Current weather: temperature, feels like, humidity, wind, pressure, visibility, UV index
- Hourly forecast and multi-day forecast
- Air quality index with health guidance
- Sunrise, sunset, moonrise, moonset, and moon phase (computed offline)
- City search, or one-tap weather for your current location
- English / Arabic interface
- Installable as an app (PWA) with offline caching
- Optional weather notifications via OneSignal

## Tech

- Plain HTML, CSS, and JavaScript. No frameworks, no build step.
- [Open-Meteo](https://open-meteo.com/) APIs for weather, geocoding, and air quality (free, no API key)
- [BigDataCloud](https://www.bigdatacloud.com/) reverse geocoding to name the current location
- [OneSignal](https://onesignal.com/) for web push notifications
- Hosted on GitHub Pages

## Project structure

```
index.html             Main page
style.css              Styles
app.js                 App logic: search, forecast rendering, notifications
moon.js                Moon phase calculations (offline)
sw.js                  Service worker (offline cache)
OneSignalSDKWorker.js  OneSignal service worker
manifest.json          PWA manifest
icons/                 App icons and favicons
.github/workflows/     Icon build workflow
```

## Running locally

It is a static site. Serve the folder with any static server, for example:

```
npx serve .
```

Then open the printed URL.

## Deployment

Every push to `main` deploys automatically to GitHub Pages.
