import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  trailingSlash: true,
  transpilePackages: ["@netlab/network-engine"],
};

export default nextConfig;
