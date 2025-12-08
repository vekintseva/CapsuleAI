# AI Fashion Stylist Design Guidelines

## Design Approach

**Reference-Based Approach**: Fashion & Lifestyle Apps
Drawing inspiration from Pinterest's visual discovery, Vogue's editorial elegance, and modern fashion e-commerce platforms. The design emphasizes visual storytelling, magazine-quality presentation, and effortless browsing of fashion content.

**Core Principle**: Editorial luxury meets digital utility - every screen should feel like flipping through a premium fashion magazine while maintaining modern app functionality.

## Typography

**Font System**:
- Headlines: Playfair Display (serif) - 700 weight for dramatic editorial impact
- Subheadings: Montserrat - 600 weight, uppercase with generous letter-spacing (tracking: 0.1em)
- Body Text: Inter - 400/500 weights for optimal readability
- Labels/Captions: Inter - 500 weight, 12-14px, subtle uppercase for category tags

**Hierarchy**:
- Hero/Page Titles: 48-64px (Playfair Display)
- Section Headers: 32-40px (Playfair Display)
- Card Titles: 20-24px (Montserrat)
- Body: 16px (Inter)
- Small text/tags: 12-14px (Inter)

## Layout System

**Spacing Primitives**: Use Tailwind units of 2, 4, 6, 8, 12, 16, 20, 24
- Micro spacing (within components): p-2, gap-2
- Standard component padding: p-4, p-6
- Section spacing: py-12, py-16, py-20
- Grid gaps: gap-4, gap-6, gap-8

**Grid System**:
- Wardrobe Gallery: 3-4 column masonry grid (lg:grid-cols-4 md:grid-cols-3 sm:grid-cols-2)
- Outfit Combinations: 2-3 column grid
- Mobile: Always single column for content, 2 columns for image galleries

**Container Strategy**:
- Main content: max-w-7xl with px-4 padding
- Chat messages: max-w-3xl for optimal reading
- Full-width galleries with inner constraints

## Component Library

### Navigation
- Top navigation bar with logo, main sections, profile
- Sticky position with subtle shadow on scroll
- Magazine-style section tabs with serif typography

### Chat Interface
- Full-height split layout: sidebar (conversations list) + main chat area
- Messages in card-style bubbles with subtle shadows
- AI responses with elegant spacing and image thumbnails
- Input area with image upload dropzone prominently displayed
- Suggested prompts as pill-shaped buttons

### Wardrobe Components
- **Item Cards**: Large square/portrait images with overlay information
  - Hover: Scale transform (1.02) with shadow elevation
  - Category tag positioned absolute top-left
  - Action buttons (edit/delete) on hover overlay
  
- **Masonry Grid Gallery**: Pinterest-style irregular heights
  - Lazy loading for performance
  - Filter bar with category pills at top
  - Search bar with icon

### "Stop-Purchase" Feature
- Two-column comparison layout
- Left: New item analysis with large image
- Right: Similar items from wardrobe (scrollable grid)
- Similarity percentage badges
- Styling suggestion cards below

### Capsule Wardrobe Builder
- Visual flow: full wardrobe → selected items → final capsule
- Drag-and-drop interface with visual feedback
- Selected items appear in dedicated panel with count indicator
- AI reasoning displayed in editorial text blocks

### Outfit Generator
- Carousel/slider of complete outfits
- Each outfit: Vertical stack of item images (shoes → pants → top → accessories)
- "Save Outfit" and "Recreate" buttons
- Occasion tags and season indicators

### Celebrity Reference Library
- Magazine cover-style cards for each celebrity
- Grid layout (3 columns desktop, 2 tablet, 1 mobile)
- Large portrait images with name overlay
- Click reveals: signature pieces, color palette, style keywords

### Upload Components
- Large drag-and-drop zones with dashed borders
- Camera icon with "Add to Wardrobe" text
- Multi-file upload with preview thumbnails
- Processing states with elegant loading animations

### Forms & Inputs
- Generous padding (py-3 px-4)
- Rounded corners (rounded-lg)
- Focus states with ring offset
- Labels with magazine-style typography (Montserrat uppercase)

## Images

### Hero Section
- No traditional hero - app opens directly to functional interface
- Dashboard view features welcome card with lifestyle fashion photography as background

### Throughout Application
**Wardrobe Items**: User-uploaded clothing photos - clean, well-lit product-style shots
**Outfit Previews**: Composite images showing styled combinations
**Celebrity References**: Editorial-quality portraits and street style photography
**Empty States**: Elegant illustrations of hangers, closets, or fashion sketches
**Chat Backgrounds**: Subtle texture or very light pattern, not distracting

**Image Treatment**:
- Aspect ratios: 3:4 for clothing items, 1:1 for grid consistency options
- Border radius: rounded-lg (8px) for cards
- Shadows: subtle elevation for depth
- Loading states: skeleton screens matching final layout

## Animations

**Minimal & Purposeful**:
- Card hover: transform scale(1.02) with transition-transform duration-200
- Page transitions: fade-in with duration-300
- Image loading: fade-in when loaded
- No scroll-triggered animations
- Button interactions: native browser states only (as specified)

## Visual Identity Notes

While color specifications are defined separately, the design maintains:
- High contrast between text and backgrounds
- Generous whitespace reflecting magazine layouts
- Hierarchical emphasis through size and weight, not color
- Sophisticated, editorial aesthetic throughout
- Clean, uncluttered interfaces that let fashion imagery shine