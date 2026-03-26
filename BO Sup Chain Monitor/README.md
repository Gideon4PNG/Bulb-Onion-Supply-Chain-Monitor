# Bulb Onion Supply Chain Monitor

A lightweight field-to-market monitoring dashboard for bulb onion supply chains, covering the flow from small-scale farmers through aggregation, storage, transport, wholesale, and final market.

This project was built as a self-contained front-end prototype that runs locally in the browser without Node.js or external dependencies. It is designed to help visualize operational risk, prices, volumes, farmer/co-op records, and movement through the supply chain.

## What It Does

- Tracks the onion supply chain from farmer to final market
- Shows operational KPIs such as monitored volume, farmer share, loss rate, humidity, and transit delay
- Displays stage-by-stage supply chain status and alerts
- Stores dashboard values locally in the browser with `localStorage`
- Supports farmer-level and co-op-level record entry
- Exports summary, farmer, and co-op data as CSV files
- Includes a local route-style corridor view for supply flow
- Includes price and post-harvest loss trend charts

## Project Status

This is a prototype, not a production deployment.

The app currently uses realistic sample seed data created for demonstration purposes. It does not connect to live farm systems, sensor networks, ERP tools, GPS devices, or market feeds.

## Tech Stack

- HTML
- CSS
- Vanilla JavaScript
- PowerShell for the optional local server launcher

## Run Locally

### Option 1: Open the File Directly

Open `index.html` in your browser.

### Option 2: Start the Local Server

Double-click:

`start-server.bat`

Then open:

[http://localhost:8080](http://localhost:8080)

If port `8080` is already in use, run this from the project folder:

```powershell
powershell -ExecutionPolicy Bypass -File ".\start-server.ps1" -Port 8081
```

Then open:

[http://localhost:8081](http://localhost:8081)

## Project Structure

```text
.
|-- index.html
|-- styles.css
|-- app.js
|-- start-server.ps1
|-- start-server.bat
|-- README.md
`-- README.txt
```

## Main Features

### 1. Dashboard Controls

The control desk lets you update:

- season status
- participating farmers
- monitored onion volume
- loss rate
- farmer share of retail value
- storage humidity
- crate utilization
- transit delay
- farm-gate, wholesale, and retail prices
- stock cover
- 7-day price trend
- 7-day loss trend

These values are saved in the browser with `localStorage`.

### 2. Farmer Records

The farmer records section captures:

- farmer name
- village
- volume supplied
- quality grade
- farm-gate price
- destination co-op

### 3. Co-op Records

The co-op records section captures:

- co-op name
- hub location
- member count
- stored tonnes
- storage status
- destination market

### 4. CSV Exports

The app supports downloading:

- summary CSV
- farmer records CSV
- co-op records CSV

### 5. Route View

The route view is a stylized local corridor map that visualizes the flow from:

- farmers
- co-op hubs
- wholesale and final markets

It is not a real GIS or map API integration.

## Seed Data

The initial values in the app are manually seeded sample data. They were created to make the dashboard usable immediately and to simulate a realistic bulb onion supply chain scenario.

Examples include:

- sample farmer and co-op records
- sample prices
- sample humidity and transit delay values
- sample alerts
- sample trend data

If you want to make this operationally realistic, replace the seed data in `app.js` with real records from your own supply chain.

## Limitations

This project does not yet include:

- authentication or user roles
- database storage
- multi-user collaboration
- offline sync across devices
- live market integrations
- IoT sensor integration
- geospatial maps
- audit logs
- edit/delete flows for records

## Possible Next Steps

- connect to a real backend or database
- import farmer and co-op records from CSV
- add record editing and deletion
- add date-stamped transaction history
- add geospatial maps with coordinates
- add mobile-friendly field collection workflows
- add alerts based on real thresholds and timestamps

## GitHub Description Suggestion

`A lightweight bulb onion supply chain monitor for tracking farmers, co-ops, prices, storage risk, transport flow, and market movement.`

## License

You can choose the license that fits your intended GitHub use. MIT is a common choice for open source prototypes.
