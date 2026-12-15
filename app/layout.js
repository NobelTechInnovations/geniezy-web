import { Inter } from "next/font/google";
import "./globals.css";
import Providers from "./providers/Providers";
import LayoutWrapper from "./LayoutWrapper";
import LocationGateProvider from "./components/common/LocationGateProvider";
import { ToastProvider } from "./components/ui/Toast";

const inter = Inter({ variable: "--font-inter", subsets: ["latin"], display: "swap" });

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
        className={`${inter.variable} antialiased`}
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
