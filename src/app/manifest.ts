import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "IB Tebuireng 4 - e-Payment & Portal Santri",
    short_name: "IB Tebuireng 4",
    description:
      "Sistem Pembayaran Pendidikan, Tabungan Santri, dan Portal Wali Santri Pondok Pesantren Tebuireng 4 Al-Ishlah.",
    start_url: "/login",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#047857",
    icons: [
      {
        src: "/uploads/gambar/logo/logo.png",
        sizes: "192x192",
        type: "image/png",
      },
      {
        src: "/uploads/gambar/logo/logo.png",
        sizes: "512x512",
        type: "image/png",
      },
    ],
  };
}
