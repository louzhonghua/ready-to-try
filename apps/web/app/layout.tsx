import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "马上试衣｜你的数字试衣间",
  description: "上传照片，创建数字人并查看 AI 试穿效果。",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="zh-CN"><body>{children}</body></html>;
}
