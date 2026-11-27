# Portfolio

## The Room hero

The home route presents only the client-side Three.js cutaway room: orbital spheres, instanced dust, the seated portrait avatar, and DOM-rendered content on the TV. The former section components remain in the repository but are intentionally not mounted on the homepage. The full resume is available to screen readers, while visitors browse compact summaries through the room's remote. Scene code lives in `components/RoomScene.tsx`; channel content and controls live in `components/RoomHero.tsx`.

### Replace placeholder models

Export optimized glTF/GLB assets for the avatar, armchair, television, remote, and satellite dish. In `components/RoomScene.tsx`, find the `TODO(model)` comments and replace the associated placeholder groups with `GLTFLoader` results. Keep the current group origins, camera focus points, TV screen position, avatar breathing hook, and dish servo group so controls and layout continue to work. Put public model files under `public/models/` and load them from `/models/...`.

### Add a channel

Add the channel name, number, action URL, and focus key to `channels` in `components/RoomHero.tsx`. Add the corresponding `ChannelName` union member and focus point in `components/RoomScene.tsx`, then add its DOM-rendered copy in the `room-tv-overlay` content switch. Pass any additional server-loaded channel data to `RoomHero` from `app/page.tsx`.

### Tune camera focus

Adjust the per-channel vectors in `focusPoints` in `components/RoomScene.tsx`. They are the camera's look-at targets; the camera eases toward them automatically. Room orbit drag is damped and clamped in the same scene component.

### Customize the admin studio

The `/admin` login, navigation, content cards, and forms are in `components/AdminDashboard.tsx`; their visual tokens and responsive rules are grouped in `app/globals.css` under the admin selectors. About, experience, certificates, and messages continue to use the existing protected API routes. Configure `ADMIN_USERNAME` and `ADMIN_PASSWORD` for access, plus the existing GitHub and Supabase environment variables for publishing and inbox operations.

### Run and deploy

Use the existing commands: `npm run dev` for local work, `npm run build` to validate a production build, and `npm run start` to serve the build. Deploy through the existing Next.js/Vercel setup; the hero is bundled with the app and needs no external model or rendering service. Three.js is installed as a regular dependency. The scene reduces pixel ratio, shadow size, orbital objects, and dust count on lower-capability devices, and switches to the profile image when WebGL is unavailable or reduced motion is requested.