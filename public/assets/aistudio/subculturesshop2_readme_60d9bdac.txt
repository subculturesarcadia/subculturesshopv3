
# SUBCULTURES
## SubculturesStyleStudio — V2

**Project type:** Custom fashion bundle e-commerce website  
**Project status:** V2 development  
**Primary goal:** Build a distinctive, affordable, easy-to-manage online store for custom-curated fashion bundles, with three separate aesthetic storefront experiences.

---

# 1. Project Overview

SubculturesStyleStudio is an independent fashion business built around custom-curated clothing bundles inspired by three aesthetics:

- **Y2K** — 2000s fashion, McBling, pink glam, rhinestones, playful styling, and early internet nostalgia.
- **Alternative** — Goth, punk, grunge, emo, and other alternative fashion influences.
- **Fairy** — Fairy grunge, soft goth, earthy goth hippie, vintage-inspired styling, and subtle mystical influences.

The website sells physical clothing bundles personally curated for each customer. Customers choose a product and size tier, provide their preferences through a post-purchase questionnaire, and receive a one-of-a-kind selection assembled by the owner.

The brand should feel like a nostalgic fashion website from the early 2000s: expressive, visually memorable, playful, and fashion-focused.

This is a clean V2 project. It should be developed as its own organized implementation, not treated as a retrofit of the previous website.

## Core business principles

1. **The physical products are the business.** The website exists to sell custom-curated fashion bundles.
2. **Personalization matters.** Customer preferences should meaningfully inform the owner's curation process.
3. **Aesthetics should feel distinct.** Y2K, Alternative, and Fairy should each have their own recognizable visual identity.
4. **The customer experience should be simple.** Shopping, checkout, questionnaires, and order retrieval must be straightforward.
5. **The admin experience must be practical.** The owner needs to manage orders and sourcing without editing code.
6. **Keep operating costs low.** Avoid paid infrastructure, unnecessary subscriptions, and services that create ongoing costs.
7. **Build for expansion without overengineering.** The initial release should be complete and reliable while leaving room for future features.

---

# 2. The Three Aesthetic Storefronts

SUBCULTURES is the parent brand connecting three distinct aesthetic identities.

Each aesthetic should have its own visual language and recognizable branding.

## Y2K

**Direction:** Pink, glamorous, playful, nostalgic, expressive, and fashion-forward.

Visual influences:
- Early-2000s fashion websites.
- McBling and 2000s pop-culture fashion.
- Rhinestones, hearts, bows, stars, glitter, and glossy details.
- Pink-forward colors and expressive typography.
- Subtle cyber influences.

Avoid:
- Excessive chrome or holographic effects.
- Generic futuristic interfaces.
- Sterile minimalism.
- Overly childish graphics.

## Alternative

**Direction:** Edgy, rebellious, dark, expressive, and fashion-oriented.

Visual influences:
- Goth, punk, grunge, and emo fashion.
- Black, charcoal, burgundy, plum, and silver.
- Distressed textures, chains, plaid, lace, and mesh.
- Dark editorial imagery and layered visual details.

Avoid:
- Making the entire aesthetic vampire or horror themed.
- Halloween-style graphics.
- Costume-like goth imagery.
- Unreadable dark interfaces.

## Fairy

**Direction:** Earthy, mystical, moody, worn-in, delicate but slightly edgy.

Visual influences:
- Fairy grunge.
- Soft goth.
- Earthy goth hippie.
- Vintage hippie influences.
- Moss, forest green, olive, brown, charcoal, dusty mauve, and faded cream.
- Subtle moths, butterflies, natural motifs, and mystical details.

Avoid:
- Generic boho.
- Cheerful cottagecore.
- Festival hippie styling.
- Renaissance-fair aesthetics.
- Tacky or overly cute fairy imagery.
- Excessive pastel colors.

## Theme behavior

The three aesthetic homepages should feel like entering three genuinely different websites, not simply switching the color palette.

Each homepage should have its own:
- Logo.
- Typography and text treatments.
- Cursor treatment.
- Hero imagery.
- Layout and composition.
- Background textures.
- Decorative elements.
- Visual identity.

The three entrances should be represented by memorable, carefully designed doors built with HTML and CSS. They should not be replaced with generic static AI-generated door illustrations.

Once customers enter the website, they should be able to switch the visual theme without losing their place.

On shared pages such as Shop, FAQ, About, and checkout:
- The underlying page structure and information remain the same.
- Switching themes changes the visual presentation.
- The customer remains on the same page.
- Product selections, questionnaire data, and other progress must not reset.

Customers should also be able to return to the original entrance page through a subtle "Go Back Outside" option.

The theme selector should remain accessible throughout the website without overpowering the main navigation.

---

# 3. Product Catalog

The store has four primary product listings:

1. Y2K Style Bundle
2. Alternative Style Bundle
3. Fairy Style Bundle
4. Outfit Bundles

**Important listing structure:**

Each style bundle aesthetic has one product listing. Bundle size is selected within that listing.

Do not create separate listings for Mini, Small, Medium, and Large.

Outfit Bundles have one listing with a selectable quantity of outfits.

## Style Bundle pricing

All three style aesthetics share the same tier structure.

| Tier | Clothing | Accessories | Price |
|---|---:|---:|---:|
| Mini | 2 | 1 | $75 |
| Small | 3 | 1 | $95 |
| Medium | 5 | 1 | $175 |
| Large | 8 | 3 | $250 |

## Outfit Bundles

Outfit Bundles are a separate product category.

Customers select how many complete outfits they want:

| Selection | Price |
|---|---:|
| 1 Outfit | $100 |
| 2 Outfits | $150 |
| 3 Outfits | $200 |

Outfit Bundles are not restricted to one of the three main aesthetics. The owner can curate outfits that blend the customer's preferred aesthetics and styling influences.

Accessories are curated according to the needs of each outfit. An outfit may include one accessory or several, depending on the pieces and styling.

## Important product distinction

Style Bundles and Outfit Bundles must be clearly explained as different products.

**Style Bundles:**
- A collection of individual clothing pieces and accessories.
- Intended to expand a customer's wardrobe.
- Items are selected around a chosen aesthetic and the customer's preferences.
- The customer receives the number of clothing items and accessories specified by their selected tier.

**Outfit Bundles:**
- Complete, cohesive outfits.
- Each selected outfit is curated to work together as a wearable look.
- Customers have more room to customize the aesthetic and styling of each outfit.
- Customers may blend multiple aesthetics.

Do not make the two product categories sound interchangeable.

## Product sourcing and uniqueness

Bundles are individually curated using primarily thrifted and vintage pieces, with new items occasionally included.

Product listing images are examples and inspiration. They do not guarantee that the exact pictured pieces will be included in a customer's order.

Do not imply that customers are purchasing a specific photographed garment unless that product is explicitly being sold as that exact item.

---

# 4. Post-Purchase Questionnaire System

The questionnaire is a core part of the business. It is how the owner learns what each customer likes, what they wear, and what they want to avoid.

The system has two parts.

## Part One — Initial Questionnaire

The first questionnaire appears immediately after checkout on the purchase confirmation page.

It collects the essential information needed to begin curating the order.

Questions include:
- Clothing sizes.
- Favorite clothing categories.
- Favorite colors.
- Disliked colors.
- Items or styles the customer does not want.
- Absolute no-gos.
- Pierced ears.
- Comfort with skirts.
- Comfort with jeans.
- Comfort with soft pants.
- Whether the customer is comfortable with a dress-and-shoes or dress-and-shawl combination.
- Optional inspiration photo uploads.

The shoes question must clearly explain that agreeing to shoes does not guarantee that shoes will be included.

### Outfit Bundle additions

Outfit Bundle customers receive additional customization options.

They should be able to:
- Choose their preferred aesthetics.
- Blend aesthetics.
- Communicate different preferences for individual outfits.
- Provide one Pinterest board link per outfit.
- Upload up to five inspiration images per outfit.

### Style Bundle uploads

Style Bundle customers may upload up to five images for their order.

Uploads are optional.

## Part Two — Additional Customization

After completing Part One, customers are taken to an optional second questionnaire page.

The purpose is to collect more nuanced preferences and help the owner make the bundle feel more personal.

This page should be introduced with language similar to:

"Customize your bundle more! Help us make it perfect!"

It may include:
- Preference sliders.
- Primary and secondary aesthetic preferences.
- More detailed styling preferences.
- Additional optional questions.
- A free-text response field that is always visibly available.

Customers should be encouraged to complete this section, but it must remain optional.

A clearly visible **Save and Come Back Later** option should appear near the top of the page.

Skipping Part Two must not invalidate the order or prevent fulfillment.

## Returning to a questionnaire

The order confirmation email must contain the order number and instructions for returning to the questionnaire.

The questionnaire retrieval system must recognize the customer's progress.

| Customer progress | Destination |
|---|---|
| Part One not completed | Part One |
| Part One completed, Part Two incomplete | Part Two |
| Both parts completed | Questionnaire summary or completion state |

Customers should be able to return to the initial questionnaire through the order retrieval system.

The system must not make customers restart a questionnaire they have already completed.

The exact identity verification method for retrieving an order must be secure. Do not assume that an order number alone is sufficient authorization to view private customer information.

## Late questionnaire submissions

Customers may still submit Part Two after the fulfillment deadline.

If they submit late, display a clear disclaimer explaining that the order is already past its due date and that some preferences may not be applicable to items already sourced.

Do not silently reject a late submission.

## Uploaded image privacy and retention

Customer inspiration images are private order information.

Requirements:
- Uploaded images must only be accessible through authorized admin access.
- They must not appear in a public gallery.
- They must be associated with the correct order.
- The owner must be able to view them from the order detail page.
- Original uploads and generated thumbnails must be deleted 30 days after the order is fulfilled.

---

# 5. Order Fulfillment

The standard fulfillment deadline is **21 calendar days from the date the order is placed**.

The admin system must track the deadline automatically.

## Fulfillment statuses

| Status | Meaning |
|---|---|
| Current | Order is within its normal fulfillment window |
| Due Soon | Five days or fewer remain before the deadline |
| Overdue | The deadline has passed and the order is not fulfilled |
| Ready to Ship | All required items have been obtained |
| Fulfilled | The owner has manually marked the order as shipped/fulfilled |

An overdue order must remain visibly highlighted until it is fulfilled.

## Item-level progress

The system must track each required clothing item and accessory individually.

The owner must be able to mark items as obtained separately.

Customers' fulfillment progress should be visible through category counts, such as:

- 0/5 clothing items obtained.
- 1/1 accessory obtained.

When all required items have been obtained, the order automatically becomes Ready to Ship.

The owner manually marks the order as Fulfilled.

Fulfilled orders move to an archive and remain there until the owner chooses to delete them.

---

# 6. Admin Dashboard

The admin dashboard is a core operational feature, not an optional convenience.

The owner must be able to manage orders, review questionnaires, track sourcing, and monitor fulfillment from one place.

## Order management

The main order list should display:
- Customer name.
- Order number.
- Order date.
- Product and selected tier.
- Shipping information.
- Current fulfillment status.
- Time remaining before the deadline.
- Quick progress information.

Clicking an order opens its complete detail page.

The detail page should include:
- Customer information.
- Shipping information.
- Product and tier.
- Full questionnaire responses.
- Uploaded inspiration images.
- Item-level fulfillment tracking.
- Notes.
- Order progress and deadline.

## Shop tab

The admin dashboard must include a dedicated **Shop** tab.

This is a separate shopping workflow within the same admin application, not a separate application or duplicated backend.

The Shop tab should be designed mobile-first because the owner will frequently use it while physically shopping for clothing.

It aggregates the sourcing requirements of all active orders.

Example:

- 4 Y2K items: 1 Small, 3 Medium.
- 4 Alternative items: 2 Medium, 2 Large.
- 3 Fairy items: 1 Small, 2 Medium.

Clicking a grouped requirement should reveal the specific customer and order assignments.

For example:

- 1 Small top for Order 123.
- 2 Medium bottoms for Order 124.
- 1 Medium top or jacket for Order 125.

The expanded view should show relevant preferences and sizing information.

The owner must be able to:
- Check off items as obtained.
- Record quick notes about sourced pieces.
- See which order each item belongs to.
- Open the customer's full order detail page.
- Review uploaded inspiration photos and complete preferences when needed.

The Shop tab must make it easy to source items for multiple customers in one trip.

It should not require the owner to repeatedly navigate between individual order pages to understand what needs to be purchased.

---

# 7. Customer Emails and Notifications

Customer emails are part of the order workflow.

The system must support:
- Order confirmation.
- Order number and questionnaire retrieval instructions.
- Questionnaire reminders.
- Relevant fulfillment communications.

## Questionnaire reminders

Send questionnaire reminder emails on:

- Day 5.
- Day 7.

Do not add additional reminder days without owner approval.

The system should avoid sending reminders for questionnaires that have already been completed.

## Email implementation

The intended low-cost email approach uses Google Apps Script associated with:

`Subculturesarcadia@gmail.com`

Cloudflare Workers and the website backend should coordinate with the email system as needed.

Email functionality must be tested for:
- Successful delivery.
- Correct order association.
- Duplicate prevention.
- Failed requests.
- Invalid or missing customer email addresses.
- Secure handling of order information.

Do not expose private customer information in publicly accessible email or API endpoints.

---

# 8. Technical Architecture and Cost Constraints

The project should prioritize free or low-cost infrastructure.

The intended architecture is:

| Component | Intended service |
|---|---|
| Frontend hosting | Cloudflare Pages |
| Backend/API | Cloudflare Workers |
| Relational data | Cloudflare D1 |
| Email sending | Google Apps Script |
| Private image storage | Google Drive / Apps Script-based workflow, subject to validated implementation |
| Payment processing | Payment provider with transparent transaction fees |

## Important infrastructure constraints

**Do not use Cloudflare R2.**

The owner does not want a storage solution that requires entering credit card information and introduces potential usage-based charges.

Do not add:
- Paid databases.
- Paid hosting.
- Paid email services.
- Paid image hosting.
- Monthly subscriptions.
- Unnecessary third-party integrations.

The owner is comfortable paying ordinary payment-processing fees for completed transactions.

Any proposed service that introduces a recurring cost, credit-card requirement, usage-based billing, or new account dependency must be clearly explained and approved before implementation.

## Technical requirements

- Keep the frontend and backend organized.
- Use D1 for structured application data.
- Keep private customer information protected.
- Keep admin-only functionality inaccessible to ordinary customers.
- Validate uploaded files and requests.
- Avoid exposing API secrets in frontend code.
- Use environment variables or appropriate server-side secrets.
- Keep image storage separate from public website assets.
- Make routine content and asset updates possible without changing application code.
- Avoid unnecessary dependencies.
- Design for maintainability rather than excessive abstraction.

### Storage and quota validation

Google Apps Script and Google Drive have usage limits and technical constraints.

Before relying on them for customer image uploads and retention, verify:
- Upload size limits.
- File type handling.
- Storage capacity.
- Execution quotas.
- Authentication.
- Private file access.
- Automated deletion.
- Reliability under expected order volume.

Do not assume that a technically possible workflow is automatically suitable for production.

If the proposed free storage solution cannot meet the requirements reliably, explain the limitation and present alternatives before changing the architecture.

---

# 9. MVP and Future Development

The initial release must focus on the actual business and its operational needs.

## MVP — Required for initial launch

### Storefront
- Three distinctive aesthetic homepages.
- Three coded HTML/CSS entrance doors.
- Shared theme switching across pages.
- Y2K, Alternative, and Fairy visual identities.
- Shop and product listings.
- Four product listings: three Style Bundles and one Outfit Bundles listing.
- Tier and outfit-count selection.
- Product descriptions and FAQ.
- About and Contact pages.
- Privacy and required policy pages.

### Checkout and customer experience
- Working checkout.
- Payment processing.
- Purchase confirmation.
- Order number.
- Initial post-purchase questionnaire.
- Optional second questionnaire.
- Questionnaire retrieval and progress recognition.
- Optional photo uploads.
- Pinterest links for Outfit Bundles.
- Customer confirmation and reminder emails.

### Admin
- Secure admin access.
- Order overview.
- Individual order details.
- Questionnaire viewing.
- Private inspiration image viewing.
- Item-level fulfillment tracking.
- Fulfillment deadline monitoring.
- Ready to Ship status.
- Manual Fulfilled action.
- Fulfilled order archive.
- Mobile-first Shop tab.
- Aggregated sourcing requirements.
- Sourcing notes and check-off functionality.

### Operations
- Automated questionnaire reminders on Day 5 and Day 7.
- 21-day fulfillment deadline.
- Due Soon and Overdue indicators.
- 30-day post-fulfillment image deletion.
- Appropriate error handling and security.

## Phase 2 — Deliberately deferred

The following features are not part of the initial MVP:

### Public style-discovery quiz
A free quiz that helps visitors explore their style and discover the three aesthetics.

### Dress-up game
A browser-based fashion dress-up experience with original doll characters, clothing, accessories, and customization.

### Additional game and asset features
- Layered hairstyles.
- Different clothing categories.
- More body and appearance options.
- Additional aesthetic collections.
- Real clothing photo-to-game asset conversion.

The initial architecture should not prevent these features from being added later.

However, do not build them prematurely.

Do not create placeholder quiz pages, incomplete doll interfaces, unused game databases, or unnecessary infrastructure just because these features are planned for the future.

Build the MVP properly first.

---

# 10. Project Documentation

The project has dedicated documents governing its requirements and implementation.

These documents should be treated as the primary project references.

| Document | Purpose |
|---|---|
| `README.md` | Project overview, repository orientation, and development entry point |
| `Subcultures_Shop_Master_Project_Blueprint_v2.md` | Product requirements, customer experience, architecture, and implementation direction |
| `Subcultures_Shop_Admin_Dashboard_Specification_v2.md` | Detailed admin, order management, sourcing, and fulfillment requirements |
| `SubculturesStyleStudio_Asset_Library_Brief_v2.md` | Brand direction, visual standards, asset production, and asset organization |

The Master Project Blueprint governs the overall product.

The Admin Dashboard Specification governs the admin workflow.

The Asset Library Brief governs visual assets and aesthetic consistency.

If a coding assistant needs to make a decision, it should consult the relevant document rather than inventing a new requirement.

## Requirement labels

The project documentation uses the following labels:

- **CONFIRMED:** Explicitly established by the owner.
- **RECOMMENDED:** A proposed implementation approach that still requires approval where appropriate.
- **OPEN DECISION:** Requires owner confirmation.
- **FUTURE:** Intentionally deferred.
- **OUT OF SCOPE:** Do not implement unless the owner changes the scope.

Do not silently turn recommendations or open decisions into confirmed business policies.

If two documents appear to conflict, identify the conflict and ask for clarification rather than choosing whichever instruction is easiest to implement.

---

# 11. Repository Organization

Keep the repository organized and understandable.

A suggested structure:

```text
SubculturesStyleStudio/
│
├── README.md
│
├── docs/
│   ├── Subcultures_Shop_Master_Project_Blueprint_v2.md
│   ├── Subcultures_Shop_Admin_Dashboard_Specification_v2.md
│   └── SubculturesStyleStudio_Asset_Library_Brief_v2.md
│
├── public/
│   ├── assets/
│   │   ├── brand/
│   │   ├── shared/
│   │   ├── y2k/
│   │   ├── alternative/
│   │   └── fairy/
│   │
│   └── favicon/
│
├── src/
│   ├── components/
│   ├── pages/
│   ├── themes/
│   ├── styles/
│   ├── services/
│   ├── utils/
│   └── ...
│
├── functions/
│   └── ...
│
├── migrations/
│   └── ...
│
├── tests/
│   └── ...
│
├── package.json
├── wrangler.toml
└── ...
```

This is an organizational guide, not a requirement to use a particular frontend framework or folder layout.

Adapt it to the actual project stack while keeping the same separation of responsibilities.

Do not create empty folders and pretend features are implemented.

---

# 12. Development and Setup

The repository should contain accurate instructions for running the application locally and deploying it.

Before documenting or relying on setup commands:

1. Inspect the actual project files.
2. Identify the frontend framework and build tool.
3. Inspect `package.json` and available scripts.
4. Identify the Cloudflare Worker configuration.
5. Identify the D1 database binding and migration workflow.
6. Identify required environment variables and secrets.
7. Identify any Google Apps Script configuration.
8. Document the actual commands required.

Do not invent terminal commands or assume a framework that is not present.

The completed README should eventually include:

- Prerequisites.
- Installation instructions.
- Local development command.
- Local database setup.
- Database migration instructions.
- Environment variable setup.
- Google Apps Script configuration.
- Testing instructions.
- Production deployment instructions.

Sensitive credentials, API keys, tokens, and customer information must never be committed to GitHub.

Use a local environment file or Cloudflare secret configuration as appropriate, and ensure secret files are excluded from version control.

---

# 13. Deployment and Production Safety

The production website must not be changed casually.

Before deploying changes:
- Confirm the correct repository and branch.
- Confirm the correct Cloudflare project.
- Verify environment configuration.
- Verify database migrations.
- Test the relevant functionality locally.
- Confirm that existing customer and order data will not be damaged.
- Avoid destructive database operations unless explicitly approved.

Do not overwrite production data during development.

Do not deploy unfinished payment, checkout, questionnaire, or admin functionality as if it were production-ready.

A successful build does not automatically mean a feature is complete.

---

# 14. Instructions for Antigravity and Coding Assistants

This repository will be developed with AI-assisted coding tools, including Antigravity.

Any coding assistant working in this project must follow these instructions.

## Read before building

Before implementing or changing a feature:

1. Read this README.
2. Read the Master Project Blueprint.
3. Read the Admin Dashboard Specification when working on admin functionality.
4. Read the Asset Library Brief when working on branding or visual assets.
5. Inspect the actual existing code and project structure.
6. Identify relevant dependencies and existing functionality.
7. Explain any conflicts or missing information before making consequential assumptions.

## Do not silently change requirements

Do not:
- Change product prices.
- Change product quantities.
- Create separate listings for each bundle tier.
- Combine Style Bundles and Outfit Bundles into one confusing product.
- Remove questionnaire functionality.
- Change fulfillment deadlines.
- Add extra reminder emails.
- Expose customer uploads publicly.
- Change the approved visual direction.
- Add paid services without approval.
- Reintroduce Cloudflare R2.
- Build Phase 2 features during MVP development.

## Do not overbuild

Prefer:
- Straightforward solutions.
- Reusable components.
- Small, understandable modules.
- Simple database structures that support actual requirements.
- Low-cost infrastructure.
- Clear documentation.
- Features that solve a real business need.

Avoid:
- Unnecessary abstractions.
- Multiple overlapping systems.
- Duplicate databases.
- Unused integrations.
- Placeholder features.
- Excessive dependencies.
- Premature implementation of future functionality.

## Preserve existing working functionality

When updating the project:
- Inspect before editing.
- Understand what the current implementation does.
- Preserve working functionality unless a change is required.
- Avoid destructive rewrites.
- Explain migrations and data risks.
- Test the affected workflows after changes.

## Be honest about completion

Never claim that a feature is complete simply because:
- A page exists.
- A button is visible.
- A mockup looks correct.
- A build succeeds.
- A database table has been created.

A feature is complete only when its actual functionality has been implemented and tested.

If something is simulated, unfinished, or dependent on configuration, say so clearly.

---

# 15. Definition of a Successful MVP

The initial release is successful when a customer can:

1. Visit the main SUBCULTURES entrance.
2. Enter one of the three aesthetic storefronts.
3. Browse the products.
4. Understand the difference between Style Bundles and Outfit Bundles.
5. Select a product and the appropriate size or outfit quantity.
6. Complete checkout.
7. Receive an order confirmation and order number.
8. Complete the initial questionnaire.
9. Optionally complete the additional customization questionnaire.
10. Return later and resume an unfinished questionnaire.
11. Receive the appropriate questionnaire reminders.

The owner must be able to:

1. Log into the admin dashboard securely.
2. View all active orders.
3. Open an individual order.
4. Read the complete questionnaire.
5. View the customer's private inspiration uploads.
6. Track each required item individually.
7. Use the Shop tab to see aggregated sourcing requirements.
8. Check off items while shopping.
9. Record sourcing notes.
10. See fulfillment deadlines and overdue orders.
11. Identify orders that are ready to ship.
12. Manually mark orders as fulfilled.
13. Access fulfilled orders in the archive.

The website must also:
- Work on desktop and mobile.
- Preserve customer progress when switching themes.
- Keep customer uploads private.
- Avoid unapproved paid infrastructure.
- Be maintainable without constant code changes for routine operations.

---

# 16. Final Project Direction

SubculturesStyleStudio should not feel like a generic ecommerce website with three different color palettes.

It should feel like a real fashion brand with three distinct aesthetic worlds connected by one recognizable identity.

The customer-facing experience should be expressive, nostalgic, and enjoyable.

The purchasing process should be clear and reliable.

The questionnaire should give the owner useful information without overwhelming customers.

The admin dashboard should make the real work of sourcing and fulfilling orders easier, especially when the owner is shopping on a phone.

The technical implementation should be dependable, understandable, and inexpensive to operate.

**Build the actual business first. Expand the experience later.**

The MVP should be complete, polished, and operational before the quiz, dress-up game, or other Phase 2 features are introduced.
