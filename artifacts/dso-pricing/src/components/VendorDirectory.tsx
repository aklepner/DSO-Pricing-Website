import { useEffect, useMemo, useState } from "react";
import { Link } from "wouter";
import { Search, Building2 } from "lucide-react";
import { Vendor, Category } from "@/lib/supabase";

const NAVY = "#0F0F0F";
const ORANGE = "#DD042A";
type PublicVendor = Pick<Vendor, "id" | "title" | "description" | "logo" | "categoryIds">;

const controlStyle: React.CSSProperties = {
  backgroundColor: "rgba(255,255,255,0.05)",
  border: "1px solid rgba(255,255,255,0.1)",
  borderRadius: 8,
  color: "#fff",
  outline: "none",
  transition: "border-color 0.2s ease",
};

function stripHtml(html: string): string {
  const doc = new DOMParser().parseFromString(html, "text/html");
  return (doc.body.textContent || "").replace(/\s+/g, " ").trim();
}

export default function VendorDirectory({
  initialCategoryId = "all",
  showFilters = true,
  onCategoriesLoaded,
}: {
  initialCategoryId?: string;
  showFilters?: boolean;
  onCategoriesLoaded?: (categories: Category[]) => void;
}) {
  const [vendors, setVendors] = useState<PublicVendor[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState(initialCategoryId);
  const [reload, setReload] = useState(0);

  useEffect(() => { setSelected(initialCategoryId); }, [initialCategoryId]);

  useEffect(() => {
    let cancelled = false;
    async function fetchData() {
      setLoading(true);
      setError(null);
      try {
        const { getSupabase } = await import("@/lib/supabase");
        const client = getSupabase();
        const [{ data: vendorData, error: vErr }, { data: catData, error: cErr }] = await Promise.all([
          client.from("businesses").select("id,title,description,logo,categoryIds").order("title"),
          client.from("categories").select("*").order("name"),
        ]);
        if (vErr) throw vErr;
        if (cErr) throw cErr;
        if (cancelled) return;
        const seenTitles = new Set<string>();
        const seenLogos = new Set<string>();
        const unique = ((vendorData || []) as PublicVendor[]).filter((v) => {
          const titleKey = v.title.trim().toLowerCase();
          const logoKey = v.logo?.trim() || "";
          if (seenTitles.has(titleKey)) return false;
          if (logoKey && seenLogos.has(logoKey)) return false;
          seenTitles.add(titleKey);
          if (logoKey) seenLogos.add(logoKey);
          return true;
        });
        const cats = ((catData as Category[]) || []).slice().sort((a, b) => a.name.localeCompare(b.name));
        setVendors(unique);
        setCategories(cats);
        onCategoriesLoaded?.(cats);
      } catch (e: any) {
        if (!cancelled) setError(e.message || "Failed to load vendors");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    fetchData();
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reload]);

  const prepared = useMemo(
    () =>
      vendors
        .map((v) => ({ v, plain: v.description ? stripHtml(v.description) : "" }))
        .sort((a, b) => a.v.title.trim().localeCompare(b.v.title.trim(), undefined, { sensitivity: "base" })),
    [vendors],
  );

  const q = search.trim().toLowerCase();
  const filtered = prepared.filter(({ v, plain }) => {
    const matchesSearch = !q || v.title.toLowerCase().includes(q) || plain.toLowerCase().includes(q);
    const matchesCat = selected === "all" || (v.categoryIds || []).includes(selected);
    return matchesSearch && matchesCat;
  });

  const categoryById = new Map(categories.map((c) => [c.id, c]));
  const focusOn = (e: React.FocusEvent<HTMLElement>) => { e.currentTarget.style.borderColor = ORANGE; };
  const focusOff = (e: React.FocusEvent<HTMLElement>) => { e.currentTarget.style.borderColor = "rgba(255,255,255,0.1)"; };

  return (
    <div>
      {showFilters && <div className="flex flex-col md:flex-row gap-4 mb-10" role="search">
        <div className="relative flex-1">
          <label htmlFor="vendor-search" className="sr-only">Search vendors</label>
          <Search
            aria-hidden="true"
            className="absolute top-1/2 -translate-y-1/2 pointer-events-none"
            style={{ left: 12, width: 20, height: 20, color: "rgba(255,255,255,0.4)" }}
          />
          <input
            id="vendor-search"
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onFocus={focusOn}
            onBlur={focusOff}
            placeholder="Search vendors..."
            className="w-full placeholder:text-white/40"
            style={{ ...controlStyle, padding: "12px 16px 12px 40px" }}
            data-testid="input-vendor-search"
          />
        </div>
        <div className="w-full md:w-auto">
          <label htmlFor="vendor-category" className="sr-only">Filter by category</label>
          <select
            id="vendor-category"
            value={selected}
            onChange={(e) => setSelected(e.target.value)}
            onFocus={focusOn}
            onBlur={focusOff}
            className="w-full md:w-auto"
            style={{ ...controlStyle, minWidth: 200, padding: "12px 16px" }}
            data-testid="select-vendor-category"
          >
            <option value="all" style={{ backgroundColor: "#000", color: "#fff" }}>All Categories</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id} style={{ backgroundColor: "#000", color: "#fff" }}>{c.name}</option>
            ))}
          </select>
        </div>
      </div>}

      {loading && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6" aria-busy="true" aria-label="Loading vendors">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="rounded-2xl overflow-hidden border border-white/8 animate-pulse" style={{ backgroundColor: "#161616" }}>
              <div className="h-48 bg-white/10" />
              <div className="p-6 space-y-3">
                <div className="h-3 w-1/3 rounded bg-white/10" />
                <div className="h-5 w-2/3 rounded bg-white/10" />
                <div className="h-3 w-full rounded bg-white/5" />
              </div>
            </div>
          ))}
        </div>
      )}

      {error && !loading && (
        <div className="text-center py-20" role="alert">
          <p className="text-white/50 mb-4">{error}</p>
          <button
            type="button"
            onClick={() => setReload((n) => n + 1)}
            className="px-5 py-2 rounded-lg text-white text-sm font-black uppercase tracking-widest"
            style={{ backgroundColor: ORANGE }}
          >
            Try Again
          </button>
        </div>
      )}

      {!loading && !error && filtered.length === 0 && (
        <div
          className="flex flex-col items-center justify-center text-center py-16 px-6"
          style={{ backgroundColor: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 12 }}
          role="status"
        >
          <Building2 aria-hidden="true" style={{ width: 48, height: 48, color: "rgba(255,255,255,0.2)" }} className="mb-4" />
          <h3 className="text-white font-bold text-lg mb-2">No vendors found</h3>
          <p style={{ color: "rgba(255,255,255,0.5)" }}>Try adjusting your search or category filter.</p>
        </div>
      )}

      {!loading && !error && filtered.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {filtered.map(({ v, plain }) => (
            <VendorCard
              key={v.id}
              vendor={v}
              plainDescription={plain}
              categoryLabel={(v.categoryIds || []).map((id) => categoryById.get(id)?.name).filter(Boolean).join(", ")}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function VendorCard({ vendor, plainDescription, categoryLabel }: { vendor: PublicVendor; plainDescription: string; categoryLabel: string }) {
  return (
    <Link
      href={`/vendors/${encodeURIComponent(vendor.id)}`}
      className="group flex flex-col rounded-2xl overflow-hidden border border-white/8 transition-all duration-200 hover:border-white/25 hover:scale-[1.02] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
      style={{ backgroundColor: "#161616" }}
      data-testid={`card-vendor-${vendor.id}`}
    >
      <div className="h-48 flex items-center justify-center p-8" style={{ backgroundColor: "#ffffff" }}>
        {vendor.logo ? (
          <img
            src={vendor.logo}
            alt={vendor.title.trim()}
            className="max-w-full max-h-full object-contain"
            onError={(e) => { (e.target as HTMLImageElement).style.display = "none"; }}
          />
        ) : (
          <span className="font-black text-5xl" style={{ color: NAVY }}>{vendor.title.trim().charAt(0)}</span>
        )}
      </div>
      <div className="flex flex-col flex-1 p-6">
        {categoryLabel && (
          <p className="text-xs font-black uppercase tracking-widest mb-3" style={{ color: ORANGE }}>{categoryLabel}</p>
        )}
        <h3 className="text-white text-xl font-black leading-snug mb-2" style={{ fontFamily: "'Outfit', sans-serif" }}>
          {vendor.title.trim()}
        </h3>
        {plainDescription && (
          <p
            className="text-white/60 text-sm leading-relaxed"
            style={{ display: "-webkit-box", WebkitLineClamp: 3, WebkitBoxOrient: "vertical", overflow: "hidden" }}
          >
            {plainDescription}
          </p>
        )}
      </div>
    </Link>
  );
}
