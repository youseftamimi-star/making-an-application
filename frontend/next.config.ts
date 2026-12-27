import type { NextConfig } from "next";

// The browser only talks to this app; /api/* is forwarded to the backend service, so the session
// cookie stays first-party. `next build` bakes this URL in: changing BACKEND_URL needs a rebuild.
const backendUrl = process.env.BACKEND_URL;
if (!backendUrl && process.env.RAILWAY_ENVIRONMENT_NAME) throw new Error("BACKEND_URL is not set");

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // The e2e run uses its own build dir so it can run next to `npm run dev`.
  distDir: process.env.NEXT_DIST_DIR || ".next",
  async rewrites() {
    return [{ source: "/api/:path*", destination: `${backendUrl || "http://localhost:4000"}/api/:path*` }];
  },
};

export default nextConfig;
