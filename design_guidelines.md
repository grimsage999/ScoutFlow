# Design Guidelines: Influencer Automation Platform

## Design Approach & Philosophy

**Selected Approach:** Design System (Linear/Vercel-inspired) - Clean, data-focused enterprise SaaS
**Rationale:** Information-dense analytics platform requiring clarity, hierarchy, and efficiency. Users need to process complex data quickly and make strategic decisions.

**Core Design Principles:**
1. **Data Clarity First** - Every metric must be instantly scannable
2. **Hierarchy Through Contrast** - Use size, weight, and color strategically to guide attention
3. **Purposeful Color** - Color communicates meaning (tier ranking, status, alerts), not decoration
4. **Breathing Room** - Generous spacing around dense data prevents cognitive overload
5. **Progressive Disclosure** - Show essential info first, reveal complexity on demand

---

## Visual System

### Color Palette

**Functional Colors (Dark Mode Primary):**
- Primary Blue: `217 91% 60%` - Actions, links, A-tier highlights
- Success Green: `142 71% 45%` - Positive metrics, success states, B-tier
- Warning Yellow: `38 92% 50%` - Moderate alerts, C-tier
- Danger Red: `0 84% 60%` - Critical alerts, red flags, D-tier
- Purple (S-Tier): `271 81% 56%` - Premium/top-tier indicators

**Tier System Colors:**
- S-Tier: `271 81% 56%` (Vibrant Purple) - Elite creators
- A-Tier: `217 91% 60%` (Blue) - High-value targets
- B-Tier: `142 71% 45%` (Green) - Solid prospects
- C-Tier: `38 92% 50%` (Yellow) - Moderate potential
- D-Tier: `0 84% 60%` (Red) - Low priority/risky

**Neutral Palette (Dark Mode):**
- Background: `222 47% 11%` - Main app background
- Surface: `217 33% 17%` - Cards, panels, elevated surfaces
- Border: `217 20% 30%` - Subtle dividers
- Text Primary: `210 40% 98%` - Headings, key content
- Text Secondary: `217 20% 70%` - Body text, descriptions
- Text Muted: `217 10% 50%` - Captions, metadata

### Typography

**Font System:**
- Primary: Inter (UI, body text, data)
- Mono: JetBrains Mono (metrics, numbers, scores)

**Type Scale:**
- Hero: `text-4xl font-bold` - Page titles
- Section: `text-2xl font-semibold` - Major sections
- Subsection: `text-lg font-medium` - Card headers
- Body: `text-base` - Standard content
- Caption: `text-sm text-muted-foreground` - Metadata
- Numbers: `font-mono font-semibold` - All metrics/stats

### Layout System

**Spacing Primitives:** Use Tailwind units `4, 6, 8, 12, 16` exclusively
- Card padding: `p-6`
- Section gaps: `gap-6` or `gap-8`
- Page margins: `p-8` desktop, `p-4` mobile
- Component spacing: `space-y-4` or `space-y-6`

**Grid System:**
- Dashboard: `grid-cols-1 lg:grid-cols-2 xl:grid-cols-3` for stat cards
- Tables: Full-width with responsive horizontal scroll
- Charts: `lg:grid-cols-2` for side-by-side analytics
- Creator cards: `grid-cols-1 md:grid-cols-2 lg:grid-cols-3`

---

## Component Library

### Data Display Components

**Stat Cards:**
- Large mono number at top (`text-3xl font-mono`)
- Label below in muted text
- Trend indicator (arrow + percentage) in corner
- Subtle background gradient for tier-based cards
- Hover: Slight elevation with `hover:shadow-lg` transition

**Tables:**
- Sticky header with `bg-surface` backdrop blur
- Alternating row backgrounds (`even:bg-surface/50`)
- Hover row highlight (`hover:bg-surface`)
- Inline badges for status/tier in cells
- Sort indicators in headers
- Actions menu (kebab icon) in last column

**Charts (Recharts):**
- Minimal axes with muted labels
- Tier colors for categorical data
- Tooltips with dark background + border
- Gradient fills for area charts (primary color to transparent)
- Legend below chart, horizontal layout

### Action Components

**Buttons:**
- Primary: Solid blue with subtle glow on hover
- Secondary: Outline with border
- Ghost: No background, text color only
- Over images: Backdrop blur `backdrop-blur-md bg-background/20 border`

**Forms:**
- Dark input backgrounds (`bg-surface`)
- Focused state: Blue border + subtle glow
- Multi-tag input for keywords (pill-shaped tags with remove icon)
- Sliders for ranges with tier color fills
- Dropdown menus with search for long lists

### Navigation

**Sidebar:**
- Dark background (`bg-background`)
- Active state: Subtle blue accent border-left + background
- Icon + label layout
- Collapsible on mobile (sheet overlay)
- Sticky position with sections (Main, Analytics, Settings)

---

## Page-Specific Patterns

### Dashboard
- 4 hero stat cards at top (grid)
- Two-column layout below: Recent activity (left) + Quick insights (right)
- Charts section: Tier distribution (donut) + Outreach funnel (bar)
- Floating action button (bottom-right) for "New Search"

### Search & Discovery
- Prominent centered search form (max-w-3xl)
- Advanced filters in expandable accordion
- Search history table below form
- Quick filter chips above history (preset templates)

### Search Results
- Status banner at top (processing/complete with refresh)
- Filter sidebar (left, collapsible on mobile)
- Creator grid/table (main content area)
- Bulk action toolbar when items selected (floating bottom)

### Creator Profile
- Hero section: Avatar (large, left) + Stats row + Actions (right)
- Tabbed content: Overview (scores breakdown) | Content | Analytics | Notes
- Score breakdown: Expandable cards with progress bars (tier-colored)
- Performance charts: Line charts for trends over time
- Red flag alerts: Prominent danger-colored banner if issues detected

### Campaign Management
- Kanban board: 4 columns (Identified → Contacted → Responded → Signed)
- Draggable creator cards between columns
- Card content: Avatar, name, platform, key metric, tier badge
- Column headers: Count + Add button
- Smooth drag animations

### Offer Calculator
- Two-panel layout: Inputs (left, sticky) | Results (right, scrollable)
- Input form: Creator selection + Budget sliders + Model toggle (CPV/CPM)
- Results: 3 scenario cards (Conservative/Realistic/Optimistic)
- Each scenario: Large ROI number + breakdown table + projection chart

---

## Interaction Patterns

**Loading States:**
- Skeleton screens matching final layout (pulse animation)
- Spinner for inline actions
- Progress bar for long operations (search processing)

**Animations:**
- Micro-interactions only: Hover states, button clicks, drawer slides
- Smooth transitions: `transition-all duration-200`
- Page transitions: Fade in content `animate-in fade-in duration-300`

**Error States:**
- Inline validation: Red border + error text below field
- Toast notifications: Bottom-right, auto-dismiss
- Empty states: Centered icon + message + CTA button

---

## Responsive Strategy

**Breakpoints:**
- Mobile: Single column, hamburger menu, stacked cards
- Tablet (md): Two-column grids, visible sidebar
- Desktop (lg): Three-column grids, full sidebar, side-by-side layouts
- Wide (xl): Four-column grids for creator cards

**Mobile-First Considerations:**
- Tables become card lists on mobile
- Charts simplify (fewer data points)
- Filters move to bottom sheet
- Sticky CTAs for key actions

---

## Images & Media

**Platform Integration:**
- Creator avatars: Circular, bordered, fallback to platform icon
- Platform icons: Use official brand assets (YouTube red, Twitch purple)
- Charts: SVG-based for crisp rendering at any size
- No decorative images - function over form

This platform prioritizes **data density, scanning efficiency, and actionable insights** over visual flourish. Every design decision serves the user's goal: identify high-value creators and manage campaigns with precision.