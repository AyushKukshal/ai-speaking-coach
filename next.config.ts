import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    serverActions: {
      // Recordings are uploaded through a Server Action; the default 1 MB
      // limit is too small for a 2-minute speech.
      bodySizeLimit: "10mb",
    },
  },
};

export default nextConfig;
