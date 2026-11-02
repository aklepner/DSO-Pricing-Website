import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "wouter";
import { ArrowLeft } from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import VendorDirectory from "@/components/VendorDirectory";
import { Category } from "@/lib/supabase";

const NAVY2 = "#000000";
const NAVY = "#000000";

export default function VendorCategory() {
  const { categoryId } = useParams<{ categoryId: string }>();
  const isAll = categoryId === "all";
  const [categories, setCategories] = useState<Category[]>([]);

  const category = isAll ? null : categories.find((c) => c.id === categoryId) || null;
  const title = isAll ? "All Vendors" : category?.name || "Vendors";

  useEffect(() => {
    document.title = category ? `${category.name} | DSO Pricing` : "Vendors | DSO Pricing";
  }, [category]);

  const handleCategories = useCallback((cats: Category[]) => setCategories(cats), []);

  return (
    <div className="min-h-screen flex flex-col" style={{ backgroundColor: NAVY2 }}>
      <Navbar />

      <section className="pt-40 pb-12 px-6 text-center" style={{ backgroundColor: NAVY2 }}>
        <div className="max-w-4xl mx-auto">
          <Link
            href="/built-different/vendors"
            className="inline-flex items-center gap-2 text-white/50 hover:text-white text-sm font-black uppercase tracking-widest mb-6 transition-colors"
            data-testid="link-back-categories"
          >
            <ArrowLeft className="w-4 h-4" /> All Categories
          </Link>
          <h1
            className="text-[40px] sm:text-4xl md:text-6xl font-black text-white uppercase leading-[1.05] mb-5"
            style={{ fontFamily: "'Outfit', sans-serif", letterSpacing: "-0.02em" }}
          >
            {title}
          </h1>
          {category?.description && (
            <p className="text-white/60 text-xl leading-relaxed">{category.description}</p>
          )}
        </div>
      </section>

      <section className="flex-1 px-6 pb-20" style={{ backgroundColor: NAVY }}>
        <div className="max-w-7xl mx-auto pt-10">
          <VendorDirectory key={categoryId} showFilters={isAll} initialCategoryId={isAll ? "all" : categoryId} onCategoriesLoaded={handleCategories} />
        </div>
      </section>

      <Footer />
    </div>
  );
}
