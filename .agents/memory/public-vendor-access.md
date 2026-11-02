---
name: Public vendor access
description: External Supabase permissions intentionally separate public vendor details from member-only data.
---

Public vendor queries must request only permitted, necessary columns, not every column.

**Why:** The connected Supabase database uses column-level anonymous grants and a visibility policy to keep some vendor data private. A wildcard request fails even when the public fields are readable. Do not solve this by granting public access to the whole table.

**How to apply:** When changing vendor queries, inspect current column grants and row policies through Supabase, and keep public cards separate from member-only offer data.

Vendor cards should open individual vendor pages within this marketing website, not the member portal. Those pages should use the supplied screenshot layout and offer “Start Saving” to the order page as the only vendor action. Omit “Book Now,” “Visit Website,” “Learn More,” and clickable vendor-description links.

**Why:** The user corrected the earlier member-portal linking direction and explicitly requested local vendor pages.

**How to apply:** Keep future vendor-detail changes within the marketing site and preserve membership CTAs without exposing restricted vendor information.

The regular Vendors page must remain the category grid, with All Vendors first. Search and category filters belong only on the All Vendors page.

**Why:** The user explicitly corrected the directory replacement; they wanted filtering on All Vendors only.

**How to apply:** Do not replace category navigation with the searchable directory or add its filters to individual category pages.