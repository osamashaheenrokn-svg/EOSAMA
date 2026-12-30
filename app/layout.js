// Fonts are self-hosted (app/fonts.css + public/fonts) instead of next/font/google, so a
// production build never fails because Google Fonts could not be reached.
import "./fonts.css";
import "./globals.css";

export const metadata = {
  title: "شركة قمة الحضارة للمقاولات",
  description: "بوابة إدارة المشروعات — شركة قمة الحضارة للمقاولات",
};

export const viewport = {
  themeColor: "#24272d",
};

export default function RootLayout({ children }) {
  return (
    <html lang="ar" dir="rtl" className="h-full antialiased">
      <body className="min-h-full flex flex-col bg-stone-100 text-stone-900" style={{ fontFamily: "var(--font-tajawal), sans-serif" }}>
        {children}
      </body>
    </html>
  );
}
