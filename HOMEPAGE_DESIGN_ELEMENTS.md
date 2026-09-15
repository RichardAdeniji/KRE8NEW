# KRE8 Homepage Design Elements Document

## Overview
The KRE8 homepage is designed as a premium marketplace for creative jobs in Nigeria, featuring a modern, clean aesthetic with a focus on visual hierarchy and user engagement.

## Color Palette
- **Primary Green**: `var(--color-leaf)` - Used for CTAs, highlights, and accent elements
- **Primary Green Bright**: `var(--color-leaf-bright)` - Hover state for primary buttons
- **Ink/Text**: `var(--color-ink)` - Main text color
- **Muted**: `var(--color-muted)` - Secondary text and descriptions
- **Paper/Background**: `var(--color-paper)` - Page background
- **Line/Borders**: `var(--color-line)` - Borders and dividers

## Typography
- **Headline Font**: 'Bricolage Grotesque', 'Figtree', sans-serif
- **Body Font**: System sans-serif
- **Font Weights**: 400 (regular), 500 (medium), 600 (semibold), 700 (bold), 800 (extra bold)
- **Letter Spacing**: -0.02em for headlines, 0.05em for kickers

## Layout Structure

### Container
- **Max Width**: 1200px
- **Padding**: 0 1.5rem
- **Margin**: 0 auto (centered)

### Hero Section
- **Padding**: 2rem 0 4rem
- **Grid Layout**: 2-column (1fr 1.25fr) on desktop, single column on mobile
- **Gap**: 3rem between columns

## Hero Section Elements

### Left Column
1. **Kicker Element**
   - Green horizontal rule (32px × 2px)
   - Uppercase text: "Looking for a Job?"
   - Font size: 0.9rem, weight: 600
   - Color: Primary green
   - Letter spacing: 0.05em

2. **Headline**
   - Text: "Become Visible."
   - Font size: 3.5rem (2.5rem mobile)
   - Weight: 800
   - Line height: 1.1
   - Color: Ink with green highlight on "Visible"
   - Highlight size: 1.2em

3. **Description**
   - Text: "Nigeria's premium marketplace for creative jobs. Find freelance gigs, and showcase your portfolio to top companies."
   - Font size: 1.1rem
   - Line height: 1.7
   - Color: Muted
   - Max width: 500px

4. **CTA Buttons**
   - Primary button: "Find Work" with arrow icon
   - Secondary button: "Hire Creatives"
   - Padding: 0.875rem 1.75rem
   - Border radius: 999px (pill shape)
   - Gap between buttons: 0rem (stacked on mobile)

5. **Stats**
   - Display: "100+ Users · 1k+ Jobs · 5+ Companies"
   - Font size: 0.95rem
   - Weight: 500
   - Color: Muted
   - Separator: Middle dot

### Right Column
1. **Video Carousel**
   - Aspect ratio: 16:9
   - Border radius: 16px
   - Shadow: 0 4px 20px rgba(14, 23, 18, 0.1)
   - Auto-play, muted, loop
   - Sticky positioning on desktop (top: 6rem)
   - Multiple videos with carousel navigation
   - Smooth fade transitions between videos (0.5s ease)

   **Carousel Controls**:
   - Previous/Next buttons positioned on left/right sides
   - Circular buttons (40px × 40px) with semi-transparent white background
   - Hover effect: solid white background with shadow
   - Chevron icons for navigation

   **Carousel Indicators**:
   - Dot indicators at bottom center
   - Active indicator: elongated bar (24px × 8px)
   - Inactive indicators: circular dots (8px × 8px)
   - Clickable to jump to specific video

2. **Category Chips**
   - Categories: Design, Development, Marketing, Video Editing, Photography
   - Style: Pill-shaped chips
   - Background: Light green (rgba(31, 138, 76, 0.08))
   - Color: Green
   - Padding: 0.5rem 1rem
   - Border radius: 999px
   - Hover: Full green background with white text

## Features Section

### Header
- **Title**: "Everything you need to thrive"
- Font size: 2.5rem (2rem mobile)
- Weight: 800
- Color: Ink

- **Subtitle**: Descriptive text about platform benefits
- Font size: 1.1rem
- Line height: 1.6
- Color: Muted
- Max width: 600px, centered

### Features Grid
- **Layout**: 3-column grid (responsive: 2-column tablet, 1-column mobile)
- **Gap**: 2rem
- **Card Padding**: 2rem
- **Border radius**: 16px

### Feature Cards
1. **The Marketplace** - Grid icon
2. **World Class Jobs** - Credit card icon
3. **Freelancer Opportunities** - Rocket icon
4. **Portfolio Showcase** - Folder icon
5. **Quick Applications** - Lightning icon
6. **Collaborative Projects** - Link icon

**Card Styling**:
- Background: White
- Border: 1px solid line color
- Icon color: Primary green
- Hover effect: Lift (translateY -4px), shadow, green border

## Testimonials Section

### Header
- **Title**: "Loved by freelancers"
- **Subtitle**: "See what creators are saying about their experience on KRE8"

### Testimonials Grid
- Layout: 3-column grid (responsive)
- Cards with avatar initials, quote, name, and role

### Sample Testimonials
1. **Richard Adeniji** - CEO, KRE8
2. **Tunde Adebayo** - Freelance Developer
3. **Chioma Obi** - UI/UX Designer

## CTA Section

### CTA Card
- **Title**: "Ready to start job hunting?"
- **Description**: "Join thousands of Nigerian creators who are already finding work and building their careers on KRE8."
- **Buttons**: Sign Up (primary), Login (secondary)

## Button Styles

### Primary Button
- Background: Primary green
- Color: White
- Border: None
- Hover: Brighter green, lift effect, shadow
- Border radius: 999px

### Secondary Button
- Background: Transparent
- Color: Ink
- Border: 2px solid line color
- Hover: Darker border, light background

## Responsive Breakpoints
- **Desktop**: > 900px
- **Tablet**: 640px - 900px
- **Mobile**: < 640px

## Interactive Elements
- **Hover States**: All interactive elements have smooth transitions (0.2s - 0.3s)
- **Transform Effects**: Subtle lifts and color changes
- **Shadows**: Increased on hover for depth

## Accessibility
- ARIA labels on interactive elements
- Semantic HTML structure
- Keyboard navigation support
- Proper color contrast ratios

## Animation Timing
- Button transitions: 0.2s ease
- Card hover effects: 0.3s ease
- Smooth cubic-bezier curves for natural movement