# Portfolio

## Smart TV home scene

The home route renders only `components/InteractiveTvScene.tsx`: a React Three Fiber scene with a procedural walnut media console, beveled OLED television, metallic V-feet, studio lighting, shadows, and orbit controls. The on-screen picture is a live canvas texture. A compact DOM remote is the only control overlay; the former portfolio sections remain in the repository but are not mounted on the homepage.

### Customize the display

Edit `channels` and the `drawAurora`, `drawCoast`, `drawCity`, and `drawGarden` canvas routines in `components/InteractiveTvScene.tsx` to change channel names or visuals. `TvScreen` owns the canvas texture; the remote state controls power, channel, volume, mute, and ambient/color-bar input modes.

### Add a channel

Add an entry to `channels`, add its canvas drawing function, then update the channel-up/down state cycle. Keep the channel array and drawing routine indices aligned.

### Tune camera and furniture

The required desktop camera defaults and `OrbitControls` are in `InteractiveTvScene`. `ResponsiveCamera` widens the view on portrait screens. Adjust `MediaConsole`, `Television`, and `Rod` dimensions and positions to customize the cabinet, screen, and stand feet.

### Customize the admin studio

The `/admin` login, navigation, content cards, and forms are in `components/AdminDashboard.tsx`; their visual tokens and responsive rules are grouped in `app/globals.css` under the admin selectors. About, experience, certificates, and messages continue to use the existing protected API routes. Configure `ADMIN_USERNAME` and `ADMIN_PASSWORD` for access, plus the existing GitHub and Supabase environment variables for publishing and inbox operations.

### Run and deploy

Use the existing commands: `npm run dev` for local work, `npm run build` to validate a production build, and `npm run start` to serve the build. Deploy through the existing Next.js/Vercel setup. React Three Fiber and Drei power the scene; no external 3D models are required. The city environment preset loads its lighting asset at runtime.