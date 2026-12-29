import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Search reads the markdown at request time, so it must be deployed with the route.
  outputFileTracingIncludes: { '/api/search': ['./content/**/*'] },
};

export default nextConfig;
