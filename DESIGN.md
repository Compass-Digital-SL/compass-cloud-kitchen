# GHOSTLADLE design notes

Batch 5 page for the delivery-only cloud kitchen sample. Built to look nothing like the
restaurant (Temper & Tide), cafe (Cherry & Crema), grocery (LISTFUL) or catering pages.

- **Fonts:** Rubik Mono One (display) + Golos Text (body). Neither is used on another Compass page.
- **Colours:** electric purple ground `#5B2EFF`, night city `#160854`, white text, ice cyan accent `#3DE8FF`.
  The brief suggested hot yellow `#FFE14D`, but LISTFUL (grocery) already uses that exact yellow, so the
  route/hatch colour became cyan (different from diving's cyan-green and dental's electric blue).
- **Story:** one sample late order, 21:47 to 22:19, told as lock-screen notifications that stack top-right
  while a chase camera moves over a procedural 3D night city: the customer's lit window, the ghost
  kitchen's cyan pickup hatch, the sealed bag on the shelf, the scooter riding the glowing route, the door.
  At every stop the photo opens as a circle from that exact 3D point and the camera keeps zooming in.
- **Nav:** a live-order tracker sheet (bottom-right; full-width bottom sheet on phones) with five
  segments that fill as you scroll, a running clock and minutes-since-order. Segments are links.
- **Gallery:** CSS 3D "box tower" of six takeaway boxes; each front face is a dish photo. Twists with
  scroll, turns with drag, tap opens the photo.
- **Form:** a phone mockup running a four-screen app (Menu, Drop-off, You, Send). The last screen shows
  the message as a chat bubble and opens WhatsApp or email. No prices, no payment, nothing confirmed.
- **Fallbacks:** no WebGL, reduced motion or no JS → stacked chapters with their photos and all text.
