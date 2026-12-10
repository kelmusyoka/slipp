/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Compile shared TS packages from the monorepo.
  transpilePackages: ['@slipp/api', '@slipp/logic', '@slipp/types', '@slipp/validation'],
};
export default nextConfig;
