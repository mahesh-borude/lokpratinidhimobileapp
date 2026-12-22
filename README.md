# आपला लोकप्रतिनिधी — Citizen App (React Native / Expo)

Citizen service & grievance app for the Omerga constituency. Built with **Expo SDK 58 + React Native + TypeScript + Expo Router**.

## Run

```bash
npm install
npm start          # scan the QR with Expo Go (Android/iOS)
npm run android    # Android emulator
npm run web        # browser preview
```

Checks: `npm run typecheck` · `npx expo lint` · `npx expo-doctor`

## Features

- **Home** — greeting, MLA card, register banner, new request / my requests, health emergency card, service grid, recent requests, stats, helpline
- **Registration** — mobile → OTP (demo: any 4 digits) → name, area, village, address
- **Raise request** — 3 steps: service + type → details + photos → review → request ID (`ALP-2026-NNNN`)
- **My requests** — filters (all / pending / resolved), detail with progress timeline
- **Emergency** — call 108, ambulance / hospital / medicine request (`EMG-2026-NNN`)
- **Notices** — with unread badge on the tab
- **Profile** — stats, language, edit profile, logout, reset demo data
- **3 languages** — मराठी / हिंदी / English, switchable anywhere

## Structure

```
src/
  app/                  # screens (Expo Router: every file = route)
    (tabs)/             # bottom tabs: index, services, requests, notifications, profile
    onboarding.tsx      # registration
    raise.tsx           # new request (?service=personal|community|education|agri|health)
    request/[id].tsx    # request detail + timeline
    emergency.tsx
  components/           # ui.tsx (Button, Card, Field, Chip…), domain.tsx (StatusBadge, RequestCard…)
  constants/theme.ts    # colors, fonts, spacing — rebrand here
  data/                 # services catalog, demo data
  i18n/                 # strings.ts (mr/hi/en) + useT() hook
  store/useAppStore.ts  # Zustand store persisted to AsyncStorage
  types/
```

## Backend (API server)

The app talks to the API in `server/` (Node 22 + Hono + built-in SQLite). It owns all data,
login (mobile OTP + JWT), request routing and permissions.

```bash
npm run server:install   # first time only
npm run server           # API on http://localhost:4000 (keep it running)
npx expo start           # the app, in a second terminal
```

- **Phone (Expo Go):** the app finds the API on the same computer automatically
  (`http://<computer-LAN-IP>:4000`). Phone and computer must be on the same Wi-Fi, and Windows
  Firewall must allow Node on port 4000 (accept the prompt the first time).
- **Remote demo (client in another city):** `npm run demo:tunnel` opens free Cloudflare tunnels for
  the API and Expo and prints an `exps://…` link to open in Expo Go. Keep the window open and the
  laptop awake; the link changes on every run.
- **Deployed server:** set `EXPO_PUBLIC_API_URL=https://your-api.example.com` before building the app.
- **OTP:** until an SMS provider is connected (`sendOtpSms` in `server/src/auth.ts`), the OTP is
  printed in the server console and shown in the app as "Demo OTP".
- **Data:** `server/data/` (database + uploaded photos). Delete the folder to start again, or use
  "Reset demo" in the admin's Account tab (demo mode only).
- **Demo vs live:** `DEMO_MODE` (default: on in development, off when `NODE_ENV=production`).
  Demo mode loads sample citizens and requests, lists the staff accounts on the login screen and
  shows "Reset demo". Live mode starts with no citizens and no reset button.
- **Staff:** the 13 posts (1 admin + 3 areas × 4 services) are created on first start from
  `src/data/staff.ts`. On a live server set `ADMIN_PHONE` to the real admin's number; the admin
  then sets each officer's name and mobile number in the app (Team tab → ✎).
- **Routing:** health requests → admin (urgent); every other request → the officer post for that
  area + service.

| API | Who |
|---|---|
| `POST /auth/otp`, `POST /auth/verify`, `POST /auth/register` | everyone |
| `GET/PUT /me` | logged-in user |
| `GET /requests`, `GET /requests/:id` | citizen: own · operator: own queue · admin: all |
| `POST /requests` | citizen |
| `PATCH /requests/:id/status` | assigned operator or admin |
| `GET /emergencies` · `POST /emergencies` · `PATCH /emergencies/:id` | citizen own / admin · anyone · admin |
| `POST /uploads`, `GET /uploads/:file` | citizen (or during sign-up) |
| `GET /config`, `GET /staff` | everyone (demo mode flag, office directory) |
| `PUT /staff/:id` | admin (name + mobile number) |
| `POST /admin/reset` | admin, demo mode only |

## Build APK / store release

```bash
npx eas-cli@latest build -p android --profile preview   # APK
npx eas-cli@latest build -p android                     # Play Store AAB
```

Placeholders to fill: helpline number (`tel:0000000000` in Home and Request detail), app icon & splash in `assets/images/`.
