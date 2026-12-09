# SUBCULTURES SHOP

## Master Project Blueprint

**Document type:** Product Requirements Document (PRD), Technical
Direction Document (TDD), Customer Experience Specification, and
Implementation Roadmap\
**Status:** Owner-approved working specification for the new project\
**Version:** 2.0 --- New standalone project\
**Date:** 7 December 2026\
**Authority:** This document supersedes the previous
SubculturesStyleStudio Master Project Blueprint wherever the
requirements differ.

------------------------------------------------------------------------

# 1. Purpose and authority of this document

This document defines the product, customer experience, business rules,
storefront, product catalog, questionnaire workflows, data architecture,
integrations, security requirements, operational processes, and
implementation sequence for the new Subcultures Shop.

It is intended to be a detailed handoff for Antigravity and any coding
assistant or developer working on the project. A builder should be able
to understand:

-   What the business sells and how each product differs.
-   How visitors enter and move between the three aesthetic experiences.
-   How the three themes are visually distinct while sharing one
    underlying store.
-   How customers select products and complete checkout.
-   How the two-stage post-purchase questionnaire works.
-   How optional photo and Pinterest inspiration are collected and
    stored.
-   How the owner reviews orders, tracks fulfillment, and shops for
    outstanding items.
-   Which technical services are permitted and which are explicitly
    excluded.
-   Which features belong to the initial release and which are
    intentionally deferred.

This document must be read alongside: 1. **Subcultures Shop --- Admin
Dashboard Specification**, which expands the operational dashboard and
mobile Shop workflow. 2. **Subcultures Shop --- Gemini Asset Library
Brief**, which governs the three visual identities, logos, homepage
imagery, doors, asset organization, and production workflow. 3.
**Subcultures Shop --- Implementation Roadmap & Status Template**, which
tracks build order, implementation state, testing, and outstanding owner
decisions.

The Master Project Blueprint is the source of truth for product behavior
and system architecture. The Admin specification may add detail but must
not contradict the business rules here. The Asset Library Brief governs
visual production but must not invent product or customer-facing
behavior.

## 1.1 Requirement labels

Use these labels consistently throughout implementation:

-   **CONFIRMED** --- explicitly approved by the owner.
-   **IMPLEMENTATION REQUIREMENT** --- a technical or UX behavior
    necessary to satisfy a confirmed requirement.
-   **RECOMMENDED** --- a proposed approach that should be used unless a
    material trade-off requires owner review.
-   **OPEN DECISION** --- not approved; do not silently invent a
    business rule.
-   **FUTURE / PHASE 2** --- architecture should allow it, but do not
    build it in the initial release.
-   **OUT OF SCOPE** --- do not implement unless the owner explicitly
    changes scope.

The newest explicit owner instruction takes precedence over older
project documents. Do not preserve an old requirement merely because it
appears in the prior blueprint. In particular, the former three-doll
brand concept, shared three-doll hero, MVP public quiz, and MVP dress-up
game are not current requirements.

## 1.2 Non-negotiable implementation behavior

-   Do not invent prices, product contents, customer promises, shipping
    terms, or policies.
-   Do not silently remove a confirmed feature to simplify
    implementation.
-   Do not add paid infrastructure or services without explaining the
    cost and obtaining approval.
-   Do not use Cloudflare R2.
-   Do not expose customer information, order records, uploaded photos,
    or private notes publicly.
-   Do not trust client-side payment status or client-submitted prices.
-   Do not build the future quiz or doll game now.
-   Do not create three separate outfit-bundle listings when the
    intended design is one Outfit Bundle listing with style selection
    and quantity/size options.
-   Do not create a separate product listing for every style-bundle
    size. Each style has one listing with tier selection.
-   Do not make the three theme homepages interchangeable templates with
    only a different background color.
-   Do not make the customer's optional second questionnaire mandatory.
-   Do not make photo uploads or Pinterest links mandatory.
-   Do not mark an order shipped or fulfilled automatically merely
    because all items have been obtained.

------------------------------------------------------------------------

# PART I --- PRODUCT AND BRAND DEFINITION

# 2. Product overview

## 2.1 The business

Subcultures is a fashion-focused online shop selling custom-curated
physical clothing and accessory bundles. The shop is organized around
three aesthetic identities:

1.  **Y2K**
2.  **Goth**
3.  **Fairy**

The three aesthetics are distinct visual and fashion worlds connected by
the recognizable Subcultures brand. The brand should not rely on a
single trio of dolls or one shared hero illustration to represent all
three. The current direction is to build each aesthetic as its own
recognizable experience, with **SUBCULTURES** serving as the common
thread across them.

The shop sells physical, individually curated items. The owner sources
pieces and assembles each order based on the customer's selected
product, sizes, preferences, dislikes, inspiration, and optional
additional customization.

The products are not mass-produced sets in which every customer receives
identical garments. Product photography demonstrates the aesthetic,
styling, and quality of curation; it does not guarantee that a customer
will receive the exact pictured items unless a specific listing
explicitly says otherwise.

## 2.2 Core customer promise

The customer is not simply buying a random box of clothes. They are
asking the owner to curate pieces that fit a style direction and their
personal preferences.

The website must communicate: - What the selected bundle includes. -
What kind of curation the customer is purchasing. - What information the
customer can provide. - Which preferences are optional versus
required. - That inspiration images guide the curation but do not
guarantee exact items. - That indicating an item type is acceptable does
not guarantee that item will be included. - How the Style Bundle differs
from the Outfit Bundle. - How the customer can return to finish either
stage of their questionnaire.

The language should feel expressive, fashion-aware, personable, and
specific. Avoid generic ecommerce language such as "premium experience,"
"curated just for you" without explaining what that means, or vague
promises that cannot be fulfilled.

## 2.3 Audience

The intended audience is primarily people interested in Y2K,
Goth/alternative, and earthy Fairy/Grunge fashion. The visual and
content direction should appeal to a younger fashion-conscious audience
while remaining clear, accessible, and appropriate for all customers.

Because the audience may include minors, collect only information needed
to fulfill an order. Do not collect unnecessary sensitive information.
Do not publish customer images or questionnaire responses.

## 2.4 Brand experience

The brand should feel like entering a collection of distinct aesthetic
destinations, not a generic online store with a theme dropdown.

The experience begins with a dark, nostalgic, early-internet-inspired
entrance page containing three illustrated doors. Selecting a door takes
the visitor into the corresponding aesthetic homepage.

Each aesthetic has its own: - Logo treatment. - Homepage hero image. -
Homepage composition and layout. - Typography and text treatment. -
Cursor treatment. - Color palette. - Backgrounds and textures. -
Decorative language. - Buttons and interaction states. - Motion and
transition details. - Overall editorial mood.

The three experiences remain part of the same Subcultures brand and use
the same underlying shop, products, checkout, order data, and customer
support structure.

------------------------------------------------------------------------

# PART II --- ENTRY PAGE, THEMES, AND SITE STRUCTURE

# 3. The three-door entrance

## 3.1 Entrance page

**CONFIRMED:** The site begins with a dark, nostalgic,
early-internet-style entry page featuring three memorable illustrated
doors.

The doors represent: - Y2K --- pink and sparkly. - Goth --- purple/dark
with spider imagery. - Fairy --- green with ivy/natural details.

The owner has stated that the previously created door direction is
preferred. The new build should reproduce the approved door design and
behavior as closely as possible from the available prior reference or
source assets. Do not redesign the doors unnecessarily.

## 3.2 Door implementation

The doors should be implemented with HTML/CSS and, where appropriate,
SVG or replaceable image assets. They should not be a single flattened
AI-generated image of an entire webpage.

Implementation requirements: - Door frames, surrounding interface, hover
states, and interactions should be code-driven wherever practical. -
Individual decorative artwork may be image assets. - Door artwork must
be easy to replace without rebuilding the page. - Each door must be a
clear interactive target on desktop and touch devices. - Hover and focus
states must communicate interactivity. - Keyboard navigation must be
supported. - Motion must respect `prefers-reduced-motion`. - The doors
must remain responsive and legible on mobile. - Avoid excessive
animation that delays entry or blocks navigation.

## 3.3 Door destinations

Selecting a door opens the corresponding themed homepage. The selected
theme becomes the active visual theme for the site.

The initial door-selection page should remain accessible after entry,
but it should not dominate the normal navigation.

## 3.4 Return to the doors

**CONFIRMED:** The website should include a subtle way to revisit the
door-selection experience.

A proposed control is a small "Change theme" or similarly styled control
with miniature Y2K, Goth, and Fairy door icons beneath or beside it. A
separate "Go back outside" option returns to the original three-door
entrance.

This control should be discoverable without competing with the main
Shop, FAQ, or other primary navigation.

The exact wording may be refined during visual design, but the function
must remain.

------------------------------------------------------------------------

# 4. Three distinct aesthetic websites

## 4.1 Core requirement

**CONFIRMED:** Each aesthetic homepage must feel like entering an
entirely different website.

Do not implement the homepages as one shared template with a swapped
background, accent color, and logo. Each homepage needs its own art
direction, composition, and visual hierarchy.

Each homepage may have: - A different hero image. - Different hero
placement, crop, scale, and surrounding layout. - Different headline and
supporting copy. - Different typography and text styling. - Different
section composition and visual rhythm. - Different decorative elements
and backgrounds. - Different navigation styling. - Different cursor. -
Different buttons and hover states. - Different animation language. -
Different transitions and editorial details.

The underlying information architecture and functionality remain shared.

## 4.2 Y2K theme

**CONFIRMED DIRECTION:** Pink, glamorous, playful, nostalgic early-2000s
internet and fashion energy.

The theme may use: - Pink tones and glossy accents. - Rhinestones,
hearts, stars, bows, glitter, and other restrained Y2K motifs. -
Fashion-magazine-inspired layouts. - Playful display typography paired
with readable body text. - Glossy or dimensional button treatments. -
Sparkle or glitter cursor details. - Nostalgic interface details that
feel intentional rather than like a cluttered parody of an old website.

Avoid: - Excessive holographic or chrome-heavy cyber styling. - Generic
futuristic technology graphics. - A sterile modern luxury aesthetic. -
Overloading every surface with decoration.

## 4.3 Goth theme

**CONFIRMED DIRECTION:** Dark, alternative, rebellious, purple/black,
spider details, and a strong visual identity.

The theme may use: - Black, charcoal, purple, plum, burgundy, and silver
accents. - Spiderwebs, spiders, chains, lace, distressed textures, and
editorial gothic motifs. - Strong contrast and expressive typography. -
Dark fashion-editorial imagery. - A spider-inspired cursor or similarly
distinctive cursor treatment. - Asymmetrical or layered page
compositions where they improve the experience.

Avoid: - Making every element vampire, coffin, blood, or horror
themed. - Generic Halloween graphics. - Costume-goth clichés. - Low
contrast that makes content difficult to read.

## 4.4 Fairy theme

**CONFIRMED DIRECTION:** Green, ivy, earthy, mystical, fairy grunge,
soft goth, and earthy hippie influences.

The theme may use: - Forest green, moss, olive, brown, charcoal, muted
mauve, and faded cream. - Ivy, botanical details, moths, butterflies,
and restrained natural motifs. - Worn, faded, layered, vintage
textures. - Atmospheric and editorial photography. - A butterfly, moth,
or similarly appropriate cursor treatment. - Organic or layered
compositions.

Avoid: - Generic beige boho. - Cheerful cottagecore. - Tacky fairy
illustrations. - Excessive pastel fantasy imagery. - Renaissance-fair or
festival-costume styling.

## 4.5 Theme switching behavior

**CONFIRMED:** Theme switching must not unnecessarily navigate the
customer away from the page they are using.

Rules: - If the visitor is on a homepage and chooses another theme,
navigate to the equivalent homepage in that theme. - If the visitor is
on a non-homepage page, remain on the equivalent page and change the
visual theme only. - Example: a visitor on the Y2K FAQ who changes to
Goth remains on the FAQ, now presented in Goth styling. - Example: a
visitor on the Fairy Shop page who changes to Y2K remains in the Shop,
now presented in Y2K styling. - Do not reset product selections, cart
state, form entries, questionnaire progress, or checkout state merely
because the theme changes. - Theme selection must never silently change
the product style selected for purchase. Visual theme and purchased
product are separate concepts. - If an equivalent route does not exist,
use a sensible shared fallback and preserve the user's intent.

The theme preference may be persisted for returning visits, but must not
override an explicitly selected product or order aesthetic.

## 4.6 Shared pages, different skins

The following pages share their underlying functionality across
themes: - Shop. - Product detail pages. - FAQ. - About. - Contact. -
Policies. - Checkout entry and return pages. - Order questionnaire
recovery. - Customer confirmation pages.

They should adopt the active theme's visual language without changing
their underlying content or rules.

## 4.7 Logo system

**CONFIRMED:** Each theme gets its own logo treatment.

The three logos should feel related through the recognizable SUBCULTURES
brand name, but each should express its aesthetic. They do not need to
be identical logos with different colors.

Logo assets must be replaceable independently. Maintain responsive
versions or crops where needed for desktop navigation, mobile
navigation, and page/hero use.

## 4.8 Removal of the three-doll concept

**CONFIRMED:** Remove the three-doll concept from the current project
direction.

Do not: - Create a shared three-doll hero. - Make the three-doll artwork
the central logo. - Require the three dolls to appear across all
themes. - Build the asset plan around a three-doll brand character
system.

The recognizable thread connecting the three aesthetic worlds is the
SUBCULTURES name and brand identity.

------------------------------------------------------------------------

# 5. Information architecture and routes

The exact route naming may be adjusted during implementation, but the
structure should support the following.

  -------------------------------------------------------------------------------
  Route / area                    Purpose                 Release
  ------------------------------- ----------------------- -----------------------
  `/`                             Three-door entrance     Initial

  `/y2k`                          Y2K themed homepage     Initial

  `/goth`                         Goth themed homepage    Initial

  `/fairy`                        Fairy themed homepage   Initial

  `/shop`                         Shared shop landing     Initial
                                  page                    

  `/shop/y2k`                     Y2K Style Bundle        Initial
                                  listing                 

  `/shop/goth`                    Goth Style Bundle       Initial
                                  listing                 

  `/shop/fairy`                   Fairy Style Bundle      Initial
                                  listing                 

  `/shop/outfit-bundle`           One Outfit Bundle       Initial
                                  listing with style      
                                  selection and quantity  
                                  options                 

  `/shop/accessories/y2k`         Y2K accessory bundle    Initial
                                  listing                 

  `/shop/accessories/goth`        Goth accessory bundle   Initial
                                  listing                 

  `/shop/accessories/fairy`       Fairy accessory bundle  Initial
                                  listing                 

  `/shop/themed-bundles`          Coming Soon themed      Initial
                                  bundles                 

  `/product/:slug`                Product details where   Initial
                                  needed                  

  `/faq`                          Shared FAQ with active  Initial
                                  theme styling           

  `/about`                        Brand and curation      Initial
                                  explanation             

  `/contact`                      Contact information     Initial

  `/privacy`                      Privacy notice          Before launch

  `/terms`                        Terms and conditions    Before launch

  `/shipping-returns`             Shipping and returns    Before launch
                                  policy                  

  `/order-confirmation/:token`    Secure post-payment     Initial
                                  confirmation and        
                                  questionnaire entry     

  `/order-questionnaire/:token`   Secure questionnaire    Initial
                                  recovery and            
                                  continuation            

  `/admin`                        Private owner dashboard Initial

  `/admin/orders/:id`             Private order detail    Initial

  `/admin/shop`                   Mobile-first shopping   Initial
                                  workflow                

  `/quiz`                         Public style-discovery  Phase 2
                                  quiz                    

  `/dress-up`                     Doll/dress-up           Phase 2
                                  experience              
  -------------------------------------------------------------------------------

These are logical routes, not a requirement to create a separate
application or HTML file for each route. A shared frontend application
may render all public and private routes.

------------------------------------------------------------------------

# PART III --- PRODUCT CATALOG AND MERCHANDISING

# 6. Product categories

The initial catalog includes:

1.  Style Bundles.
2.  Outfit Bundles.
3.  Accessory Bundles.
4.  Themed Bundles marked Coming Soon.

Each product category must have a clear explanation of what the customer
is purchasing and how the owner uses the questionnaire to curate it.

## 6.1 Style Bundles

**CONFIRMED:** There are three style-specific listings: - Y2K Style
Bundle. - Goth Style Bundle. - Fairy Style Bundle.

Each listing contains selectable size/tier options. Do not create a
separate listing for Mini, Small, Medium, and Large.

### Style Bundle tiers

  Tier       Clothing quantity   Accessories   Price
  -------- ------------------- ------------- -------
  Mini                       2             1    \$75
  Small                      3             1    \$95
  Medium                     5             1   \$175
  Large                      8             3   \$250

The same tier structure and prices apply to all three aesthetics.

The product listing must explain: - The number of clothing items. - The
number of accessories. - That items are individually selected and
curated. - That customers provide sizes, preferences, dislikes, and
inspiration. - That product photos are examples of the aesthetic and
curation, not a guarantee of exact items. - That the questionnaire is
part of the personalization process. - That optional extra customization
is available after the initial questionnaire.

### Style Bundle purpose

A Style Bundle is intended to provide a collection of individual pieces
that fit the selected aesthetic and the customer's preferences. The
pieces do not have to form a predetermined set of complete outfits.

The customer may receive a variety of garments that work with their
existing wardrobe and personal style.

## 6.2 Outfit Bundle

**CONFIRMED:** There is one Outfit Bundle listing, not three separate
listings.

The customer chooses: - A primary aesthetic: Y2K, Goth, or Fairy. -
Whether they want to blend styles more heavily. - The number of complete
outfits.

### Outfit Bundle quantities and prices

  Option            Number of complete outfits   Price
  --------------- ---------------------------- -------
  One Outfit                                 1   \$100
  Two Outfits                                2   \$150
  Three Outfits                              3   \$200

The listing must explain that customers choose a style direction and the
owner curates complete coordinated looks around their preferences.
Customers can request a blend of aesthetics rather than being restricted
to one rigid category.

The listing must make clear: - This is one product listing with
selectable options, not three separate style listings. - The customer
chooses one, two, or three outfits. - They can select a main style and
describe blended influences. - They can upload up to five inspiration
images per outfit. - They can provide a Pinterest board link. -
Additional customization is available through the optional second
questionnaire. - The exact pieces are curated by the owner and are not
guaranteed to match inspiration photos exactly.

### Outfit composition

An outfit is a cohesive, wearable look. It may be built around: - A top
and bottom combination. - A dress. - Another complete combination
appropriate to the customer's preferences.

The questionnaire must ask whether the customer is comfortable with: -
Dresses. - Dress-based outfits paired with shoes. - Skirts. - Jeans. -
Soft pants or similar relaxed bottoms. - Shoes as a possible outfit
component or accessory.

A customer indicating that shoes are acceptable is **not** guaranteed to
receive shoes. The answer means shoes may be considered when sourcing
and assembling the outfit.

### Outfit accessories

Accessories are selected to complement the outfit and may vary from one
to three accessory pieces per outfit, depending on what makes sense.

Examples: - A pair of shoes may count as one accessory item/component
for the purpose of curation. - Earrings may be supplied as two pairs,
potentially alongside a necklace. - The exact combination should be
based on the outfit and should not be rigidly forced into an arbitrary
identical accessory count.

Do not promise a fixed accessory count for every outfit unless the owner
later defines one. Clearly communicate that accessories are chosen to
complement the complete look.

### Outfit Bundle questionnaire distinction

The initial questionnaire should share most of the Style Bundle
questions, but the Outfit Bundle flow must include additional
outfit-specific choices: - Comfort with dresses. - Comfort with
skirts. - Comfort with jeans. - Comfort with soft pants. - Whether shoes
may be considered. - Earring/piercing information. - Preferences for
complete outfit combinations. - Optional photos for each individual
outfit. - Pinterest board link. - Additional customization controls in
Part 2.

## 6.3 Accessory Bundles

**CONFIRMED:** Accessory Bundles have style-specific listings to allow
each aesthetic to display its own product photography.

Listings: - Y2K Accessory Bundle. - Goth Accessory Bundle. - Fairy
Accessory Bundle.

The previously discussed quantity and price structure is:

  Option     Quantity   Working price
  -------- ---------- ---------------
  Mini         1 item            \$12
  Small       3 items            \$25
  Medium      5 items            \$40
  Large      10 items            \$75

Shoes are not part of the ordinary Accessory Bundle category. They may
be considered in an Outfit Bundle when the customer indicates they are
comfortable with shoes.

The listing should explain that accessories may include jewelry and
wearable accessories appropriate to the chosen style. Exact accessory
types depend on sourcing and the customer's preferences.

If the owner has not reconfirmed the accessory prices during final
pre-launch review, treat these as working catalog values and verify them
before enabling checkout.

## 6.4 Themed Bundles

**CONFIRMED:** Themed Bundles should be visible in the shop with a clear
**Coming Soon** state.

Requirements: - They may have teaser imagery and explanatory copy. -
They must not be purchasable while marked Coming Soon. - A disabled or
unavailable purchase control must not accidentally submit a checkout
request. - Their presence must not make customers believe they are
currently available. - The owner must be able to change availability
through product configuration rather than editing multiple page
components.

## 6.5 Product data model

Products should be represented as data, not hardcoded independently into
multiple pages.

A product record should support: - Stable product ID. - Slug. - Product
category. - Display name. - Description. - Aesthetic or style options. -
Tier/quantity options. - Price in integer minor currency units. -
Included clothing quantity. - Included accessory quantity or composition
description. - Active/Coming Soon state. - Display order. - Product
images and image alt text. - FAQ references or explanatory content where
useful. - Availability dates if needed later.

An order must store a snapshot of the purchased product name, option,
price, and relevant inclusions at the time of purchase. Changing the
catalog later must not rewrite historical order details.

## 6.6 Product listing photography

Use the existing approved listing photos in the project asset directory,
including the `visual assets/listing photos` collection where available.

Requirements: - Do not invent that a photograph represents guaranteed
inventory. - Use imagery that actually corresponds to the product
aesthetic. - Keep image assets easy to replace. - Provide alt text. -
Optimize file sizes for mobile. - Use appropriate responsive crops. -
Avoid reusing the same image across every product if distinct imagery
exists. - Keep product image management data-driven.

------------------------------------------------------------------------

# 7. Product descriptions and FAQ distinction

The difference between Style Bundles and Outfit Bundles must be clearly
explained in both product descriptions and the FAQ.

## 7.1 Style Bundle explanation

The Style Bundle is for customers who want a curated collection of
individual clothing pieces that fit their aesthetic and preferences. The
pieces can be mixed into the customer's existing wardrobe and do not
need to arrive as pre-planned head-to-toe outfits.

The questionnaire helps the owner choose clothing types, sizes, colors,
fits, and details the customer enjoys or avoids.

## 7.2 Outfit Bundle explanation

The Outfit Bundle is for customers who want complete coordinated looks
rather than a general collection of individual pieces.

The owner curates each outfit as a wearable combination, taking the
customer's preferred aesthetic, fit, clothing types, and optional
inspiration into account.

Customers can request one, two, or three outfits, choose a main
aesthetic, blend influences, upload inspiration for each outfit, and
optionally link a Pinterest board.

## 7.3 FAQ requirements

The FAQ must answer in plain language: - What is the difference between
a Style Bundle and an Outfit Bundle? - Which should I choose if I want
individual pieces to add to my wardrobe? - Which should I choose if I
want complete looks already styled together? - Are outfits guaranteed to
include shoes? - What happens if I say I am okay with shoes? - Can I
request dresses, skirts, jeans, or soft pants? - Can I mix aesthetics? -
Can I upload inspiration images? - Can I link a Pinterest board? - Will
I receive the exact pieces shown in product photos? - How does the
post-purchase questionnaire work? - Is the second customization section
mandatory? - Can I come back later to finish the questionnaire? - What
happens if I complete the questionnaire after the due date? - How long
does fulfillment take? - What is the shipping policy? - What is the
returns/exchanges policy?

The FAQ must not imply that a customer is guaranteed a particular
garment or accessory merely because they indicate it is acceptable.

------------------------------------------------------------------------

# PART IV --- CUSTOMER JOURNEY AND CHECKOUT

# 8. Customer journeys

## 8.1 Visitor journey

1.  Visitor opens the website and sees the three-door entrance.
2.  Visitor chooses Y2K, Goth, or Fairy.
3.  Visitor lands on the chosen theme's distinct homepage.
4.  Visitor browses the Shop, product listings, FAQ, and other pages.
5.  Visitor can change the visual theme without losing their current
    page.
6.  Visitor selects a product and its options.
7.  Visitor checks out securely.
8.  After payment is confirmed, the system creates the order and opens
    the first questionnaire stage.

## 8.2 Purchase journey

1.  Customer selects product category.
2.  Customer selects the style or style blend as appropriate.
3.  Customer selects tier/quantity.
4.  Customer reviews item counts, price, shipping, curation explanation,
    and photo disclaimer.
5.  Customer proceeds to Stripe Checkout.
6.  The backend creates or identifies a pending checkout/order record.
7.  Stripe confirms payment through a verified webhook.
8.  The system marks the order paid and creates a secure questionnaire
    access token.
9.  Customer is redirected to the order confirmation page and Part 1
    questionnaire.
10. Customer submits Part 1.
11. Customer is taken to the optional Part 2 customization page.
12. Customer may complete Part 2 immediately, save and return later, or
    skip it.
13. The customer receives an order confirmation email containing the
    order number and secure questionnaire recovery instructions.

The order must exist even if the customer closes the browser before
completing either questionnaire stage.

## 8.3 Checkout provider

**CONFIRMED:** Use Stripe Checkout for payment processing.

Requirements: - Use hosted Stripe Checkout or another Stripe-approved
secure flow. - Do not collect or store raw card numbers, CVVs, or
payment credentials. - Prices and product options must be validated
server-side. - Never trust a price submitted by the browser. - Verify
Stripe webhook signatures. - Handle duplicate webhook events
idempotently. - Create a paid order exactly once. - Handle cancelled
checkout without marking the order paid. - Store the Stripe
session/payment identifiers needed for reconciliation. - Do not expose
secret keys in frontend code or public repositories.

## 8.4 Payment confirmation and idempotency

The browser's return to the success page is not proof of payment. The
verified Stripe webhook is authoritative.

The order system must safely handle: - Customer refreshes. - Repeated
webhook delivery. - Customer closes the success page. - Delayed webhook
processing. - Network failure during redirect. - Duplicate form
submission.

A customer should never receive two orders because a webhook or button
was repeated.

------------------------------------------------------------------------

# PART V --- TWO-STAGE POST-PURCHASE QUESTIONNAIRE

# 9. Questionnaire overview

The questionnaire is a core fulfillment tool, not a generic customer
survey.

It has two stages:

**Part 1 --- Essential curation questionnaire** - Presented immediately
after successful checkout on the order confirmation page. - Collects the
essential information needed to begin sourcing. - Must be concise enough
that customers are likely to complete it. - Submission takes the
customer to Part 2.

**Part 2 --- Optional enhanced customization** - Presented after
Part 1. - Introduced with language such as "Help us customize your
bundle more!" - Clearly marked optional. - Offers deeper preferences,
rankings, sliders, outfit-specific details, more inspiration, and
additional written customization. - Has a highly visible "Save and come
back later" control near the top. - May be skipped without blocking the
order.

The system must save the stages independently and remember which stage
the customer has completed.

## 9.1 Customer-facing tone

The questionnaire should feel inviting and helpful, not like a long
mandatory form. Explain why answers help the owner make better
selections.

Encourage customers to share useful detail, but clearly distinguish
required fields from optional ones.

Provide visible free-text fields so customers can explain preferences
that do not fit preset choices.

## 9.2 Part 1 --- Shared essential questions

The following are the baseline information categories. Exact labels and
choice lists should be written in customer-friendly language and
reviewed before launch.

### A. Clothing sizes

Collect: - Top size. - Bottom size.

Top size should use a structured list with an "Other / explain" option.
Bottom size may include a free-text field so customers can describe
sizing across different brands or fits.

Do not assume a single size fits all brands. Allow clarification.

### B. Fit preferences

Collect general preferences such as: - Fitted. - Relaxed. - Oversized. -
Cropped. - Loose. - Other / explain.

Customers should be able to indicate that fit varies by clothing type.

### C. Favorite colors

Allow multiple selections and an optional text field for colors not
listed.

### D. Disliked colors

Allow multiple selections and an optional explanation.

### E. No-gos

Provide a clear free-text field for items, colors, patterns, materials,
silhouettes, or other things the customer absolutely does not want.

This field must be visible and easy to find.

### F. Favorite clothing items

Allow customers to identify preferred garment types, such as: - Tops. -
Graphic tees. - Baby tees. - Long sleeves. - Sweaters. - Cardigans. -
Jackets. - Jeans. - Skirts. - Shorts. - Dresses. - Soft pants. - Other.

The final list should be broad enough to help with sourcing without
overwhelming customers.

### G. Style direction and blending

Allow customers to choose a primary style direction and optionally
indicate secondary influences. Do not force customers into one rigid
aesthetic.

For Style Bundles, the selected listing determines the primary
aesthetic, but customers may still describe blended influences and
personal variations.

For Outfit Bundles, the customer selects a primary style and may
describe or select additional influences for a blend.

### H. Pierced ears

Ask whether the customer has pierced ears.

This helps avoid selecting earrings that they cannot wear. The question
should allow: - Yes. - No. - Other / explain or relevant clarification.

Do not assume that customers with pierced ears want earrings. Their
jewelry preferences must be collected separately.

### I. Additional comments

Include an open text area for any other relevant preferences, context,
or requests.

## 9.3 Part 1 --- Style Bundle-specific questions

The Style Bundle questionnaire includes the shared essentials plus
style-relevant garment preferences.

It should ask about: - Preferred clothing categories. - Favorite item
types. - Fit preferences. - Favorite and disliked colors. - Patterns and
materials if useful. - Absolute no-gos. - Whether the customer is open
to different garment categories. - Any other details needed to source a
varied collection.

The system should not force the customer to choose every category. It is
acceptable to say "no preference" or leave optional questions blank.

## 9.4 Part 1 --- Outfit Bundle-specific questions

The Outfit Bundle questionnaire uses the same shared foundation but
includes additional questions to make complete outfits possible.

It must ask whether the customer is comfortable with: - Dresses. -
Skirts. - Jeans. - Soft pants or similarly relaxed bottoms. - Shoes
being considered as part of an outfit or as an accessory.

The wording must be clear that indicating shoes are acceptable does not
guarantee shoes will be included.

It should also collect: - Favorite outfit types. - Garment combinations
they enjoy. - Types of looks they do not want. - Whether outfits should
be more coordinated, more experimental, or a blend. - Pierced-ear
information and earring preferences. - Any outfit-specific requests.

The customer must be able to state that they prefer dresses, skirts,
jeans, soft pants, or a mix.

## 9.5 Part 1 --- Accessory Bundle-specific questions

Accessory Bundle questionnaires should be proportionate to the product.

Collect relevant information such as: - Pierced ears. - Jewelry
preferences. - Preferred accessory categories. - Favorite and disliked
colors. - No-gos. - Style preferences. - Any other useful notes.

Do not require the full clothing questionnaire when the customer only
purchases accessories.

## 9.6 Part 2 --- Optional enhanced customization

After Part 1 is submitted, display a separate page or stage with a clear
heading such as:

**"Help us customize your bundle more!"**

Explain that: - This section is optional. - The owner can use these
details to make more tailored choices. - The order can proceed without
it. - The customer can save and return later. - They can skip it if they
have already provided enough information.

The "Save and come back later" option must be visible near the top, not
buried at the bottom.

### Enhanced customization features

Part 2 should support:

1.  Primary and secondary preferences.
2.  Ranking of clothing categories.
3.  Optional sliders where they provide useful nuance.
4.  More detailed style-blend preferences.
5.  Additional fit and silhouette preferences.
6.  More detailed color/pattern/material preferences.
7.  Outfit-by-outfit customization for Outfit Bundles.
8.  Additional free-text explanation.
9.  Additional inspiration images within the upload allowance.
10. Pinterest board link.
11. Other optional personalization details.

The owner wants customers to be encouraged to customize further but not
required to do so.

### Ranking design

**CONFIRMED:** Customers should be able to express preference strength
and rank preferences.

Preferred interaction: - Primary preference. - Secondary preference. -
Optional "not preferred" or avoid selection. - Optional slider for
nuanced preference where it is clear and efficient. - A free-text field
must remain available.

Do not build an unnecessarily complex ranking interface. If sliders for
every category create excessive friction or technical complexity, use
primary/secondary preference choices. The customer must always have a
way to explain their preferences in their own words.

### Example

A customer may indicate: - Primary: skirts. - Secondary: jeans. - Avoid:
shorts. - Additional note: "I like longer skirts, but not anything too
formal."

The system should preserve both the structured choices and the
customer's own explanation.

------------------------------------------------------------------------

# 10. Inspiration uploads and Pinterest

## 10.1 Style Bundle uploads

**CONFIRMED:** A Style Bundle customer may upload up to five inspiration
images per order.

The images may show: - Outfits they like. - Clothing pieces they want
considered. - Preferred fits or proportions. - General fashion
inspiration. - Other relevant visual references.

Uploads are optional.

## 10.2 Outfit Bundle uploads

**CONFIRMED:** Outfit Bundle customers may upload up to five images per
outfit.

Examples: - One-outfit order: up to five images. - Two-outfit order: up
to five images for each outfit. - Three-outfit order: up to five images
for each outfit.

The UI must make it obvious which outfit each image belongs to. Do not
put all images into one unlabelled pool if the customer is trying to
describe different looks.

## 10.3 Pinterest links

Customers may optionally provide a Pinterest board link.

For Outfit Bundles, allow a board link that represents the overall
direction and, if practical, separate links for individual outfits.

Do not require Pinterest authentication or attempt to scrape private
boards. Store the URL as customer-provided text, validate that it is a
reasonable URL, and make it available to the owner in the order detail
page.

The system should not promise that it can import or display every
Pinterest pin. The link is an inspiration reference for the owner to
open.

## 10.4 Upload interface

Requirements: - Clearly show the upload limit. - Clearly identify the
relevant order or outfit. - Allow customers to remove or replace a
selected file before final submission. - Display upload progress and
success/failure states. - Validate file type and file size. - Avoid
duplicate upload submissions. - Do not expose direct public Drive
URLs. - Store only the metadata and private file reference needed by the
application. - Do not make uploads mandatory. - Provide accessible
controls and mobile-friendly image selection.

The final allowed file types and maximum file size must be set before
implementation. Recommended initial support is common image formats such
as JPEG, PNG, and WebP. HEIC support should be tested because many
customers may upload directly from iPhones; if conversion is required,
explain it clearly and do not silently reject uploads.

## 10.5 Private storage architecture

**CONFIRMED DIRECTION:** Use Google Drive as the file store, accessed
through Google Apps Script, rather than Cloudflare R2.

Proposed workflow: 1. Customer selects image files on the questionnaire.
2. The application securely submits the upload to the approved upload
endpoint. 3. Google Apps Script validates the request and stores the
file in a private Drive folder. 4. The script returns a safe file
identifier and limited metadata. 5. Cloudflare D1 stores the association
between the order, questionnaire stage/outfit, and Drive file
identifier. 6. The Admin Dashboard retrieves images through an
authenticated server-side flow. 7. No public Drive sharing link is
generated.

The precise implementation must be validated before production. Google
Apps Script web apps have quotas, execution limits, payload limits, and
deployment/authentication constraints. Do not assume that arbitrary file
upload sizes or high concurrency will work without testing.

If the Apps Script approach cannot safely or reliably support the
selected upload sizes, stop and present the limitation and alternatives
before introducing paid storage or a different provider.

## 10.6 Retention

**CONFIRMED:** Uploaded images are retained for 30 days after the order
is fulfilled.

Requirements: - The 30-day clock begins when the owner manually marks
the order fulfilled/shipped according to the final status definition. -
The cleanup process must not delete images for orders that are not
fulfilled. - If an order is reopened or corrected during the retention
window, the system should not delete images while the order is actively
being handled. - The owner must be able to view the images in the Admin
Dashboard during the retention period. - Deletion should be logged where
practical. - The system should clearly communicate the retention policy
in the privacy notice and upload interface. - A scheduled cleanup
process must be reliable and auditable. - The order record may retain
non-image metadata after the file is deleted, but must not retain a
broken public link.

------------------------------------------------------------------------

# 11. Questionnaire save, resume, and recovery

## 11.1 Separate stage completion

The system must track Part 1 and Part 2 independently.

Suggested fields: - `part1_status`: not_started, in_progress,
submitted. - `part1_submitted_at`. - `part2_status`: not_started,
in_progress, saved, submitted, skipped. - `part2_last_saved_at`. -
`part2_submitted_at`. - `current_questionnaire_stage`. -
`questionnaire_access_token_hash` or equivalent secure access mechanism.

The customer must be returned to the correct stage based on actual saved
state.

## 11.2 Confirmation page

After successful payment: - Show a clear order confirmation. - Show the
order number. - Begin Part 1 questionnaire on the confirmation page. -
Make it clear that the questionnaire helps personalize the order. - Save
progress safely. - Do not require the customer to navigate to a separate
account or create a password.

After Part 1 submission: - Show a success state. - Transition to Part
2. - Explain that Part 2 is optional. - Show the save-and-return option
clearly. - Allow the customer to skip Part 2.

## 11.3 Recovery by order number

**CONFIRMED:** The order confirmation email must include the order
number, which the customer can use to retrieve their questionnaire if
they leave the page.

The recovery flow must: - Identify the order safely. - Verify that the
person requesting access is authorized. - Avoid exposing questionnaire
data based on an order number alone. - Return the customer to Part 1 if
Part 1 is incomplete. - Return the customer to Part 2 if Part 1 is
complete and Part 2 is incomplete or saved. - Show an appropriate
completed state if both stages are complete or Part 2 was skipped. -
Preserve previously saved answers. - Never create a duplicate order.

**SECURITY REQUIREMENT:** An order number is an identifier, not a
secret. Do not allow access to private order information through order
number alone. Use a secure, expiring recovery link or an additional
verification step, such as matching the purchaser email and a one-time
access code/link. The customer-facing experience can still say "Use your
order number to find your questionnaire," but the backend must verify
access before returning private data.

## 11.4 Editing submitted answers

The system should allow the customer to return to an incomplete
questionnaire and continue it. Whether submitted Part 1 answers can be
edited after submission should be configurable and must be decided
before final launch.

Recommended behavior: - Allow edits before the owner begins sourcing. -
Once items have been obtained, warn that changes may not be possible for
already-sourced items. - Do not silently discard existing answers. -
Record the last update time.

## 11.5 Late questionnaire submissions

**CONFIRMED:** A customer may still submit the questionnaire after the
due date.

When submitting late: - Show a clear disclaimer that the order is past
its due date. - Explain that the new information may not be applied to
items already obtained. - Allow the customer to submit. - Notify the
owner in the Admin Dashboard that late information was received. -
Preserve the previous answers and record the updated submission
timestamp. - Do not automatically restart or extend the fulfillment
deadline unless the owner explicitly chooses to do so.

------------------------------------------------------------------------

# PART VI --- EMAIL AND CUSTOMER COMMUNICATION

# 12. Transactional email

## 12.1 Email provider

**CONFIRMED DIRECTION:** Use Google Apps Script to send transactional
email from `subculturesarcadia@gmail.com`, rather than relying on
Cloudflare Workers to send email directly.

The implementation must: - Keep credentials and deployment secrets
private. - Authenticate requests from the application. - Validate email
addresses and message types. - Avoid allowing arbitrary public email
sending. - Log message attempts and outcomes. - Handle quotas and Apps
Script failures. - Ensure an email failure does not erase an order or
questionnaire response. - Avoid duplicate reminder emails. - Use
branded, mobile-friendly email templates.

The email sender must be tested with actual deliverability, spam
placement, reply behavior, and sender identity before launch.

## 12.2 Required email types

At minimum: - Order confirmation with order number and secure
questionnaire recovery link. - Questionnaire reminder on day 5 if Part 1
remains incomplete. - Questionnaire reminder on day 7 if Part 1 remains
incomplete. - Optional questionnaire continuation reminder if Part 1 is
complete and Part 2 is still incomplete, subject to owner approval. -
Shipping/fulfillment notification when the owner marks the order
shipped.

Do not send the old day 3 reminder. The approved reminder schedule is
day 5 and day 7.

## 12.3 Reminder schedule

**CONFIRMED:** - Immediate order confirmation. - Day 5 reminder. - Day 7
reminder.

The reminder schedule should be based on the successful order timestamp
and should check the current questionnaire state before sending.

Do not send an incomplete-questionnaire reminder if Part 1 has already
been submitted.

Part 2 is optional. Do not pressure customers or imply that their order
cannot proceed merely because they skip the optional second stage.

## 12.4 Day 7 fallback

If Part 1 remains incomplete by day 7: - Send the final reminder
explaining that the owner may need to source more flexible sizing
options. - The previously discussed fallback direction is free-size / L
/ XL items where appropriate. - Do not guarantee that every product
category can be sourced in free-size or a particular size. - The
customer may still submit their questionnaire after day 7. - If
submitted late, show the late-submission disclaimer and preserve the
information. - The owner must be able to see that the order reached the
fallback stage.

The exact customer-facing fallback language must be reviewed before
launch. Do not imply that the order is cancelled or that the customer
loses the ability to provide information.

------------------------------------------------------------------------

# PART VII --- SHIPPING, FULFILLMENT, AND POLICIES

# 13. Fulfillment deadline

**CONFIRMED:** The target fulfillment window is three weeks (21 calendar
days) from successful order placement.

Store: - `paid_at` or equivalent authoritative order timestamp. -
`fulfillment_due_at` calculated from the paid timestamp. -
`days_remaining` as a derived display value, not a manually edited
stored counter. - `fulfilled_at` when the owner manually marks the order
fulfilled/shipped.

Use one consistent timezone strategy. Store timestamps in UTC and
display them in the owner's configured local timezone.

## 13.1 Due-soon and overdue behavior

The order status display should: - Show the countdown while the order is
within the normal fulfillment window. - Change to **Due Soon** five days
before the due date. - Change to **Overdue** after the due date has
passed and the order has not been manually marked fulfilled. - Keep
overdue orders highlighted until the owner fulfills them. - Never
automatically mark an order shipped or fulfilled because the due date
has passed.

The due-soon and overdue labels are time-derived indicators. They should
not erase the underlying fulfillment stage.

## 13.2 Item acquisition progress

The Admin Dashboard must show item acquisition counts, for example: -
`0/5 clothing` - `1/1 accessory`

The exact quantities depend on the purchased product.

Each required clothing/accessory item must be represented as an
individual record that can be marked obtained separately.

Once all required items have been obtained: - The order should become
eligible for the **Ready to Ship** stage. - The dashboard should clearly
show that all sourcing is complete. - The owner must still perform the
remaining packing/shipping process. - The system must not automatically
mark the order shipped.

## 13.3 Fulfillment status model

The approved workflow is:

1.  Awaiting Questionnaire.
2.  Ready to Shop.
3.  Shopping / Sourcing.
4.  Ready to Ship.
5.  Fulfilled.
6.  Archived.

The status display also includes: - Due Soon. - Overdue.

These are deadline indicators, not substitutes for the fulfillment
stage.

The owner manually marks an order fulfilled when it has been shipped. At
that point: - Record the fulfillment timestamp. - Move the order into
the fulfilled archive. - Begin the 30-day uploaded-image retention
period. - Preserve the order record and its historical details. - Allow
the owner to delete archived orders manually.

The system should prevent accidental deletion and should distinguish
archiving from permanent deletion.

## 13.4 Shipping and returns

Previously discussed direction: - Free shipping. - No refunds or
exchanges.

These policies must be presented clearly before checkout and in the FAQ
and policy pages. They must be reviewed for applicable
consumer-protection requirements before launch. Do not invent exceptions
or legal language.

The exact shipping regions, carrier workflow, tracking entry, and tax
handling must be confirmed before production launch if not already
configured in the active checkout implementation.

------------------------------------------------------------------------

# PART VIII --- ADMIN DASHBOARD AND SHOPPING WORKFLOW

# 14. Admin Dashboard architecture

**CONFIRMED:** The Admin Dashboard is part of the same project and uses
the same backend and database as the storefront. It is functionally
separated from the public customer experience.

Recommended structure: - Protected `/admin` route. - Private owner
authentication. - Separate admin layout and navigation. - Shared order,
questionnaire, product, and fulfillment services. - No public access to
order or customer information. - Mobile-first Shop tab as a dedicated
workflow within the dashboard.

Do not build a second independent application unless a future
operational need justifies it.

The Admin Dashboard must support: - Overview of all orders. -
Active/current orders. - Order detail pages. - Questionnaire
responses. - Uploaded inspiration images. - Fulfillment progress. -
Individual item acquisition records. - Private notes. - Aggregated
shopping list. - Fulfilled archive. - Manual deletion of archived
orders.

The dedicated Admin Dashboard Specification defines the complete
interface, interaction states, and acceptance tests.

## 14.1 Order list

Each order row/card should display: - Order number. - Customer name. -
Product type. - Style/aesthetic or blend. - Tier or outfit quantity. -
Order date. - Questionnaire completion. - Fulfillment progress. - Item
counts. - Due date/countdown. - Due Soon or Overdue indicator. - Current
status.

The owner should be able to click an order to open its full detail page.

## 14.2 Order detail page

The order detail page must show: - Customer name. - Purchaser email. -
Shipping name and address. - Order number. - Product and selected
options. - Payment/order details. - Questionnaire Part 1. -
Questionnaire Part 2, if submitted. - Pinterest links. - All uploaded
images. - Upload labels identifying the relevant outfit where
applicable. - Individual required clothing and accessory items. -
Acquisition status for each item. - Private notes. - Fulfillment
history. - Due date and status indicators.

**CONFIRMED:** Uploaded images must be viewable from the order detail
page.

The owner should be able to click an uploaded image to view it at a
larger size, where supported. The interface should make it clear which
order and, for Outfit Bundles, which outfit the image belongs to.

## 14.3 Individual item records

Each item required for an order must have its own record.

Suggested item fields: - Item ID. - Order ID. - Item category: clothing
or accessory. - Garment/accessory type. - Size. - Relevant customer
preference. - Required/optional flag if the product structure requires
it. - Acquisition status. - Date obtained. - Item description. - Private
notes. - Optional photo/reference if useful.

The owner must be able to: - Mark one item obtained. - Undo or correct
an acquisition mark. - Add a note. - Change item details. - Assign a
sourced item to an order. - See how many items remain.

## 14.4 Shop tab --- aggregated sourcing workflow

The Shop tab is a mobile-first operational tool for shopping across all
active orders.

It must aggregate outstanding item needs across all orders and update
when items are obtained or orders change.

Example display: - Y2K: four clothing items needed. - Goth: four
clothing items needed. - Fairy: two accessories needed.

The actual grouping must be based on the order data, not hardcoded
examples.

The Shop tab should support: - Overall summary across all active
orders. - Grouping by aesthetic/style. - Grouping by clothing/accessory
category. - Grouping by size. - Grouping by garment type where the data
supports it. - Counts of required and outstanding items. - Filtering and
sorting. - Quick mark-as-obtained interaction. - Adding acquisition
notes. - Viewing the orders associated with a grouped need.

## 14.5 Drill-down from a grouped shopping need

When the owner taps a group such as "Y2K --- medium tops," show the
relevant individual order needs.

Each need should show: - Order number. - Customer name or safe
owner-facing identifier. - Required category and size. - Relevant
preference details. - Preferred/avoided garment types. - Any important
notes. - Whether the item has already been obtained.

The owner should be able to open the associated order.

## 14.6 Shop tab links to order details and images

**CONFIRMED ADDITION:** The Shop tab must let the owner click the order
associated with an item and navigate directly to that order's detail
page.

That order detail page must show the customer's uploaded images
alongside their questionnaire and other order information.

This is important because the owner may need to review a customer's
visual inspiration while physically shopping.

The Shop tab should not try to reproduce the entire order detail page
inside every shopping row. Instead: - Show a concise preview of relevant
preferences. - Provide a clear order link. - Open the full order detail
page when tapped. - Make uploaded photos easy to locate there.

## 14.7 Assignment of sourced items

The owner may purchase an item before deciding which customer should
receive it.

The system should support: - Creating or recording an obtained item. -
Leaving it temporarily unassigned if appropriate. - Assigning it to a
specific order later. - Updating the relevant order's acquisition
progress. - Preventing the same physical item from being assigned to
multiple orders. - Correcting an assignment if necessary, with a clear
update to the affected order.

## 14.8 Mobile usability

The Shop tab must be designed primarily for phone use.

Requirements: - Large tap targets. - Minimal typing. - Clear grouped
lists. - Fast mark-obtained interactions. - Readable text in varied
lighting. - No reliance on hover. - Easy access to order details. - No
horizontal scrolling for essential tasks. - Responsive layout. -
Preserve progress if the connection is interrupted. - Clearly show
whether an update was saved.

Do not treat the Shop tab as a desktop admin table squeezed onto a
phone.

------------------------------------------------------------------------

# PART IX --- TECHNICAL ARCHITECTURE

# 15. Technical principles

The project should be maintainable, inexpensive to operate, and easy to
extend without overengineering.

Priority order: 1. Correct business behavior. 2. Data security and
reliability. 3. Low recurring cost. 4. Ease of maintenance. 5. Clear
separation of modules. 6. Future extensibility without premature
implementation.

Do not add complex infrastructure merely because it is available.

## 15.1 Hosting and backend

The established direction is Cloudflare Pages and Cloudflare Workers,
with Cloudflare D1 for relational data.

Expected roles: - **Cloudflare Pages:** frontend hosting. - **Cloudflare
Workers:** backend API and server-side operations. - **Cloudflare D1:**
relational data for products, orders, questionnaires, fulfillment
records, and metadata. - **Stripe:** checkout and payment processing. -
**Google Apps Script:** transactional email and private Google Drive
upload workflow. - **Google Drive:** private storage for customer
inspiration images.

No Cloudflare R2.

Do not assume that a free-tier service will remain free under all usage
levels. Document quotas, limits, and any possible charges. Do not
require the owner to add a payment method to a service that can be
avoided without compromising the required workflow.

## 15.2 No R2

**OUT OF SCOPE:** Cloudflare R2 is not to be used in this build.

The owner rejected R2 because using it required entering payment
information and could create usage-based charges. Do not reintroduce R2
as a default recommendation.

If Google Drive/Apps Script proves insufficient, explain the precise
limitation and propose alternatives with their costs and payment
requirements before changing the architecture.

## 15.3 Google Apps Script integration

Use Apps Script for: - Transactional email sending. - Receiving and
storing customer inspiration uploads in a private Google Drive folder,
subject to technical validation.

Do not use Apps Script as the primary order database.

D1 remains the structured source of truth for order state. Apps Script
is an integration/service layer.

The application must not expose Apps Script deployment secrets or allow
unauthenticated arbitrary use of its endpoints.

## 15.4 Data model

The database should use normalized records and stable identifiers.

At minimum, plan for the following entities/tables:

### Products

-   Product ID.
-   Slug.
-   Product category.
-   Name.
-   Description.
-   Availability.
-   Display metadata.

### Product options

-   Option ID.
-   Product ID.
-   Tier or quantity label.
-   Price.
-   Clothing count.
-   Accessory count or composition metadata.
-   Active state.

### Orders

-   Order ID.
-   Public order number.
-   Customer name.
-   Customer email.
-   Shipping details.
-   Product snapshot.
-   Option snapshot.
-   Style selection.
-   Style blend details.
-   Price snapshot.
-   Payment status.
-   Stripe identifiers.
-   Created/paid timestamp.
-   Fulfillment due timestamp.
-   Fulfillment stage.
-   Fulfilled timestamp.
-   Archive/deletion state.

### Questionnaire responses

-   Response ID.
-   Order ID.
-   Stage.
-   Structured answers.
-   Free-text answers.
-   Submission status.
-   Created/updated/submitted timestamps.

### Inspiration files

-   File record ID.
-   Order ID.
-   Questionnaire stage.
-   Outfit identifier where relevant.
-   Private Drive file identifier.
-   Original filename.
-   MIME type.
-   File size.
-   Upload timestamp.
-   Retention/deletion timestamp.
-   Upload status.

### Pinterest links

-   Link ID.
-   Order ID.
-   Outfit identifier where relevant.
-   URL.
-   Customer-provided label.
-   Created timestamp.

### Required order items

-   Item ID.
-   Order ID.
-   Item category.
-   Item type.
-   Size.
-   Preference/description.
-   Acquisition status.
-   Acquired timestamp.
-   Assignment status.
-   Notes.

### Private notes

-   Note ID.
-   Order ID.
-   Optional item ID.
-   Note text.
-   Created/updated timestamp.
-   Owner identity if supported.

### Email log

-   Email ID.
-   Order ID.
-   Message type.
-   Scheduled/sent timestamp.
-   Status.
-   Error information where appropriate.
-   Idempotency key.

### Audit events

-   Event ID.
-   Related entity.
-   Action.
-   Timestamp.
-   Relevant before/after state where appropriate.
-   Actor.

The implementation may refine table names and fields, but it must
preserve the underlying relationships and capabilities.

## 15.5 Extensible style model

**CONFIRMED:** The data model should support additional aesthetics
beyond Y2K, Goth, and Fairy without requiring a fundamental redesign of
the order system.

Do not hardcode every style-dependent behavior into separate unrelated
tables or duplicated application logic.

Use stable style identifiers and configurable style metadata where
practical.

The initial storefront still presents the three approved aesthetics.
Extensibility is an architectural capability, not permission to add new
aesthetics now.

## 15.6 Future quiz and doll architecture

**FUTURE / PHASE 2:** The public style quiz and doll/dress-up game are
not part of the initial build.

Do not: - Build placeholder quiz pages. - Build placeholder game
pages. - Generate quiz or doll assets as part of initial production. -
Add unnecessary game tables or quiz logic now. - Delay the storefront
because of these features.

Do: - Keep the frontend modular so these features can be added as
separate modules. - Keep the style identifiers reusable. - Avoid
coupling order logic to a fixed list of only three styles. - Allow
future optional associations between a customer/order and quiz
results. - Allow future optional associations between a customer and
saved doll/game data if that feature is approved. - Keep customer
identity and order access mechanisms capable of supporting future
features without creating traditional accounts prematurely.

The architecture should make Phase 2 additions straightforward, not
attempt to prebuild them.

## 15.7 Authentication and authorization

Admin access must be private and protected.

Customer questionnaire recovery must use secure, scoped access.

Requirements: - No public order-number-only access to private
information. - No public listing of customer orders. - No exposed Google
Drive file links. - No admin credentials in frontend bundles. - No
secrets committed to Git. - Rate-limit sensitive endpoints where
practical. - Validate all inputs server-side. - Use secure token storage
and expiry. - Protect admin routes at the API level, not only by hiding
the frontend. - Apply least-privilege access to Google Drive and Apps
Script.

Traditional customer accounts with usernames/passwords are not required
for the initial release.

## 15.8 Privacy and marketing

Marketing consent must be separate from order fulfillment and
questionnaire submission.

Do not automatically enroll a customer in marketing simply because they
provide an email address to place an order.

Any marketing signup must be clear, optional, and separately recorded.
Provide an unsubscribe mechanism and follow applicable email marketing
requirements.

Collect only information necessary for the order. Clearly explain: - Why
questionnaire answers are collected. - Who can see the answers. - How
inspiration images are used. - Where uploaded images are stored. - How
long images are retained. - How customers can request help or deletion
where applicable.

------------------------------------------------------------------------

# PART X --- ACCESSIBILITY, RESPONSIVENESS, AND QUALITY

# 16. Accessibility

The visual design can be expressive and highly stylized without
sacrificing basic usability.

Requirements: - Keyboard navigation. - Visible focus states. - Semantic
headings and controls. - Descriptive form labels. - Accessible
validation messages. - Sufficient contrast for essential text. - Alt
text for meaningful images. - Touch-friendly controls. - Reduced-motion
support. - Do not rely on color alone to convey order status. - Ensure
custom cursors do not make controls difficult to locate or operate. -
Provide a standard cursor fallback for accessibility and touch devices.

## 16.1 Responsive behavior

The storefront, questionnaires, checkout entry, and Admin Dashboard must
work on: - Desktop. - Laptop. - Tablet. - Mobile phones.

The three homepages may rearrange their visual compositions on mobile,
but must preserve their individual identities.

The Shop tab must be designed mobile-first.

## 16.2 Performance

Requirements: - Optimize hero and product imagery. - Lazy-load
below-the-fold imagery. - Avoid large blocking animations. - Avoid
loading assets for all three themes when only one is active, where
practical. - Keep scripts modular. - Prevent unnecessary database
polling. - Use efficient image dimensions and modern formats. - Ensure
the door entrance loads quickly.

## 16.3 Error handling

Every important workflow must have clear success, failure, and retry
states.

Examples: - Payment pending. - Payment failed. - Payment confirmed but
redirect failed. - Questionnaire saved. - Questionnaire submission
failed. - Image upload in progress. - Image upload failed. - Email
sending failed. - Admin update saved. - Admin update failed. - Customer
recovery verification failed.

An integration failure must not silently lose an order or questionnaire
response.

------------------------------------------------------------------------

# PART XI --- IMPLEMENTATION SEQUENCE

# 17. Build phases

The implementation should proceed in dependency order. Do not build
every visual and backend feature simultaneously.

## Phase 0 --- Project foundation

-   Establish the new standalone repository and folder structure.
-   Review existing approved visual assets and listing photos.
-   Set up local development.
-   Configure Cloudflare Pages/Workers/D1 development environment.
-   Establish environment variable handling.
-   Define product and order schemas.
-   Create implementation status tracking.
-   Document deployment and rollback process.

Do not modify an old production project as a shortcut.

## Phase 1 --- Core design system and entry experience

-   Recreate the three-door entrance.
-   Establish Y2K, Goth, and Fairy design systems.
-   Create three separate logos.
-   Create three separate homepage hero compositions.
-   Build theme-specific homepage layouts.
-   Implement theme switching and page-preserving behavior.
-   Implement the subtle return-to-doors control.
-   Test mobile and accessibility behavior.

The owner must be able to replace logo and hero image assets without
rewriting page structure.

## Phase 2 --- Store catalog and product pages

-   Build product data model.
-   Build Shop landing page.
-   Build three Style Bundle listings with tier selectors.
-   Build one Outfit Bundle listing with style selection and
    one/two/three outfit options.
-   Build three style-specific Accessory Bundle listings.
-   Build Coming Soon themed bundle section.
-   Add product detail pages.
-   Add clear Style Bundle versus Outfit Bundle explanations.
-   Add product imagery.
-   Verify all displayed prices and inclusions.

## Phase 3 --- Checkout and order records

-   Integrate Stripe Checkout.
-   Implement server-side product and price validation.
-   Implement verified webhook handling.
-   Create order records idempotently.
-   Store product/price snapshots.
-   Create secure questionnaire access.
-   Implement confirmation and cancellation states.
-   Test payment and webhook failure cases.

## Phase 4 --- Questionnaire Part 1 and Part 2

-   Build shared questionnaire fields.
-   Build product-specific conditional questions.
-   Build outfit-specific comfort and styling questions.
-   Build Part 1 confirmation-page flow.
-   Build Part 2 optional customization page.
-   Build preference ranking and optional sliders.
-   Build save-and-return behavior.
-   Build stage-aware recovery.
-   Build late submission warning.
-   Test partial and interrupted submissions.

## Phase 5 --- Photo uploads and Apps Script integrations

-   Configure private Google Drive storage.
-   Build authenticated Apps Script upload endpoint.
-   Build file validation and upload limits.
-   Support five images per Style Bundle.
-   Support five images per outfit for Outfit Bundles.
-   Add Pinterest URL fields.
-   Store private file identifiers in D1.
-   Display uploaded photos in the Admin Dashboard.
-   Implement 30-day post-fulfillment retention.
-   Test Apps Script quotas, payload size, and failures.

## Phase 6 --- Transactional email

-   Configure Google Apps Script sender.
-   Build order confirmation email.
-   Include order number and secure questionnaire recovery link.
-   Build day 5 and day 7 reminders.
-   Prevent duplicate reminders.
-   Build shipping notification.
-   Test sender identity, deliverability, and quota handling.

## Phase 7 --- Admin Dashboard

-   Build protected admin access.
-   Build overview and order list.
-   Build order detail page.
-   Display Part 1 and Part 2 answers.
-   Display Pinterest links and uploaded photos.
-   Build individual item records.
-   Build acquisition progress.
-   Build due-soon and overdue indicators.
-   Build manual fulfilled/archive workflow.
-   Build mobile-first Shop tab.
-   Build aggregated shopping needs.
-   Build grouped drill-down and order navigation.
-   Test item assignment and corrections.

## Phase 8 --- Policies, QA, and launch

-   Complete FAQ.
-   Complete privacy notice.
-   Complete terms and shipping/returns policy.
-   Review customer-facing product descriptions.
-   Verify prices and quantities.
-   Test all three themes.
-   Test mobile layouts.
-   Test checkout.
-   Test questionnaire recovery.
-   Test image access controls.
-   Test email reminders.
-   Test admin permissions.
-   Test fulfillment and archive behavior.
-   Verify no R2 or unapproved paid service has been introduced.
-   Deploy with a rollback plan.

## Phase 9 --- Phase 2 planning only

After the initial shop is stable, plan: - Public style-discovery quiz. -
Doll/dress-up game.

These are not initial-release deliverables.

------------------------------------------------------------------------

# PART XII --- ACCEPTANCE CRITERIA

# 18. Storefront acceptance tests

The initial build is not complete until:

-   The entry page displays three distinct doors.
-   Each door opens the correct theme homepage.
-   The three homepages have distinct compositions and hero imagery.
-   Each theme has its own logo treatment.
-   Each theme has its own typography, cursor, decorative language, and
    visual styling.
-   Switching theme on a non-homepage page preserves the page.
-   Switching theme from a homepage opens the equivalent homepage.
-   The return-to-doors function works.
-   Product and cart selections are not reset by theme changes.
-   Shop and FAQ content remain consistent across themes.
-   Product listings are data-driven and easy to update.

## 18.1 Catalog acceptance tests

-   Each Style Bundle aesthetic has one listing with four tier choices.
-   The prices and quantities match the approved table.
-   There is one Outfit Bundle listing, not three separate style
    listings.
-   Outfit Bundle supports one, two, and three outfits.
-   Outfit Bundle allows a primary style and blended style preferences.
-   Outfit Bundle descriptions explain complete coordinated looks.
-   Style Bundle descriptions explain collections of individual pieces.
-   Three style-specific Accessory Bundle listings exist.
-   Themed Bundles are visible but cannot be purchased while Coming
    Soon.
-   Product photography is presented as inspiration, not guaranteed
    inventory.

## 18.2 Checkout acceptance tests

-   Checkout uses Stripe.
-   Server validates prices.
-   Webhook signature is verified.
-   Duplicate webhook events do not create duplicate orders.
-   A cancelled checkout does not create a paid order.
-   A paid order exists even if the customer closes the confirmation
    page.
-   The order number is generated and included in confirmation email.
-   Secrets are not exposed.

## 18.3 Questionnaire acceptance tests

-   Part 1 appears after successful payment.
-   Part 1 contains the essential questions.
-   Outfit Bundle displays outfit-specific questions.
-   Part 2 is clearly optional.
-   Part 2 supports deeper customization and ranking.
-   Free-text answers are preserved.
-   Uploads are optional.
-   Style Bundle supports five uploads.
-   Outfit Bundle supports five uploads per outfit.
-   Pinterest links can be saved.
-   Customer can save and return.
-   Recovery returns the customer to the correct questionnaire stage.
-   Order number alone does not expose private data.
-   Late submissions show the disclaimer.
-   Late submissions preserve prior answers and do not automatically
    reset the fulfillment deadline.

## 18.4 Admin acceptance tests

-   Unauthorized users cannot access admin pages or API data.
-   Owner can see all orders.
-   Owner can open an order.
-   Owner can read questionnaire answers.
-   Owner can view uploaded images.
-   Owner can open Pinterest links.
-   Owner can see shipping information.
-   Owner can mark individual items obtained.
-   Item counts update accurately.
-   All obtained items make an order Ready to Ship.
-   Owner manually marks the order fulfilled.
-   Fulfilled orders enter the archive.
-   Archived orders can be manually deleted.
-   Uploaded images remain accessible until the 30-day retention period
    expires.
-   Shop tab aggregates needs across active orders.
-   Shop tab groups by aesthetic, category, and size.
-   Shop tab allows quick item acquisition updates.
-   Shop tab can open the associated order detail page and its images.
-   A sourced item cannot be assigned to two orders at once.

## 18.5 Deadline acceptance tests

-   Due date is 21 days after successful order placement.
-   Five days before due date, order displays Due Soon.
-   After due date, unfulfilled order displays Overdue.
-   Overdue remains visible until manual fulfillment.
-   Deadline status does not automatically mark an order shipped.
-   All deadline calculations use consistent timezone handling.

## 18.6 Email acceptance tests

-   Order confirmation sends after verified payment.
-   Confirmation includes order number and secure recovery link.
-   Day 5 reminder sends only when Part 1 remains incomplete.
-   Day 7 reminder sends only when Part 1 remains incomplete.
-   No day 3 reminder is sent.
-   Duplicate reminders are prevented.
-   Email failure does not erase order data.
-   Shipping email sends after manual fulfillment/shipping update.

------------------------------------------------------------------------

# PART XIII --- PROJECT RULES FOR ANTIGRAVITY

# 19. How the coding assistant must work

Antigravity should act as a careful product engineer, not as an
autonomous product manager who invents missing business decisions.

Before changing code: - Read this complete blueprint. - Read the Admin
Dashboard Specification. - Read the Asset Library Brief. - Inspect the
actual repository and current files. - Identify the current
implementation state. - Identify conflicts between existing code and
this specification. - Report destructive or migration-sensitive changes
before applying them.

During implementation: - Work in small, testable phases. - Preserve
existing working functionality unless a change is required. - Do not
rewrite unrelated systems. - Do not create duplicate product logic. -
Keep product data separate from presentation. - Keep theme design
systems separate but share core application services. - Use migrations
for schema changes. - Document environment variables by name only. -
Never print secrets. - Test before claiming completion. - Keep a clear
implementation status file. - Explain any feature that cannot be
implemented exactly as specified.

If a requirement is ambiguous: 1. Check this document and the related
specifications. 2. Check the most recent explicit owner instruction. 3.
Do not substitute an older requirement. 4. Make only small, reversible
implementation decisions where safe. 5. Ask the owner before changing
customer-facing policy, product promises, prices, or data retention.

## 19.1 Do not build beyond scope

Do not add: - The public style quiz in the initial release. - The
doll/dress-up game in the initial release. - Three-doll brand artwork. -
R2 storage. - Paid subscriptions. - Memberships. - Digital products. -
Customer wardrobe-photo conversion. - Public customer photo galleries. -
Traditional customer password accounts without approval. - Unapproved
paid integrations. - Automatic order fulfillment. - Automatic marketing
enrollment.

## 19.2 Definition of done

A feature is not complete because its page renders.

It is complete only when: - The intended workflow works. - Data persists
correctly. - Errors are handled. - Permissions are enforced. - Mobile
behavior is usable. - Relevant acceptance tests pass. - The
implementation status file is updated. - Any known limitations are
documented.

------------------------------------------------------------------------

# APPENDIX A --- APPROVED CATALOG SUMMARY

  -----------------------------------------------------------------------
  Product           Listing structure Options           Prices
  ----------------- ----------------- ----------------- -----------------
  Y2K Style Bundle  One               Mini / Small /    \$75 / \$95 /
                    style-specific    Medium / Large    \$175 / \$250
                    listing                             

  Goth Style Bundle One               Mini / Small /    \$75 / \$95 /
                    style-specific    Medium / Large    \$175 / \$250
                    listing                             

  Fairy Style       One               Mini / Small /    \$75 / \$95 /
  Bundle            style-specific    Medium / Large    \$175 / \$250
                    listing                             

  Outfit Bundle     One listing       1 / 2 / 3         \$100 / \$150 /
                                      outfits; choose   \$200
                                      style/blend       

  Y2K Accessory     One               1 / 3 / 5 / 10    \$12 / \$25 /
  Bundle            style-specific    items             \$40 / \$75
                    listing                             

  Goth Accessory    One               1 / 3 / 5 / 10    \$12 / \$25 /
  Bundle            style-specific    items             \$40 / \$75
                    listing                             

  Fairy Accessory   One               1 / 3 / 5 / 10    \$12 / \$25 /
  Bundle            style-specific    items             \$40 / \$75
                    listing                             

  Themed Bundles    Visible teaser    Coming Soon       Not purchasable
  -----------------------------------------------------------------------

Accessory bundle prices are working catalog values and must be checked
during final pre-launch review if not separately reconfirmed.

# APPENDIX B --- KEY OWNER-APPROVED RULES

1.  Four Style Bundle tiers remain available in each of the three style
    listings.
2.  Outfit Bundle is one listing with one, two, or three complete
    outfits.
3.  Outfit Bundles support a primary style and blended styles.
4.  Outfit Bundle customers can upload five images per outfit and
    provide Pinterest links.
5.  Style Bundle customers can upload five images per order.
6.  Indicating shoes are acceptable does not guarantee shoes will be
    included.
7.  Outfit accessories vary according to the outfit and may be one to
    three accessory pieces per outfit.
8.  Questionnaire Part 1 is presented after purchase on the confirmation
    page.
9.  Questionnaire Part 2 is optional and provides enhanced
    customization.
10. Customers can save and return to Part 2.
11. Recovery must return the customer to the correct questionnaire
    stage.
12. Day 5 and day 7 are the approved incomplete-questionnaire reminder
    days.
13. Customers may submit late with a warning that already-obtained items
    may not be changed.
14. The fulfillment window is 21 days from successful order placement.
15. Due Soon begins five days before the deadline.
16. Overdue remains highlighted until manual fulfillment.
17. Required items are tracked individually.
18. Orders display obtained item counts by category.
19. All items obtained changes the order to Ready to Ship.
20. The owner manually marks the order fulfilled/shipped.
21. Fulfilled orders enter an archive and can be manually deleted.
22. Uploaded images are retained for 30 days after fulfillment.
23. Uploaded images are private and visible through the Admin Dashboard.
24. Shop tab links to the relevant order detail page and uploaded
    images.
25. Admin is integrated into the same project but functionally
    separated.
26. The public quiz and doll game are Phase 2 only.
27. Future architecture should support additional aesthetics.
28. The three-doll concept is removed from the current brand direction.
29. Each aesthetic has its own logo and homepage hero.
30. Theme switching preserves the current non-homepage route.
31. The three-door entrance can be revisited through a subtle control.
32. No Cloudflare R2.

------------------------------------------------------------------------

**End of Master Project Blueprint**
