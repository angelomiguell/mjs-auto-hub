import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  images: {
    // Car photos uploaded in the admin area are stored in Vercel Blob
    remotePatterns: [{ protocol: "https", hostname: "*.public.blob.vercel-storage.com", pathname: "/cars/**" }],
  },
  // Addresses from the old version of the site
  async redirects() {
    return [
      { source: "/index.html", destination: "/", permanent: true },
      { source: "/car", destination: "/cars", permanent: true },
      { source: "/car.html", destination: "/cars", permanent: true },
      { source: "/:page(cars|finance|why|contact|privacy|terms).html", destination: "/:page", permanent: true },
    ];
  },
};

export default nextConfig;
