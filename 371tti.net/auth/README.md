# Auth UI design preview

This folder contains static HTML copies for visual design work. It is separate from the Auth application and does not render its MiniJinja templates.

- Open `index.html` to browse the sample screens.
- The pages reuse all three optimized Liner CSS files from `../../css/optimized/` and a local snapshot of the Auth-specific `auth.css`.
- On narrow screens, public forms/content open first and the brand panel is optional to the right; signed-in content opens first and the navigation panel is to the right. Swipe horizontally between scroll-snapped panels, or use the visible links. Each panel scrolls vertically on its own; reduced-motion settings disable smooth horizontal scrolling.
- `profile.html` previews the Auth profile editor, default values, and sparse per-application overrides; `consent.html` previews per-scope and per-claim consent, essential-request badges, inline profile edits, and checked-claim values in Shared information. The summary switches between account values and open app-specific values and includes a sample avatar preview.
- `connected-apps.html` previews the user's connected application list; `admin-apps.html` previews administrator RP registration and management.
- The favicon files are copied from the Auth app so the preview has the same identity.
- Forms and buttons are visual samples only. They do not submit data or connect to Auth.
- These files do not update automatically when Auth templates change; refresh the copies deliberately when the app UI is revised.
