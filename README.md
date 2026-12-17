# Muhammed Aslam Portfolio

Premium React portfolio with a Django REST CMS.

## Frontend

```powershell
cd frontend
npm install
npm run dev
npm run lint
npm run typecheck
npm run build
```

For local development, Vite proxies `/api` to Django at `http://127.0.0.1:8000`, keeping browser API requests on the frontend origin. Set `DJANGO_API_PROXY_TARGET` if Django runs elsewhere. `VITE_API_BASE_URL` defaults to `/api`; use an absolute API URL only when the frontend and API are deployed separately.

## Backend

```powershell
cd backend
python -m pip install -r requirements.txt
python manage.py migrate
python manage.py seed_portfolio
python manage.py runserver
```

Create an administrator through Django with an explicit username and password; no known credentials are shipped.

## Vercel frontend deployment

Deploy the repository root (`.`) as the Vercel project Root Directory. The root `vercel.json` installs and builds the frontend from `frontend/`, publishes `frontend/dist`, and rewrites frontend routes (including `/projects/:slug`) to the SPA entry point. The rewrite excludes `/api` so API requests are not served the React app.

In the Vercel project environment variables, set `VITE_API_BASE_URL` to the public Django API base URL, including `/api` (for example, `https://api.example.com/api`). Do not use `localhost` or `127.0.0.1` for a deployed frontend. Configure Django to allow the Vercel frontend origin through its host and CORS settings, then redeploy the frontend after changing the rewrite or environment variables. Django remains a separately deployed service.

## Docker

```powershell
docker compose up --build
```

MySQL credentials are development defaults only. Replace secrets and configure a secure production Django secret key and allowed hosts before deployment.
