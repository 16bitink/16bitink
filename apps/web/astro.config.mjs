import node from '@astrojs/node';
import { defineConfig } from 'astro/config';
import { inkfishBuildId } from '@16bitink/inkfish/build-id';

export default defineConfig({
  site: 'https://16bit.ink',
  // A standalone Node server, run on DigitalOcean App Platform (setup in the README).
  adapter: node({ mode: 'standalone' }),
  security: {
    // Done in src/middleware.ts instead (lib/originCheck.ts), the same rule
    // with an opt-out for the OAuth and MCP endpoints Claude calls from its servers.
    checkOrigin: false,
    // App Platform terminates TLS and forwards plain HTTP. Trust its
    // X-Forwarded-Proto/Host only for our own domains, so origin checks and
    // the Google sign-in callback see https://16bit.ink.
    allowedDomains: [
      { hostname: '16bit.ink', protocol: 'https' },
      { hostname: '**.ondigitalocean.app', protocol: 'https' },
    ],
  },
  trailingSlash: 'never',
  // The old combined terms page.
  redirects: { '/legal': '/terms' },
  build: { format: 'file' },
  // No Astro dev toolbar floating over the pages (and the game) in `astro dev`.
  devToolbar: { enabled: false },
  // The game packages ship TypeScript source; let Vite bundle them.
  vite: {
    ssr: { noExternal: ['@16bitink/inkfish', '@16bitink/inkcrab', '@16bitink/inkmine', '@16bitink/inkgecko', '@16bitink/inksnake', '@16bitink/inkpin', '@16bitink/inkheroes', '@16bitink/inktanks', '@16bitink/inkbrick', '@16bitink/inkfish2'] },
    // Ties the game's saved drawings (art cache) to its source.
    define: {
      __INKFISH_BUILD__: JSON.stringify(inkfishBuildId()),
      // When this build was made: a splash screen older than the deploy reloads (lib/build.ts).
      __SITE_BUILD__: JSON.stringify(Date.now()),
    },
    // Phaser is ~1.4 MB and loaded lazily on the play page only.
    build: { chunkSizeWarningLimit: 1600 },
  },
});
