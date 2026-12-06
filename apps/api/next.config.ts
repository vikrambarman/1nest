import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: ["@1nest/shared", "@1nest/db"],
};

export default nextConfig;