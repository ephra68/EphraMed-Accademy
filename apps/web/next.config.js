/** @type {import('next').NextConfig} */
const path = require('path');

const nextConfig = {
  output: "standalone",
  images: {
    remotePatterns: [
      {
        protocol: "http",
        hostname: "localhost",
        port: "",
        pathname: "/**",
      },
    ],
  },
  experimental: {
    turbopack: {
      root: path.resolve(__dirname, "../.."),
    },
  },
};

module.exports = nextConfig;