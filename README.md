# PetCare — Pet Adoption and Management System

An original FSDL mini project: React frontend, Express/Node.js API and MongoDB Atlas persistence. The six sample pet profiles and generated portraits are **fictional teaching data**; the application is not a real adoption agency. No payments, home inspections, veterinary claims or actual adoption services are represented.

## Features
- Public pet catalog with species and name/breed/location filters.
- Adopter registration, sign-in, application submission, personal request history and pending-request withdrawal.
- Admin dashboard with counts, all applications, approve/reject/cancel/complete workflow, pet create/edit/archive/restore and adopter directory.
- JWT (2-hour lifetime), bcrypt password hashing, server-side role checks and exact CORS origin allowlist.
- Unique sparse database indexes: one active request per adopter/pet; one approved or completed placement per pet. Approval removes that pet from the public catalog; cancellation releases the placement. Archived profiles retain application history.
- Postman collection (35 requests / 90 assertions), Node tests, Docker Compose and GitHub Actions CI workflow.

## Project structure
```
PetCare/
  client/                React frontend (port 3000)
  server/                Node/Express server (port 5009)
  postman/               Postman collection
  .github/workflows/     CI and optional Render deploy hook
  compose.yaml           Local MongoDB + API + frontend containers
  render.yaml            Optional Render service blueprint
  README.md              This setup and demo guide
```

## 1. Requirements
Install Node.js 22 or a supported newer LTS version, Git and a code editor. For hosted deployment use your **own** GitHub, MongoDB Atlas, Render and Vercel accounts. Docker Desktop is optional for the local-only alternative. Keep credentials outside Git.

## 2. Prepare MongoDB Atlas
1. Create or select an Atlas cluster in your own account.
2. Under database access, create a separate database user (e.g. `petcare_user`) with read/write permission for the `petcare` database only. Generate a strong password. An Atlas login and database user are different credentials.
3. Allow your own current IP address and, for cloud deployment, the Render service's outbound IP ranges in Atlas network access. Avoid opening access to every address where possible. Do not alter other applications' database access.
4. Connect to your cluster using the Node.js driver connection string. Replace the password placeholder with its URL-encoded value; omit angle brackets. Store the full URI privately. Atlas creates the database and collections on first write.

## 3. Local setup (PowerShell)
Extract the ZIP. Open PowerShell in the **PetCare** folder.

```powershell
cd server
npm ci
npm run setup
notepad .env
```

Fill only `MONGO_URI` with your own valid Atlas connection string. The setup command generates a private random JWT secret and defaults to:

```dotenv
MONGO_URI=
DB_NAME=petcare
JWT_SECRET=
FRONTEND_URL=http://localhost:3000,http://127.0.0.1:3000
PORT=5009
```

Do not leave JWT_SECRET empty; the actual setup-generated value is already there. Do not commit this file. Keep localhost addresses exact; access the React app at localhost:3000, not a different LAN IP.

Create the sample catalog and administrator:

```powershell
npm run seed
$env:PETCARE_ADMIN_EMAIL = Read-Host "Choose admin email"
$env:PETCARE_ADMIN_PASSWORD = [System.Net.NetworkCredential]::new("", (Read-Host "Choose admin password (10+ characters)" -AsSecureString)).Password
npm run create-admin
Remove-Item Env:PETCARE_ADMIN_PASSWORD
npm start
```

Alternatively, omit password environment variable to generate a random password printed once. Record it privately; never share credentials or screenshot passwords. An existing email is not overwritten. Public registration never creates administrators.

Open http://127.0.0.1:5009/api/health and confirm `connected: true`. Keep that terminal running.

In a **new terminal** from the extracted PetCare folder:

```powershell
cd client
npm ci
npm start
```

Open http://localhost:3000. The development proxy forwards API requests to port 5009. If port 3000 is busy, stop the other frontend instead of accepting a different port without updating FRONTEND_URL. If the API reports connection issues, check the correct username and password, cluster status, Atlas IP access, and that `MONGO_URI` is nonempty.

## 4. Test the workflow before showing it
1. Browse all six sample pets and filter by species.
2. Register an adopter (use a fictional demo email). Select a pet and submit a request with a sample message.
3. View My requests; status should be Pending.
4. Sign out and sign in with the administrator credentials created in step 3.
5. Open Admin dashboard, inspect Applications and approve the request. A second approval for the same pet is blocked.
6. Verify the approved pet is hidden from the public catalog. Complete or cancel the approved request. Cancellation releases the pet for new applications if it is not archived.
7. Add a new pet in Pet management, edit its details, archive it, then restore it with Listing status = Active. Check the Adopters directory.
8. Sign back in as the adopter and verify the status. The browser uses in-memory session state; refreshing signs you out intentionally.

## 5. API tests
In a second PowerShell window open the server folder. Keep the API running.

```powershell
npm test
$env:POSTMAN_BASE_URL = "http://127.0.0.1:5009"
$env:POSTMAN_ADMIN_EMAIL = Read-Host "Enter exact admin email"
$env:POSTMAN_ADMIN_PASSWORD = [System.Net.NetworkCredential]::new("", (Read-Host "Enter admin password" -AsSecureString)).Password
npm run test:postman
Remove-Item Env:POSTMAN_ADMIN_PASSWORD
```

Run Newman on a demo/test database, not an operational database. It creates two synthetic adopters and a uniquely named pet, exercises the workflow and archives the test pet. Historical test applications remain; use a separate `petcare_test` database with its own admin and seed data if you want to keep the demo pristine. The collection can also be imported into Postman. Set the environment values `baseUrl`, `adminEmail` and `adminPassword` privately. Do not export an environment containing credentials.

**Build-time verification:** The React optimized build succeeded with the available local dependencies. Eight Node tests passed, and the 35-request/90-assertion collection passed against test-only in-memory model doubles. A real Atlas MongoDB, locked-dependency clean install, Docker build, and public cloud deployment have not yet been run here; the included CI workflow runs real MongoDB integration on GitHub. Browser runtime checks also remain to be completed. Use your own actual test results for your submission.

## 6. GitHub — use your friend's account tomorrow
Create a new empty GitHub repository named `petcare` under the intended owner's account. Do not initialize it with a README if pushing this folder for the first time. From the extracted **PetCare root**:

```powershell
git init
git branch -M main
git add .
git status
git commit -m "Complete PetCare full stack project"
git remote add origin https://github.com/YOUR_USERNAME/petcare.git
git push -u origin main
```

Replace YOUR_USERNAME with the actual GitHub username. Use her authorized login; she does not need to share her password. Inspect `git status` before committing and confirm that `.env`, `node_modules`, build output, credentials and tokens are not tracked. GitHub Actions runs tests against a temporary MongoDB, builds the frontend, and checks Docker image builds. CI credentials are synthetic and isolated.

## 7. Render — backend deployment
On her Render account, New > Web Service, connect the new GitHub repository. Configure:
- Name: any unique name, such as petcare-api
- Branch: main
- Root directory: server
- Runtime: Node
- Build command: `npm ci --omit=dev`
- Start command: `npm start`
- Health check path: `/api/health`
- Environment variables:
  - `NODE_VERSION` = 22
  - `MONGO_URI` = the private Atlas URI
  - `DB_NAME` = petcare
  - `JWT_SECRET` = a new strong private random value (generate it)
  - `FRONTEND_URL` = http://localhost:3000,http://127.0.0.1:3000 (initially; update after Vercel deployment)
- Choose the desired instance plan; a free plan may sleep. Render provides PORT automatically.

Deploy and open the Render service URL followed by /api/health. The API must return connected: true. The seeded pet profiles and admin account appear in the live application because the Render service and the local server use the **same Atlas database**. If using a different database, create the admin and run the seed against that database separately.

## 8. Vercel — frontend deployment
On her Vercel account import the GitHub repository. Choose root directory `client`, preset Create React App, install `npm ci`, build `npm run build`, output directory `build`. Set production environment variables:
- `REACT_APP_API_URL` = the exact HTTPS Render service origin, no /api suffix or extra quotes (public config, not a secret)
- `GENERATE_SOURCEMAP` = false
- `INLINE_RUNTIME_CHUNK` = false

Deploy. Copy the stable production Vercel domain (e.g. https://your-project.vercel.app). In Render edit FRONTEND_URL:
```text
http://localhost:3000,http://127.0.0.1:3000,https://your-project.vercel.app
```
Replace the example with the actual domain and redeploy the backend. Check catalog, sign-in, creation, admin workflow and request status again from the Vercel URL. If frontend environment variables change, redeploy the frontend so the new values are built in. Avoid setting FRONTEND_URL to a wildcard.

The optional render.yaml blueprint can also be used instead of manual service creation. If enabling the optional GitHub Actions Render deploy hook, store the hook only as the repository secret `PETCARE_RENDER_DEPLOY_HOOK`; never commit or share the URL. Vercel handles Git deployments separately.

## 9. Offline/local Docker alternative for the demonstration
This does not need an Atlas account, but the first build needs internet to pull images and packages.
1. Start Docker Desktop and wait until the engine is running.
2. From the PetCare root:
```powershell
cd server
npm run setup
cd ..
docker compose up -d --build
docker compose ps
docker compose exec api npm run seed
docker compose exec api npm run create-admin
```
Compose overrides MONGO_URI with a local container MongoDB; no MongoDB port is publicly exposed. Use the generated admin password privately. Open http://127.0.0.1:3009. Stop services with `docker compose down` (without -v to retain the database volume). This local deployment stops when the laptop shuts down. Do not run the host server and Compose API on the same port at the same time.

## 10. Final submission
Submit only the real GitHub repository and stable Vercel website links after the cloud workflow passes, plus screenshots and report if requested by your institution. The student should be able to explain and demonstrate the project. PetCare is an academic demo: real adoption services would require additional screening, consent, data protection, auditing, accessibility and operational support.
