/** @type {import('next').NextConfig} */
const nextConfig = {
  experimental: {
    typedRoutes: false
  },
  images: {
    unoptimized: true
  },
  async rewrites() {
    return [
      { source: "/openapi.json", destination: "/api/openapi" },
    ];
  },
};

module.exports = nextConfig;
