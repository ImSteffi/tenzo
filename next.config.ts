import type { NextConfig } from "next";

/** Headers every response gets. */
const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  // The 3D viewer needs fullscreen, pointer lock and WebXR, so those stay allowed.
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()" },
];

/**
 * Pages that may only be framed by our own site (clickjacking protection).
 * Viewer routes are left out so a tour can still be embedded elsewhere.
 * Scripts are not restricted here: the splat viewer loads WASM and workers,
 * so a script-src policy needs its own testing before it goes live.
 */
const framedBySelfOnly = [
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "Content-Security-Policy", value: "frame-ancestors 'self'; base-uri 'self'; object-src 'none'; upgrade-insecure-requests" },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  images: {
    // Unsplash photos go through /_next/image, so visitors never connect to Unsplash.
    remotePatterns: [{ protocol: "https", hostname: "images.unsplash.com", pathname: "/**" }],
  },
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      {
        source: "/((?!ss/|hero-viewer|stage|_next/).*)",
        headers: framedBySelfOnly,
      },
    ];
  },
};

export default nextConfig;
