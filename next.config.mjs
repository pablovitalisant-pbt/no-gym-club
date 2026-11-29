// ponytail: activado en Slice 1b tras crear i18n/request.ts
import createNextIntlPlugin from 'next-intl/plugin';

const withNextIntl = createNextIntlPlugin();

/** @type {import('next').NextConfig} */
const nextConfig = {
  // c14: cabeceras estaticas. CSP queda pendiente (requiere nonces y QA visual).
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          {
            key: 'Permissions-Policy',
            // LocationButton usa geolocalizacion: solo para el propio origen.
            value: 'camera=(), microphone=(), geolocation=(self)',
          },
          {
            key: 'Strict-Transport-Security',
            value: 'max-age=63072000; includeSubDomains; preload',
          },
        ],
      },
    ];
  },
  experimental: {
    // getFlag() lee este JSON en runtime; sin esto puede faltar en el bundle serverless.
    outputFileTracingIncludes: {
      '/**/*': ['./config/feature-flags.json'],
    },
  },
};

export default withNextIntl(nextConfig);
