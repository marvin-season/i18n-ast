import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async redirects() {
    return [{ source: "/admin.html", destination: "/admin", permanent: true }];
  },
};

export default nextConfig;
