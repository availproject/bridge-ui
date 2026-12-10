/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // All images are small local icons. Serve them as plain static files
  // instead of through /_next/image, which made chain logos load flakily.
  images: { unoptimized: true },
};

module.exports = nextConfig;
