import Navbar from "@/components/marketing/Navbar";
import Footer from "@/components/marketing/Footer";

/**
 * The public site. Its components carry their own CSS files, ported
 * unchanged from the original Vite app, so the desktop design is preserved.
 */
export default function MarketingLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Navbar />
      {children}
      <Footer />
    </>
  );
}
