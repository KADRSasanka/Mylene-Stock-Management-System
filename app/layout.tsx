import type { Metadata } from "next";
import { Geist, Geist_Mono, Cormorant_Garamond } from "next/font/google";
import "./globals.css";
import { Nav } from "@/components/nav";
import { Footer } from "@/components/footer";
import { getAuthUser, getCurrentProfile } from "@/lib/auth";
const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});



const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const display = Cormorant_Garamond({
  variable: "--font-display",
  subsets: ["latin"],
  weight: ["500", "600", "700"],
});

export const metadata: Metadata = {
  title: "Mylene Stock",
  description: "Stock, receiving and sales for Mylene",
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const user = await getAuthUser();
  const profile = user ? await getCurrentProfile() : null;

  const meta = user?.user_metadata ?? {};
  const userName: string | null = user
    ? profile?.name || meta.full_name || meta.name || user.email?.split("@")[0] || null
    : null;
  const userAvatar: string | null = meta.avatar_url || meta.picture || null;

  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} ${display.variable} h-full antialiased`}
    >
      <body suppressHydrationWarning className="min-h-full flex flex-col">
        <div className="app-bg" aria-hidden />
        <Nav
          userName={userName}
          userEmail={user?.email ?? null}
          userAvatar={userAvatar}
          role={profile?.role ?? null}
          employeeCode={profile?.employeeCode ?? null}
        />
        {children}
        <Footer />
      </body>
    </html>
  );
}
