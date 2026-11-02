import { useEffect } from "react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import VendorDirectory from "@/components/VendorDirectory";

const NAVY2 = "#000000";
const NAVY = "#000000";
const ORANGE = "#DD042A";

export default function Vendors() {
  useEffect(() => {
    const prev = document.title;
    document.title = "Vendors | DSO Pricing";
    return () => { document.title = prev; };
  }, []);

  return (
    <div className="min-h-screen flex flex-col" style={{ backgroundColor: NAVY2 }}>
      <Navbar />

      <section className="pt-40 pb-12 px-6 text-center" style={{ backgroundColor: NAVY2 }}>
        <div className="max-w-4xl mx-auto">
          <p className="text-sm font-black uppercase tracking-widest mb-4" style={{ color: ORANGE }}>
            Our Network
          </p>
          <h1
            className="text-[40px] sm:text-5xl md:text-6xl font-black text-white uppercase leading-[1.05] mb-5"
            style={{ fontFamily: "'Outfit', sans-serif", letterSpacing: "-0.02em" }}
          >
            <span style={{ color: ORANGE }}>Vetted</span> Vendors at<br />DSO-Level Pricing
          </h1>
          <p className="text-white/60 text-xl leading-relaxed">
            Every vendor has been vetted and negotiated for members. Search by name or browse by category to find savings across your entire practice.
          </p>
        </div>
      </section>

      <section className="flex-1 px-6 pb-20" style={{ backgroundColor: NAVY }}>
        <div className="max-w-7xl mx-auto pt-10">
          <VendorDirectory />
        </div>
      </section>

      <Footer />
    </div>
  );
}
