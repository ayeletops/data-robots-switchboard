# Shared web service

The GitHub Pages board calls https://switchboard-web-eight.vercel.app/api/ for public headlines and narration-provider status. This service runs independently of the owner's Mac. Its full source is included here; generated bundles and account credentials are excluded.

Use Node 24+, then `npm run build` in this folder. There are no application npm dependencies. The build compiles the sibling `switchboard-touch` source and bundles all public assets and 39 instrument samples. `npm test` checks the Pages origin and API behavior.

The existing Vercel project is `switchboard-web` in scope `ayeletops-7462`. After signing into Vercel CLI, link this folder to that project and run `npx vercel deploy --prod`. Never commit `.vercel` or account keys. The Pages origin is explicitly enabled for public API requests; no cookies or credentials are shared across sites.

Hosted narration uses the visitor's Hebrew browser voice or a separately configured server-side voice provider. Private Mac narration and Android notification collection are not part of this hosted service. Browser logs remain in each visitor browser. Git pushes do not automatically redeploy Vercel yet.
