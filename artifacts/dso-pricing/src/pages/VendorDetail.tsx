import { createElement, Fragment, ReactNode, useEffect, useMemo, useState } from "react";
import { Link, useParams } from "wouter";
import { ArrowLeft, ArrowRight } from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { Category } from "@/lib/supabase";
import { useOrderUrl } from "@/contexts/AffiliateContext";

const BLACK = "#000000";
const PANEL = "#1A1A1A";
const RED = "#DD042A";
const FIELDS =
  "id,slug,title,description,weHelpYou,logo,website,categoryIds,subcategory,youtubeLink,hide_offer_when_logged_out,offerTitle,discount,showDiscount";

interface VendorDetailRow {
  id: string;
  slug: string | null;
  title: string;
  description: string | null;
  weHelpYou: string | null;
  logo: string | null;
  website: string | null;
  categoryIds: string[] | null;
  subcategory: string | null;
  youtubeLink: string | null;
  hide_offer_when_logged_out: boolean | null;
  offerTitle: string | null;
  discount: string | null;
  showDiscount: boolean | null;
}

function safeUrl(raw: string | null | undefined): string | null {
  if (!raw) return null;
  try {
    const u = new URL(raw.trim());
    return u.protocol === "http:" || u.protocol === "https:" ? u.href : null;
  } catch {
    return null;
  }
}

function youtubeId(raw: string | null | undefined): string | null {
  const href = safeUrl(raw);
  if (!href) return null;
  const u = new URL(href);
  const host = u.hostname.replace(/^www\.|^m\./, "");
  let id: string | null = null;
  if (host === "youtu.be") id = u.pathname.slice(1).split("/")[0];
  else if (host === "youtube.com" || host === "youtube-nocookie.com") {
    if (u.pathname === "/watch") id = u.searchParams.get("v");
    else {
      const m = u.pathname.match(/^\/(embed|shorts|live|v)\/([^/]+)/);
      if (m) id = m[2];
    }
  }
  return id && /^[A-Za-z0-9_-]{6,20}$/.test(id) ? id : null;
}

const ALLOWED = new Set([
  "p", "br", "strong", "b", "em", "i", "u", "ul", "ol", "li", "h1", "h2", "h3", "h4", "h5", "h6",
  "blockquote", "a", "span", "div", "hr", "section",
]);

function renderNode(node: Node, key: string): ReactNode {
  if (node.nodeType === Node.TEXT_NODE) return node.textContent;
  if (node.nodeType !== Node.ELEMENT_NODE) return null;
  const el = node as Element;
  const tag = el.tagName.toLowerCase();
  const children = Array.from(el.childNodes).map((c, i) => renderNode(c, `${key}-${i}`));
  if (["script", "style", "iframe", "object", "embed", "form", "img", "svg"].includes(tag)) return null;
  if (!ALLOWED.has(tag)) return createElement(Fragment, { key }, ...children);
  if (tag === "br" || tag === "hr") return createElement(tag, { key });
  if (tag === "a") {
    const href = safeUrl(el.getAttribute("href"));
    if (!href) return createElement(Fragment, { key }, ...children);
    return createElement("a", { key, href, target: "_blank", rel: "noopener noreferrer nofollow" }, ...children);
  }
  return createElement(tag, { key }, ...children);
}

function SafeHtml({ html }: { html: string }) {
  const nodes = useMemo(() => {
    const doc = new DOMParser().parseFromString(html, "text/html");
    return Array.from(doc.body.childNodes).map((n, i) => renderNode(n, String(i)));
  }, [html]);
  return <div className="vendor-prose">{nodes}</div>;
}

function plain(html: string): string {
  return (new DOMParser().parseFromString(html, "text/html").body.textContent || "").replace(/\s+/g, " ").trim();
}

function setMeta(description: string) {
  let tag = document.querySelector('meta[name="description"]') as HTMLMetaElement | null;
  if (!tag) {
    tag = document.createElement("meta");
    tag.name = "description";
    document.head.appendChild(tag);
  }
  tag.content = description;
}

export default function VendorDetail() {
  const { vendorId } = useParams<{ vendorId: string }>();
  const orderUrl = useOrderUrl();
  const [vendor, setVendor] = useState<VendorDetailRow | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      setError(null);
      try {
        const { getSupabase } = await import("@/lib/supabase");
        const client = getSupabase();
        let { data, error: vErr } = await client.from("public_vendor_detail").select(FIELDS).eq("id", vendorId).maybeSingle();
        if (vErr) throw vErr;
        if (!data) {
          const bySlug = await client.from("public_vendor_detail").select(FIELDS).eq("slug", vendorId).limit(1).maybeSingle();
          if (bySlug.error) throw bySlug.error;
          data = bySlug.data;
        }
        const { data: catData, error: cErr } = await client.from("categories").select("id,name,description,icon");
        if (cErr) throw cErr;
        if (cancelled) return;
        setVendor((data as VendorDetailRow | null) ?? null);
        setCategories((catData as Category[]) || []);
      } catch (e: any) {
        if (!cancelled) setError(e?.message || "Failed to load vendor");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [vendorId, attempt]);

  useEffect(() => {
    if (loading) {
      document.title = "Vendor | DSO Pricing";
      return;
    }
    if (!vendor) {
      document.title = "Vendor Not Found | DSO Pricing";
      return;
    }
    const name = vendor.title.trim();
    document.title = `${name} | DSO Pricing Vendors`;
    const base = vendor.weHelpYou?.trim() || (vendor.description ? plain(vendor.description) : "");
    setMeta(`${name} on DSO Pricing. ${base}`.slice(0, 160));
  }, [vendor, loading]);

  const categoryNames = (vendor?.categoryIds || [])
    .map((id) => categories.find((c) => c.id === id)?.name)
    .filter(Boolean) as string[];
  const website = safeUrl(vendor?.website);
  const ytId = youtubeId(vendor?.youtubeLink);
  const membersOnly = !!vendor?.hide_offer_when_logged_out;
  const offerText = !membersOnly
    ? [vendor?.offerTitle?.trim(), vendor?.showDiscount && vendor?.discount?.trim()].filter(Boolean).join(" — ") || null
    : null;
  const hasDescription = !!vendor?.description && plain(vendor.description).length > 0;

  return (
    <div className="min-h-[100dvh] flex flex-col" style={{ backgroundColor: BLACK }}>
      <style>{`
        .vendor-prose { color: rgba(255,255,255,.72); font-size: 16px; line-height: 1.75; }
        .vendor-prose > * + * { margin-top: 1rem; }
        .vendor-prose h1, .vendor-prose h2, .vendor-prose h3, .vendor-prose h4, .vendor-prose h5, .vendor-prose h6 {
          color: ${RED}; font-weight: 900; text-transform: uppercase; letter-spacing: .14em; font-size: 16px; margin-top: 2rem; break-after: avoid; }
        .vendor-prose ul, .vendor-prose ol { padding-left: 1.75rem; }
        .vendor-prose ul li { list-style: none; position: relative; margin: .5rem 0; }
        .vendor-prose ul li::before { content: ""; position: absolute; left: -1.1rem; top: .7em; width: 5px; height: 5px; border-radius: 9999px; background: ${RED}; }
        .vendor-prose ol { list-style: decimal; } .vendor-prose ol li::marker { color: ${RED}; font-weight: 800; }
        .vendor-prose strong, .vendor-prose b { color: #fff; }
        .vendor-prose a { color: #fff; text-decoration: underline; text-decoration-color: ${RED}; text-underline-offset: 3px; }
        .vendor-prose blockquote { border-left: 3px solid ${RED}; padding-left: 1rem; color: rgba(255,255,255,.85); }
        .vendor-prose hr { border-color: rgba(255,255,255,.1); }
      `}</style>
      <Navbar />

      <main className="flex-1 pt-36 pb-20 px-4 sm:px-6">
        <div className="max-w-5xl mx-auto">
          <Link
            href="/built-different/vendors/all"
            className="inline-flex items-center gap-2 text-white/50 hover:text-white text-sm font-black uppercase tracking-widest mb-8 transition-colors"
            data-testid="link-back-vendors"
          >
            <ArrowLeft className="w-4 h-4" /> All Vendors
          </Link>

          {loading && (
            <div className="rounded-2xl border border-white/10 overflow-hidden animate-pulse" style={{ backgroundColor: PANEL }}>
              <div className="p-8 sm:p-10 space-y-4">
                <div className="h-3 w-48 rounded bg-white/10" />
                <div className="h-9 w-2/3 rounded bg-white/10" />
                <div className="h-5 w-3/4 rounded bg-white/10" />
                <div className="h-4 w-full rounded bg-white/5" />
                <div className="h-4 w-5/6 rounded bg-white/5" />
              </div>
              <div className="h-56" style={{ backgroundColor: "rgba(221,4,42,.35)" }} />
            </div>
          )}

          {!loading && error && (
            <div className="rounded-2xl border border-white/10 p-12 text-center" style={{ backgroundColor: PANEL }}>
              <h1 className="text-white text-2xl font-black mb-3" style={{ fontFamily: "'Outfit', sans-serif" }}>We couldn't load this vendor.</h1>
              <p className="text-white/50 mb-6">{error}</p>
              <button
                onClick={() => setAttempt((a) => a + 1)}
                className="px-6 py-3 rounded-lg font-black uppercase text-sm text-white"
                style={{ backgroundColor: RED }}
                data-testid="button-retry"
              >
                Try Again
              </button>
            </div>
          )}

          {!loading && !error && !vendor && (
            <div className="rounded-2xl border border-white/10 p-12 text-center" style={{ backgroundColor: PANEL }}>
              <p className="text-xs font-black uppercase tracking-widest mb-3" style={{ color: RED }}>Not Found</p>
              <h1 className="text-white text-3xl font-black mb-3" style={{ fontFamily: "'Outfit', sans-serif" }}>This vendor isn't listed.</h1>
              <p className="text-white/50 mb-8">It may have moved or is no longer part of the directory.</p>
              <Link
                href="/built-different/vendors/all"
                className="inline-block px-6 py-3 rounded-lg font-black uppercase text-sm text-white"
                style={{ backgroundColor: RED }}
              >
                Browse All Vendors
              </Link>
            </div>
          )}

          {!loading && !error && vendor && (
            <article className="rounded-2xl border border-white/10 overflow-hidden" style={{ backgroundColor: PANEL }} data-testid="vendor-detail">
              {/* HEADER */}
              <header className="p-6 sm:p-10 flex flex-col-reverse md:flex-row gap-8 md:items-start">
                <div className="flex-1 min-w-0">
                  {categoryNames.length > 0 && (
                    <p className="text-xs font-black uppercase tracking-[0.18em]" style={{ color: RED }}>{categoryNames.join(", ")}</p>
                  )}
                  {vendor.subcategory && (
                    <p className="text-[11px] font-black uppercase tracking-widest text-white/45 mt-1">{vendor.subcategory}</p>
                  )}
                  <h1
                    className="text-white text-3xl sm:text-4xl font-black leading-tight mt-3"
                    style={{ fontFamily: "'Outfit', sans-serif", letterSpacing: "-0.02em" }}
                  >
                    {vendor.title.trim()}
                  </h1>
                  {vendor.weHelpYou && (
                    <p className="mt-3 text-lg sm:text-xl font-bold leading-snug" style={{ color: RED }}>
                      {/^\s*we help you\b/i.test(vendor.weHelpYou) ? vendor.weHelpYou : `We help you ${vendor.weHelpYou}`}
                    </p>
                  )}
                  <div className="mt-7 flex flex-wrap items-center gap-4">
                    <a
                      href={orderUrl}
                      className="px-6 py-3 rounded-lg font-black uppercase text-sm text-white transition-transform hover:scale-[1.03]"
                      style={{ backgroundColor: RED }}
                      data-testid="button-start-saving-top"
                    >
                      Start Saving
                    </a>
                    {website && (
                      <a
                        href={website}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-6 py-3 rounded-lg font-black uppercase text-sm text-white border border-white/20 hover:border-white/50 transition-colors"
                        data-testid="link-learn-more"
                      >
                        Learn More
                      </a>
                    )}
                  </div>
                </div>
                <div className="w-full md:w-60 h-32 shrink-0 rounded-xl flex items-center justify-center p-5" style={{ backgroundColor: "#ffffff" }}>
                  {safeUrl(vendor.logo) ? (
                    <img src={safeUrl(vendor.logo)!} alt={vendor.title.trim()} className="max-w-full max-h-full object-contain" />
                  ) : (
                    <span className="font-black text-5xl" style={{ color: "#0F0F0F" }}>{vendor.title.trim().charAt(0)}</span>
                  )}
                </div>
              </header>

              {/* RED OFFER BAND */}
              <section className="px-6 sm:px-10 py-10 grid md:grid-cols-2 gap-10 items-center" style={{ backgroundColor: RED }}>
                <OfferCard offerText={offerText} membersOnly={membersOnly} onRed />
                <CtaBlock orderUrl={orderUrl} website={website} membersOnly={membersOnly} hasOffer={!!offerText} onRed />
              </section>

              {/* VIDEO + DESCRIPTION */}
              {(ytId || hasDescription) && (
                <section className="p-6 sm:p-10">
                  {ytId && (
                    <div className="max-w-3xl mx-auto aspect-video rounded-xl overflow-hidden border border-white/10 mb-10">
                      <iframe
                        className="w-full h-full"
                        src={`https://www.youtube-nocookie.com/embed/${ytId}`}
                        title={`${vendor.title.trim()} video`}
                        allow="accelerometer; encrypted-media; gyroscope; picture-in-picture"
                        allowFullScreen
                        loading="lazy"
                        referrerPolicy="strict-origin-when-cross-origin"
                      />
                    </div>
                  )}
                  {hasDescription && (
                    <div className="md:columns-2 md:gap-12 [&_.vendor-prose>*]:break-inside-avoid">
                      <SafeHtml html={vendor.description!} />
                    </div>
                  )}
                </section>
              )}

              {/* BOTTOM CTA */}
              <section className="px-6 sm:px-10 py-10 grid md:grid-cols-2 gap-10 items-center border-t-2" style={{ borderColor: RED, backgroundColor: "#141414" }}>
                <CtaBlock orderUrl={orderUrl} website={website} membersOnly={membersOnly} hasOffer={!!offerText} />
                <OfferCard offerText={offerText} membersOnly={membersOnly} />
              </section>
            </article>
          )}
        </div>
      </main>

      <Footer />
    </div>
  );
}

function OfferCard({ offerText, membersOnly, onRed }: { offerText: string | null; membersOnly: boolean; onRed?: boolean }) {
  return (
    <div className="text-center">
      <p className="text-xs font-black uppercase tracking-[0.18em] mb-4" style={{ color: onRed ? "#fff" : RED }}>Exclusive DSO Pricing</p>
      <div className="rounded-2xl p-7 text-left shadow-lg max-w-sm mx-auto" style={{ backgroundColor: "#ffffff" }}>
        <p className="text-lg font-black" style={{ color: onRed ? RED : "#0F0F0F", fontFamily: "'Outfit', sans-serif" }}>
          {offerText || (membersOnly ? "Member pricing available after you join" : "Member pricing available")}
        </p>
        <div className="my-4 h-px bg-black/10" />
        <p className="text-sm text-center text-black/60">
          <span className="font-black" style={{ color: onRed ? RED : "#0F0F0F" }}>Partner Pricing</span>
          {membersOnly ? " - Offer details are visible to members" : " - Through your DSO Pricing membership"}
        </p>
      </div>
    </div>
  );
}

function CtaBlock({ orderUrl, website, membersOnly, hasOffer, onRed }: { orderUrl: string; website: string | null; membersOnly: boolean; hasOffer: boolean; onRed?: boolean }) {
  return (
    <div>
      <h2 className="text-white text-2xl font-black mb-3" style={{ fontFamily: "'Outfit', sans-serif" }}>Ready to get started?</h2>
      <p className={`${onRed ? "text-white/90" : "text-white/60"} leading-relaxed mb-6 max-w-sm`}>
        {membersOnly || !hasOffer
          ? "Become a DSO Pricing member to unlock this vendor's member pricing."
          : "Take advantage of this exclusive offer for our members. Join DSO Pricing to start saving."}
      </p>
      <a
        href={orderUrl}
        className="inline-block px-8 py-4 rounded-lg font-black uppercase text-sm shadow-lg transition-transform hover:scale-[1.03]"
        style={onRed ? { backgroundColor: "#fff", color: RED } : { backgroundColor: RED, color: "#fff" }}
        data-testid={onRed ? "button-start-saving-offer" : "button-start-saving-bottom"}
      >
        Start Saving
      </a>
      {website && (
        <a
          href={website}
          target="_blank"
          rel="noopener noreferrer"
          className={`mt-4 flex items-center gap-1 text-sm ${onRed ? "text-white" : "text-white/55 hover:text-white"}`}
        >
          Visit Website <ArrowRight className="w-3.5 h-3.5" />
        </a>
      )}
    </div>
  );
}
