# Portfolio

## Smart TV home scene

The home route renders only `components/InteractiveTvScene.tsx`, dynamically loading `components/InteractiveTvRuntime.tsx` on the client. The React Three Fiber scene has a living-room set, procedural walnut media console, OLED screen, floor-clamped 360-degree orbit, and an in-scene 3D remote animated with `@react-spring/three`. Its canvas screen is populated from the existing About, GitHub projects, experience, certificates, skills derived from published metadata, and public contact links. The former portfolio sections remain in the repository but are not mounted on the homepage.

### Add the scene models

Place `living-room.glb`, `person-reading-magazine.glb`, and `tv-remote.glb` in `public/models/`. The runtime checks for those files and loads each with Drei `useGLTF`; the scene currently contains no supplied GLBs, so procedural room, seated reader, and 3D remote fallbacks render until the files are added. Tune the asset transforms in `ModelAsset`, `Reader`, and `RemoteController` to match their exported origins and scale.

### Customize TV content

Edit `channels`, `pageCount`, and `drawPortfolioScreen` in `components/InteractiveTvRuntime.tsx` to change how real portfolio data appears on-screen. About, project, experience, and certificate text comes from the current site-content and GitHub data; Skills are derived from published project topics/languages and experience technologies. No demo records are injected. The physical remote selects each section, cycles pages, adjusts volume, toggles power/mute, and switches the room lamp.

### Tune camera and furniture

The desktop camera defaults and `OrbitControls` are in `InteractiveTvRuntime`. Horizontal azimuth is unrestricted for a full orbit; polar angle and distance keep the camera above the floor and inside the room bounds. Adjust `MediaConsole`, `Television`, and `Rod` to customize the cabinet, screen, and stand feet.

### Customize the admin studio

The `/admin` login, navigation, content cards, and forms are in `components/AdminDashboard.tsx`; their visual tokens and responsive rules are grouped in `app/globals.css` under the admin selectors. About, experience, certificates, and messages continue to use the existing protected API routes. Configure `ADMIN_USERNAME` and `ADMIN_PASSWORD` for access, plus the existing GitHub and Supabase environment variables for publishing and inbox operations.

### Run and deploy

Use the existing commands: `npm run dev` for local work, `npm run build` to validate a production build, and `npm run start` to serve the build. Deploy through the existing Next.js/Vercel setup. React Three Fiber, Drei, and React Spring power the scene; apartment environment lighting is loaded at runtime.