# Design system

HousingBridge adapts the U.S. Web Design System’s labeled form controls and visible keyboard focus. It uses HousingBridge branding and its own layout. [USWDS repository](https://github.com/uswds/uswds) · [Component patterns](https://designsystem.digital.gov/components/)

The homepage and rental directory use DM Serif Text for major headings and Public Sans for controls and body copy. The public palette uses `#25312C` ink, sage, amber, and paper. The header fits on one row with a Menu disclosure on smaller screens. The homepage state search shares one border, and the photo keeps its native proportions with the directory link below it. An amber strip calls out urgent shelter.

Shared elements include the brand, action links, cards, status labels, empty states and portal navigation. Use semantic links for navigation and buttons for actions. Pair status colors with readable text. Keyboard focus, device widths and contrast need formal review before deployment.

The homepage progressively enhances desktop wheel scrolling with Lenis and moves the framed photo with ScrollTrigger. Touch devices retain native scrolling and use CSS scroll timelines where supported. A small 3D house near the renter guide loads on capable desktops when it approaches the viewport and renders on demand. Reduced motion uses the static presentation. Sign-in and sign-up use the official light Google button asset in the HousingBridge account layout. [Google sign-in assets](https://developers.google.com/identity/branding-guidelines)
