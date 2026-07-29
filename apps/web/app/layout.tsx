import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "马上试衣｜你的 3D 数字试衣间",
  description: "上传全身照，创建可旋转的 3D 数字人，并查看 AI 写实试穿效果。",
  openGraph: {
    title: "马上试衣｜你的 3D 数字试衣间",
    description: "连接你的 AI 服务，把全身照变成 3D 数字人和写实试穿图。",
    images: [{ url: "/og-ready-to-try.png", width: 1730, height: 909 }],
    locale: "zh_CN",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    images: ["/og-ready-to-try.png"],
  },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="zh-CN"><body>{children}</body></html>;
}
