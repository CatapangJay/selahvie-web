import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import CartDrawer from "@/components/cart/CartDrawer";


export default function MainLayout({ children }: { children: React.ReactNode }) {
  return (
    // bmg-site: the Rose Marble · Oxblood · Jade palette for the public site (globals.css).
    <div className="bmg-site">
      <Navbar />
      <main>{children}</main>
      <Footer />
      <CartDrawer />
    </div>
  );
}
