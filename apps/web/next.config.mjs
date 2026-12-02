/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  eslint: { ignoreDuringBuilds: true },
  typescript: { ignoreBuildErrors: false },
  // Standalone output for the Docker image (ignored by Vercel's builder):
  output: process.env.DOCKER_BUILD ? "standalone" : undefined
};
export default nextConfig;
