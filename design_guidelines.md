# GeoMetrics Design Guidelines

## Brand Identity

**Purpose**: A sophisticated data exploration tool for visualizing global economic indicators through an immersive 3D globe interface.

**Aesthetic Direction**: Editorial/Data-Driven with Dark Sophistication
- Inspired by Google Earth's immersive dark UI that recedes to spotlight the globe
- Typography-first data presentation with clear hierarchies
- Subtle, purposeful color use for data categories
- Smooth, cinematic transitions that feel fluid and responsive

**Memorable Element**: The seamless pinch-zoom-rotate globe interaction with floating data overlays that appear contextually as you explore countries.

## Navigation Architecture

**Root Navigation**: Tab Bar (3 tabs)

**Screens**:
1. **Globe** (Tab 1) - Interactive 3D globe with country selection
2. **Data Explorer** (Tab 2) - Sortable list/table view of all countries
3. **Profile** (Tab 3) - User preferences and app settings

**Stack Screens**:
- Country Detail (pushed from Globe or Data tabs)
- Settings (pushed from Profile)

## Screen-by-Screen Specifications

### Globe Screen
- **Purpose**: Primary exploration interface - spin, zoom, tap countries to view economic data
- **Layout**:
  - Header: Transparent with search icon (right) to filter countries
  - Main: Full-screen 3D globe (React Native WebGL or Three.js)
  - Floating: Bottom sheet with selected country data (slides up when country tapped)
  - Safe area: top inset = headerHeight + Spacing.xl
- **Components**: 3D globe, search overlay, data bottom sheet
- **Empty State**: Show subtle hint overlay "Tap any country to explore its economy" on first launch

### Data Explorer Screen
- **Purpose**: Browse all countries in a sortable list with key metrics
- **Layout**:
  - Header: Default with "Data Explorer" title, sort icon (right)
  - Main: Scrollable FlatList of country cards
  - Safe area: bottom inset = tabBarHeight + Spacing.xl
- **Components**: Search bar (sticky under header), country cards showing flag, name, GDP, per capita income
- **Empty State**: "No countries match your search" with globe illustration

### Country Detail Screen
- **Purpose**: Deep dive into a country's economic indicators
- **Layout**:
  - Header: Default with country name, bookmark icon (right)
  - Main: Scrollable view with data sections
  - Safe area: bottom inset = insets.bottom + Spacing.xl
- **Components**: Hero section with flag and key stats, bar charts for historical trends, comparison cards

### Profile Screen
- **Purpose**: User customization and app preferences
- **Layout**:
  - Header: Default with "Profile" title, settings icon (right)
  - Main: Scrollable sections
  - Safe area: bottom inset = tabBarHeight + Spacing.xl
- **Components**: Avatar picker, display name field, theme toggle (Dark/Light), data source info, about section

## Color Palette

**Dark Theme (Default)**:
- Primary: #1E88E5 (Data Blue - for GDP indicators)
- Secondary: #43A047 (Growth Green - for per capita growth)
- Background: #0A0E14 (Deep Space)
- Surface: #1A1F29 (Card/Sheet)
- Surface Variant: #252C38 (Hover states)
- Text Primary: #E8EAF0
- Text Secondary: #9BA3B4
- Border: #2D3542

**Light Theme**:
- Primary: #1565C0
- Secondary: #2E7D32
- Background: #F5F7FA
- Surface: #FFFFFF
- Text Primary: #0F1419
- Text Secondary: #5C6370

**Semantic**:
- Error: #E53935
- Warning: #FB8C00
- Success: #43A047

## Typography

**Font**: System fonts with proper weight hierarchy
- **Display**: SF Pro Display Bold, 32sp (country names on detail)
- **Title Large**: SF Pro Bold, 24sp (screen headers)
- **Title**: SF Pro Semibold, 20sp (card headers)
- **Body**: SF Pro Regular, 16sp (main content)
- **Label**: SF Pro Medium, 14sp (data labels)
- **Caption**: SF Pro Regular, 12sp (metadata)

**Data Typography**: Use tabular figures for aligned numbers. Large economic figures (GDP) should be Display weight.

## Visual Design

- Globe uses smooth Mercator projection with subtle country borders in #2D3542
- Selected countries highlight in Primary color with 60% opacity fill
- Data overlays use glassmorphism: Surface color at 85% opacity with 12px blur
- Tab bar icons: Feather icons (globe, bar-chart-2, user)
- All touchable elements have 0.6 opacity press state
- Floating bottom sheet uses subtle drop shadow:
  - shadowOffset: {width: 0, height: -4}
  - shadowOpacity: 0.15
  - shadowRadius: 12

## Assets to Generate

1. **icon.png** - Globe with data grid lines in Primary blue on Deep Space background. Used: Device home screen
2. **splash-icon.png** - Simplified globe silhouette. Used: App launch screen
3. **empty-data.png** - Minimalist illustration of a magnifying glass over a world map in muted blue tones. Used: Data Explorer screen when search returns no results
4. **welcome-globe.png** - Stylized 3D-ish globe with subtle glow. Used: First launch hint overlay on Globe screen
5. **default-avatar.png** - Abstract geometric pattern in Primary/Secondary colors. Used: Profile screen default avatar

**Asset Style**: Geometric, clean line art with gradients matching the color palette. Should feel technical and data-focused, not playful.