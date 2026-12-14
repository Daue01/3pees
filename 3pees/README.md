# 3PeEs historical source snapshot

The active storefront and backend are one directory up. Follow the [current setup instructions](../README.md) for Supabase, payment and deployment. This folder retains older design assets, tests and source files for reference. The build script delegates to the active project.

## Responsive readability update

All 17 page entrypoints load `public/responsive.css` last. This shared layer adds fluid headings, readable body text and form labels, mobile inputs at 16px, larger touch controls, wrapping product names, balanced grids, stacked narrow-screen forms and basket rows, growing gallery captions, and a vertical mobile tracking timeline. At narrow widths admin tables become labelled cards while retaining explicit table roles. `responsive.js` closes compact navigation on selection/Escape and supports keyboard focus.

Code-level checks cover the retained storefront and backend behaviour. Visual browser/device QA remains unverified because the managed browser-control tool is unavailable.

## Supplied sample range and product learning

Seven supplied samples are available as draft records: White Flour, White Garri, Dates, Zobo Leaves, Tigernuts, Popcorn Kernels, and Ofada Brown Rice. No prices or stock quantities were inferred. Existing entries are preserved by the repeatable owner-only **Add supplied samples** action. Review each pack, price, allergens, stock and photograph before publishing.

The homepage includes a BUA-inspired visual product explorer. `/our-products.html` lists the seven sample profiles; `/learn-product.html?id=…` explains uses, storage, pack information and useful cautions. Published matching catalogue images and product links appear automatically. In the absence of published imagery, clearly labelled photo placeholders are used. Inline chat pictures were visible but not accessible as files in the workspace, so they have not been recreated or substituted. Original photo and logo files are still needed.

## Direct product-profile photography

Visit `/admin.html#media` to upload an original image directly beside any of the seven supplied profiles. The control explicitly publishes the selected image and assigns it to the public learning profile, while preserving the catalogue product’s draft state, price and stock. Existing published library images can also be assigned. Removing a photo from a profile keeps its library copy. An assigned image cannot be deleted or drafted until detached. `drizzle/0001_range_images.sql` adds the mapping table without modifying the initial migration.

## Brand mark

The site uses `public/assets/threepees-logo.png` across the storefront header/footer, admin sidebar and order-tracking header. It is a transparent website-ready cleanup generated from the inline logo reference. Light backing in dark sections keeps its black lettering legible. Responsive dimensions preserve its aspect ratio on smaller screens.

## Latest downloadable handoff

The hosted `3pees-source.zip` was reorganized for an HTML-project handoff: root HTML pages; `css/`, `js/`, `images/`, `backend/`, `database/`, `tools/` and `tests/`. Files are formatted for readability, paths are updated, and generated output/duplicate source directories are omitted. The packaged version was tested and builds separately from this original hosting checkout.
