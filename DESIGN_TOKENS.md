# DESIGN_TOKENS.md

## Philosophy

Single source of truth for brand, spacing, motion, and component states. No hardcoded values outside tokens.

## Tokens (semantic)

```json
{
  "color": {
    "brand": { "primary": "#1E88E5", "accent": "#43A047" },
    "text": { "default": "#0C3C63", "muted": "#6B7280", "inverse": "#FFFFFF" },
    "bg": { "page": "#F8FAFC", "surface": "#FFFFFF" },
    "border": { "default": "#E5E7EB" },
    "state": { "success": "#43A047", "error": "#DC2626", "warning": "#F59E0B", "info": "#1E88E5" }
  },
  "typography": {
    "families": { "display": "Poppins", "ui": "Inter" },
    "scale": { "h1": "32/40/700", "h2": "24/32/600", "h3": "20/28/600", "h4": "18/26/600", "body": "16/24/400", "small": "14/20/400" }
  },
  "radius": { "button": 8, "input": 8, "card": 16, "modal": 16 },
  "spacing": [4,8,12,16,24,32,40],
  "shadow": {
    "card": "0 8 24 rgba(2,6,23,0.10)",
    "modal": "0 20 60 rgba(2,6,23,0.25)"
  },
  "icon": { "sizes": [16,20,24] },
  "motion": { "hover": "120ms", "base": "180ms", "enter": "240ms", "ease": "cubic-bezier(0.2,0.8,0.2,1)" }
}
```

## Components (states to honor)

- Nav: top bar (logo, search, avatar menu), breadcrumb
- Hero: title, subtitle, CTA, animated wave bg
- Card: metric, list, empty state
- Table: sortable, paginated, selectable
- Form: inputs, selects, checkboxes, date/OTP
- Modal: lead capture (blocking), confirmation, large form
- Toast: success/error/info (auto-dismiss 4s)
- Uploader: drag-drop, progress, retry
- Calendar: month/agenda, legends
- Invoice widget: status pills (Paid/Unpaid/Overdue)
- Chat widget: threads, composer, attachment

Accessibility: WCAG 2.1 AA (contrast, focus states, ARIA).