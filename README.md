# CareerPath AI

CareerPath AI is a full-stack career intelligence application that turns a professional profile into a structured assessment. It analyzes the user's current role, experience, skills, projects, learning goals, market location, industry, and available study time with a local Ollama model, then presents:

- Skill strengths and transferable skills
- AI and automation exposure
- Potential future career paths
- Skill gaps and learning priorities
- A practical 12-month roadmap
- Approximate current and post-learning salary ranges
- Confidence, assumptions, and uncertainty
- PDF-friendly printable reports

The frontend is built with Angular 20 and Angular Material. The backend is an Express API that sends two structured prompts to the local Ollama `llama3.2:3b` model.

> **Privacy and deployment note:** CareerPath AI currently uses local services and hard-coded `localhost` URLs. It is not ready for a public hosted deployment without replacing those URLs and configuring CORS for the deployed frontend and API domains.

## Table of contents

- [Features](#features)
- [Technology stack](#technology-stack)
- [Architecture](#architecture)
- [Prerequisites](#prerequisites)
- [Local setup](#local-setup)
- [Running the project](#running-the-project)
- [API](#api)
- [Configuration](#configuration)
- [Testing and quality checks](#testing-and-quality-checks)
- [Project structure](#project-structure)
- [Deployment](#deployment)
- [GitHub publishing checklist](#github-publishing-checklist)
- [Security considerations](#security-considerations)
- [Known limitations](#known-limitations)
- [Troubleshooting](#troubleshooting)
- [License](#license)

## Features

- Guided multi-step career profile form
- Current role, experience, location, industry, skills, projects, and goals collection
- AI-generated career position and key observations
- Strength and importance ratings
- Automation exposure matrix for vulnerable and durable work
- Transferable skill mapping
- Future role recommendations with required skills and preparation horizons
- Weekly learning-hours-aware 12-month plan
- Monthly salary ranges derived from annual model estimates
- Tabbed report view for the complete report, skills, career paths, roadmap, and methodology
- Print/PDF export
- Loading stages and server-side validation feedback

## Technology stack

### Frontend

- Angular 20
- Angular CLI 20.3
- Angular Material 20
- RxJS 7
- TypeScript 5.9
- Server-side rendering support
- Karma/Jasmine unit tests

### Backend

- Node.js 22
- Express 5
- CORS
- Fetch API
- Ollama Chat API
- Native Node.js TypeScript stripping

### AI

- Ollama
- `llama3.2:3b`

## Architecture

```text
Browser / Angular UI
        |
        | POST http://localhost:3000/assess
        v
Express API
        |
        | POST http://localhost:11434/api/chat
        v
Local Ollama model
        |
        +-- Career assessment JSON
        +-- Structured salary estimate JSON
```

The Angular app sends profile data to the Express API. The API validates the minimum required fields, constructs a career prompt, asks Ollama for an assessment, then asks Ollama for a second salary estimate that follows a JSON schema. The Express API converts annual amounts to monthly ranges before returning the final report to the frontend.

## Data storage

No database or external account is required for the current implementation. Profile and report data are held in browser memory and are not persisted after a page refresh.

## Prerequisites

Install the following:

- [Node.js 22 LTS](https://nodejs.org/)
- npm, included with Node.js
- [Ollama](https://ollama.com/)
- A modern browser such as Chrome or Edge

Verify Node.js and Ollama:

```powershell
node --version
npm --version
ollama --version
```

## Local setup

Clone the repository and install both sets of dependencies:

```powershell
git clone https://github.com/<YOUR_USERNAME>/<YOUR_REPOSITORY>.git
cd <YOUR_REPOSITORY>

npm install
cd frontend
npm install
cd ..
```

Install and prepare the Ollama model:

```powershell
ollama pull llama3.2:3b
```

Start Ollama using the application normally or run:

```powershell
ollama serve
```

Ollama should be available at `http://localhost:11434`.

## Running the project

Use three terminals.

### Terminal 1: Ollama

```powershell
ollama serve
```

### Terminal 2: Express API

From the repository root:

```powershell
npm start
```

The API listens on `http://localhost:3000`.

For automatic backend restarts while editing:

```powershell
npm run dev
```

### Terminal 3: Angular frontend

```powershell
cd frontend
npm start
```

Open `http://localhost:4200`.

The default Angular development server watches source files and reloads the browser after changes.

## API

### Health check

```http
GET /health
```

Response:

```json
{
  "ok": true
}
```

### Generate an assessment

```http
POST /assess
Content-Type: application/json
```

Example request:

```json
{
  "currentRole": "Full Stack Developer",
  "experience": 11,
  "marketLocation": "India",
  "industry": "Software",
  "skills": "Node.js\nPHP\nJavaScript",
  "projects": "Team leadership\nClient communication",
  "learningGoals": "AI agents\nCybersecurity",
  "careerGoal": "Move into a senior AI-focused role",
  "weeklyLearningHours": 10
}
```

Required fields:

- `currentRole`
- `experience`
- `marketLocation`
- At least one `skills` entry

`skills`, `projects`, and `learningGoals` can be arrays or newline/comma-separated strings.

Success response shape:

```json
{
  "success": true,
  "profile": {},
  "assessment": {
    "currentAssessment": {},
    "skillStrengths": [],
    "automationExposure": [],
    "transferableSkills": [],
    "futureCareerPaths": [],
    "skillGaps": [],
    "learningPriorities": [],
    "12MonthRoadmap": [],
    "marketEvidence": {},
    "salaryOutlook": {},
    "confidenceAndUncertainty": {}
  }
}
```

Validation failure:

```json
{
  "success": false,
  "message": "Current role, experience, market location and skills are required."
}
```

## Configuration

The current service locations are hard-coded:

| Purpose | Default | Source |
|---|---|---|
| Angular frontend | `http://localhost:4200` | Angular CLI |
| Express API | `http://localhost:3000` | `src/server.ts` |
| Ollama API | `http://localhost:11434` | `src/server.ts` |
| Ollama model | `llama3.2:3b` | `src/server.ts` |
| Allowed frontend origin | `http://localhost:4200` | CORS configuration in `src/server.ts` |

For a hosted deployment, replace the hard-coded frontend API URL in `frontend/src/app/app.ts` and move the API origin, Ollama host, model name, and port behind environment variables. The frontend should also use Angular's environment configuration rather than a direct `http://localhost:3000` call.

The root `.env` file is not used by the current backend implementation. Do not add real secrets to the repository.

## Testing and quality checks

Run the frontend unit tests:

```powershell
cd frontend
npm test
```

Run the Angular production build:

```powershell
cd frontend
npm run build
```

Run the root ESLint check:

```powershell
npm run lint
```

Check the backend independently:

```powershell
npm start
Invoke-RestMethod -Uri http://localhost:3000/health
```

## Project structure

```text
.
|-- src/
|   `-- server.ts                 # Express API and Ollama integration
|-- frontend/
|   |-- src/
|   |   |-- app/
|   |   |   |-- app.ts           # Form, report state, and API client
|   |   |   |-- app.html         # Assessment form and report UI
|   |   |   |-- app.scss         # Application styling
|   |   |   |-- app.spec.ts      # Angular unit tests
|   |   |   `-- assessment.models.ts
|   |   |-- server.ts            # Angular SSR Express server
|   |   `-- styles.scss
|   |-- angular.json
|   `-- package.json
|-- package.json                  # Backend dependencies and scripts
|-- package-lock.json
|-- .gitignore
`-- README.md
```

## Deployment

CareerPath AI has two deployable pieces, but each deployment must address local Ollama access.

### Frontend: GitHub Pages or static hosting

The Angular build is a server-capable application. Use the appropriate frontend host or an Angular SSR host:

```powershell
cd frontend
npm run build
```

Production output is generated under `frontend/dist/frontend`.

GitHub Pages can host only static output. Because this project currently calls a separate local API, it will not work on GitHub Pages until the API is publicly reachable and the frontend URL is configurable.

### Backend

The Express API can run on a Node.js host. It must be able to reach Ollama:

- Ollama can run on the same server.
- Both services can run on a private network.
- A separately hosted Ollama endpoint must use authentication and restricted CORS/network access.

Before hosting:

1. Replace all hard-coded localhost URLs.
2. Read API, Ollama, frontend, and CORS settings from environment variables.
3. Configure CORS for the deployed frontend origin.
4. Use HTTPS for public frontend/API communication.
5. Add authentication or abuse controls if the API accepts public traffic.
6. Configure request limits and timeouts for long model calls.
7. Never expose Ollama directly to the public internet without an access-controlled proxy.

## GitHub publishing checklist

Before the first push:

```powershell
git add .
git status
git diff --cached --stat
```

Confirm that these files are **not** included:

- `.env`
- `node_modules/`
- `frontend/node_modules/`
- `dist/`
- `frontend/dist/`
- `.angular/`
- `coverage/`

Create a GitHub repository, then add and push the project:

```powershell
git init
git add .
git commit -m "Initial commit: CareerPath AI"
git branch -M main
git remote add origin https://github.com/<YOUR_USERNAME>/<YOUR_REPOSITORY>.git
git push -u origin main
```

If a secret was previously committed or staged, removing it from `.gitignore` is not enough. Rotate/revoke the secret and clean repository history using an approved history-rewrite process before sharing the repository.

## Security considerations

- Keep API keys, Ollama credentials, and private certificates out of source control.
- The current `.env` file is ignored but is not required by the backend.
- The API returns some model error text to the client in the `error` field. Restrict or sanitize detailed errors before public deployment.
- No authentication or rate limiting is currently implemented.
- Model output is untrusted text that is parsed as JSON. Keep live validation and timeouts in production.
- Salary values are estimates, not verified compensation data.
- Profile data is sent to the configured Ollama instance. Use only information appropriate for the deployment's privacy policy.

## Known limitations

- Ollama must run locally for the default setup.
- The frontend and backend URLs are fixed for local development.
- Salary ranges come from general model knowledge and are not live market data.
- There is no database or saved assessment history.
- The root test script is currently a placeholder.
- The included frontend test contains a legacy title assertion that may not match the new UI.
- The backend does not currently use environment variables for ports or model configuration.
- The OpenAI npm dependency is installed but the current assessment flow does not use it.
- The production Angular build currently exceeds the `angular.json` component-style budget (`8 kB`), so deployment may require adjusting or intentionally reviewing the configured bundle budgets.

## Troubleshooting

### `ECONNREFUSED` from the Express API

Confirm Ollama is running:

```powershell
ollama serve
```

Confirm the model is installed:

```powershell
ollama list
ollama pull llama3.2:3b
```

### CORS error in the browser

The backend allows `http://localhost:4200` by default. Confirm Angular is using port 4200 or update the CORS origin in `src/server.ts`.

### Ollama returns an empty or invalid response

- Retry the request after Ollama finishes loading the model.
- Confirm `llama3.2:3b` exists locally.
- Check backend terminal output for the model/provider error.
- Verify Ollama is reachable at `http://localhost:11434/api/tags`.

### Angular cannot reach the API

Confirm:

```powershell
Invoke-RestMethod -Uri http://localhost:3000/health
```

Then confirm the frontend is calling `http://localhost:3000/assess`.

### Build or memory issues

Stop old Node/Ollama processes, reinstall dependencies, and retry:

```powershell
npm install
cd frontend
npm install
npm run build
```

## License

No project license file is currently included. Before publishing or reusing this project, add an appropriate `LICENSE` file and confirm that the maintainers intend to make the code available under that license.
