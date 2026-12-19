# Vinodrai Admin · Phase 1

Use Node 22.12 or newer. Install with `npm ci`, run `npm run dev` and open [Vinodrai Admin](http://127.0.0.1:5175/login). Sign in with a backend account's username and password.

Development forwards `/api/v1/` to `https://vinodrai-965df8cfa7f3.herokuapp.com` without requiring an environment file. Changes on localhost affect real backend records. The backend team describes CORVINA readings as simulated. No local demo records are migrated.

On Netlify, build with `npm run build`, publish `dist` and leave `VITE_API_BASE_URL` unset. Vite copies `public/_redirects` to the published directory. Keep the Heroku proxy for `/api/v1/*` above the fallback for app routes such as `/machines`. An empty JSON POST to `/api/v1/auth/login` should return a 400 JSON validation error.

Other static hosts need equivalent routing or a direct API URL. For direct requests, set `VITE_API_BASE_URL=https://vinodrai-965df8cfa7f3.herokuapp.com/api/v1` before building and allow the frontend origin through backend CORS.

- The browser stores the access and refresh tokens in session storage. Sign out after use.
- Platform administrators manage buyers, machines, users, machine access, documents, shared contact and integrations. Buyer creation includes the first Client Admin username and password. Company email is optional. Open the saved customer to register machines.
- Client Admins manage operators and machine nicknames. Client Users see permitted machine modules. Server authorization is authoritative.
- Creation uses separate routes. Edits and deletion confirmations use side panels. The catalogue is read-only. The handoff does not include buyer or machine deletion.
- The handoff only demonstrates MANUAL and DIESEL. Confirm other document and fuel codes with the backend team before rollout. Verify actual PDF metadata, permission shapes and report fields against an authenticated account.
- Run `npm test` and `npm run build` before release. Phase 1 API tests use isolated fixtures and never write to Heroku.

## Mobile checks

Run `npm run build` followed by `npm run test:mobile` with Google Chrome installed. The test serves the production build locally with the backend proxy disabled and uses isolated API fixtures. It checks phone, landscape, tablet and desktop widths across administrator, client admin and operator views. Set `SHOTS` to a directory outside the repository to save phone screenshots.
