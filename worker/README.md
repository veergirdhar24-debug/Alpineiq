# SlopeWise planning assistant (Cloudflare Worker)

This small server turns the app's plan into a written paragraph using Cloudflare Workers AI.
It uses the free daily allowance. On the free plan it stops with an error when the allowance
runs out; it does not bill you unless you upgrade to the paid Workers plan yourself.

## Set it up without installing anything

1. Create a free account at https://dash.cloudflare.com (no card needed).
2. In the dashboard open **Workers & Pages**, choose **Create**, then **Worker**. Start from the "Hello World" example, name it `alpineiq-planner`, and deploy it.
3. Click **Edit code**. Delete everything in the editor, paste the whole of `index.mjs` from this folder, and click **Deploy**.
4. Open the Worker's **Settings**, then **Bindings**. Add a **Workers AI** binding and name the variable `AI`. Deploy again if asked.
5. Copy the Worker's address. It looks like `https://alpineiq-planner.YOUR-NAME.workers.dev`.
6. Open `src/config.js` in this repo and put that address between the quotes after `aiUrl:`.

The dashboard's wording changes from time to time. If a step does not match, look for the same idea: make a Worker, paste the code, attach Workers AI as `AI`.

## Or with the command line

```
cd worker
npx wrangler deploy
```

## What it accepts

Two kinds of POST. A day plan: JSON facts (resort, time, limit, runs in order, closest parking and stop). A hotel request: a short wish in the skier's words plus the list of mapped hotels, and the model must pick from that list. The model is told never to state prices, availability or reviews, because the app does not have them. Anyone who finds the address could still use up the day's free allowance; that costs nothing, and the app falls back to the plain plan when it happens.
