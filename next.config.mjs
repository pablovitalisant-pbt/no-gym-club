// ponytail: activado en Slice 1b tras crear i18n/request.ts
import createNextIntlPlugin from 'next-intl/plugin';

const withNextIntl = createNextIntlPlugin();

/** @type {import('next').NextConfig} */
const nextConfig = {
  experimental: {
    // getFlag() lee este JSON en runtime; sin esto puede faltar en el bundle serverless.
    outputFileTracingIncludes: {
      '/**/*': ['./config/feature-flags.json'],
    },
  },
};

export default withNextIntl(nextConfig);
