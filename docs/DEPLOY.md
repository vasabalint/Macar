# Put Macar online

The app has two parts, so it goes on two services:

- The React front end goes on Vercel.
- The Express back end and its SQLite file go on Render.

Vercel cannot run the back end, because it has no disk that stays between requests.

## What you get

A public link that anyone can open and sign in to with the demo accounts in the README. The database is reset to the sample data every time the back end restarts. The free Render plan also goes to sleep after about 15 minutes, so the first request after a pause takes around a minute.

Run the real demo (live Gemini and Telegram) on your own laptop. Do not put your keys on the public copy. Anyone with the link could use up the AI quota or send messages to your Telegram chat. Without keys, the AI uses its fallback and alerts show `mock_delivered`.

## 1. Back end on Render

1. Sign in at render.com with GitHub.
2. Click **New**, then **Blueprint**, and choose the Macar repository. Render reads `render.yaml`.
3. When it asks for `GEMINI_API_KEY`, `TELEGRAM_BOT_TOKEN` and `TELEGRAM_CHAT_ID`, leave them empty.
4. Click **Apply**. Wait for the first deploy to finish.
5. Open `https://<your-service>.onrender.com/api/v1/health`. It should say the API and database are operational.

Copy the service address from the top of the Render page.

## 2. Front end on Vercel

1. Open `frontend/vercel.json` and replace `YOUR-BACKEND-NAME.onrender.com` with your Render address. Commit and push.
2. Sign in at vercel.com with GitHub.
3. Click **Add New**, then **Project**, and choose the Macar repository.
4. Set **Root Directory** to `frontend`. Vercel finds the Vite settings from `vercel.json`.
5. Click **Deploy**.

Vercel gives you a link like `https://macar.vercel.app`. Open it, sign in with a demo account from the README, and make one sale to check that the pieces are connected.

## If something fails

- **Sign-in says the server is not reachable:** the Render address in `vercel.json` is wrong, or the back end is still waking up. Wait a minute and try again.
- **The Render build fails on `tsc`:** check that the build command in `render.yaml` still has `--include=dev`.
- **Data disappears:** this is expected on the free plan. The sample data comes back after each restart.
