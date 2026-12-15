# Still

A Next.js App Router video meeting site for up to ten people. The browser calls two public Supabase Edge Functions through `supabase.functions.invoke`. LiveKit Cloud handles media and room expiry. No database, accounts, or chat history.

## Setup

1. Use Node.js 24 and run `npm ci` in this folder.
2. Create a project in [LiveKit Cloud](https://cloud.livekit.io/). Copy its WebSocket URL beginning with `wss://`. Under project settings, open API Keys, create a key and save its secret.
3. In the Supabase dashboard, use the project URL and public anon key from your project's settings. No service-role key is needed.
4. If you don't already have `.env.local`, copy `.env.example` to `.env.local`. Fill in the three public values. Use the LiveKit WebSocket URL for `NEXT_PUBLIC_LIVEKIT_URL`.
5. Create a separate ignored file named `.env.livekit` in this directory. Add one assignment per line for `LIVEKIT_URL` (the same WebSocket URL), `LIVEKIT_API_KEY` and `LIVEKIT_API_SECRET`. Keep these credentials out of Vercel and Git.

## Deploy the functions

Run these commands in this folder using an account with access to the supplied Supabase project. Change the project reference if using a different project.

```sh
npx supabase login
npx supabase link --project-ref pfpquuhnlixivpdsluqj
npx supabase secrets set --env-file .env.livekit
npx supabase functions deploy create-room --use-api
npx supabase functions deploy get-token --use-api
```

Both functions accept POST and CORS preflight. JWT verification is disabled for both in `supabase/config.toml`. Anyone can create a room and anyone with its link can request a token. Monitor provider usage and apply rate limits at your gateway if needed.

## Run locally

Run `npm run dev` and open [localhost](http://localhost:3000). The local frontend uses the deployed functions. Restart Next.js after changing environment variables. Run `npm run build` and then `npm start` to test a production build.

## Deploy to Vercel

Import the Git repository into Vercel. Select `6` as the root directory and the Next.js preset. Add all three public variables from `.env.local` to the appropriate environments and deploy. Redeploy after changing public variables. Use HTTPS for camera, microphone, screen sharing and clipboard access away from localhost.

## Check a meeting

Open a generated link in two browsers. Join with different names, check audio and video, share a screen on desktop, then leave both calls. LiveKit is configured with a 600-second initial timeout and a 30-second departure timeout. Cleanup can take longer. In a live test the link still worked at 54 seconds and was invalid at 60 seconds. After deletion, submitting the pre-join form returns the invalid meeting screen. Only a new link can start a new meeting through the app.

The room check happens immediately before issuing a token. Removing a room does not itself invalidate an already issued JWT. A still-valid token could recreate the room if used directly with LiveKit while automatic room creation is enabled. The app requests a fresh token on every join and rejoin.

## Source layout

```text
6/
  app/
    api.ts
    icon.svg
    layout.tsx
    page.tsx
    shell.tsx
    style.css
    room/[id]/
      loading.tsx
      meeting.tsx
      page.tsx
  public/lake.svg
  supabase/
    config.toml
    functions/
      _shared/http.ts
      create-room/index.ts
      get-token/index.ts
  .env.example
  .gitignore
  deno.lock
  next.config.ts
  package.json
  package-lock.json
  README.md
  tsconfig.json
```

See the [Supabase deployment guide](https://supabase.com/docs/guides/functions/deploy) and [LiveKit room options](https://docs.livekit.io/reference/server-sdk-js/interfaces/CreateOptions.html).

