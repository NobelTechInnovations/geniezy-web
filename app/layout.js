import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import Providers from "./providers/Providers";
import LayoutWrapper from "./LayoutWrapper";
import LocationGateProvider from "./components/common/LocationGateProvider";
import { ToastProvider } from "./components/ui/Toast";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata = {
  title: {
    default: "Oykloom | Fast delivery from shops near you",
    template: "%s | Oykloom",
  },
  description:
    "Shop groceries, fresh food and everyday essentials from local sellers on Oykloom. Same-day delivery where a nearby shop delivers to you, standard delivery everywhere else.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        <Providers>
          <ToastProvider>
            <LocationGateProvider>
              <LayoutWrapper>
                {children}</LayoutWrapper>
            </LocationGateProvider>
          </ToastProvider>
        </Providers>
      </body>
    </html>
  );
}
