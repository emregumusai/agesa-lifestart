import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Cloudflare Pages uyumlu output
  // Edge runtime API route'ları desteklenir
  images: {
    // Demo uygulaması — kullanıcı yüklediği görseller base64 olarak tutulur
    unoptimized: true,
  },
};

export default nextConfig;
