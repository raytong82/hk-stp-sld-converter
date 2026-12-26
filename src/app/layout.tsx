import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "HK STP Circuit → SLD Studio | DSD / IEC 60617 Converter",
  description:
    "Convert Hong Kong Sewage Treatment Plant (HK STP) multi-line electrical circuit diagrams into standardized IEC 60617 Single Line Diagrams (SLDs) aligned with DSD & EMSD CoP conventions.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full">
      <body className="h-full bg-slate-100 text-slate-900 antialiased selection:bg-sky-200 selection:text-slate-900">
        {children}
      </body>
    </html>
  );
}
