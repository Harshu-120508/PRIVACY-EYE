/** @type {import('next').NextConfig} */
const { PHASE_DEVELOPMENT_SERVER } = require('next/constants');

module.exports = (phase) => {
  // Adaptive deployment target:
  // 1. Local Next.js dev server: server mode so dynamic routes ([id]) work without listing runtime IDs
  // 2. Docker: OUTPUT_STANDALONE=true -> 'standalone'
  // 3. Vercel: VERCEL=1 -> native Next.js serverless with rewrites & headers
  // 4. Cloudflare Pages: default build -> static HTML export ('out' directory)
  const isDevServer = phase === PHASE_DEVELOPMENT_SERVER;
  const isStandalone = process.env.OUTPUT_STANDALONE === 'true';
  const isVercel = process.env.VERCEL === '1';
  const isExport = !isDevServer && !isStandalone && !isVercel;

  return {
    ...(isStandalone ? { output: 'standalone' } : isExport ? { output: 'export' } : {}),
    trailingSlash: isExport,
    reactStrictMode: true,
    images: {
      unoptimized: isExport,
      domains: ['localhost'],
    },
    ...(!isExport ? {
      async headers() {
        return [
          {
            source: '/(.*)',
            headers: [
              { key: 'X-Frame-Options',        value: 'DENY' },
              { key: 'X-Content-Type-Options', value: 'nosniff' },
              { key: 'Referrer-Policy',        value: 'strict-origin-when-cross-origin' },
              { key: 'X-XSS-Protection',       value: '1; mode=block' },
              { key: 'Permissions-Policy',     value: 'camera=(self), microphone=(self), geolocation=()' },
            ],
          },
        ];
      },
      async rewrites() {
        let rawBackend = process.env.BACKEND_API_URL;
        if (!rawBackend && process.env.NEXT_PUBLIC_API_URL && process.env.NEXT_PUBLIC_API_URL.startsWith('http')) {
          rawBackend = process.env.NEXT_PUBLIC_API_URL;
        }
        if (!rawBackend) {
          rawBackend = 'http://127.0.0.1:8000';
        }
        const backendUrl = rawBackend.replace(/\/api\/v1\/?$/, '').replace(/\/+$/, '');
        return [
          {
            source: '/api/v1/:path*',
            destination: `${backendUrl}/api/v1/:path*`,
          },
          {
            source: '/docs',
            destination: `${backendUrl}/docs`,
          },
          {
            source: '/openapi.json',
            destination: `${backendUrl}/openapi.json`,
          },
        ];
      },
    } : {}),
  };
};
