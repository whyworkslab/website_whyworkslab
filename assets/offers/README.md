# Offers and updates posters

Add portrait marketing posters to this folder and the homepage will discover them automatically.

## File names

Use sequential names from `offer-01` through `offer-12` with one of these formats:

- `offer-01.webp` (preferred for the smallest download)
- `offer-01.jpg`
- `offer-01.jpeg`
- `offer-01.png`

The first three numbers replace specific cards in the scrolling row:

- `offer-01` replaces the Free Seminars card.
- `offer-02` replaces the Workshops card.
- `offer-03` replaces the Opportunities card.

Leave a number empty to keep its default card. Files `offer-04` through `offer-12` add more cards after the first three. Numbers may be skipped, and no HTML or JavaScript change is required.

Use a single lowercase file extension. In Windows File Explorer, turn on **View → Show → File name extensions** to see the full name and avoid names like `offer-01.jpg.jpeg`.

For accessibility, you can add an optional matching text file such as `offer-01.txt`. Put one short sentence inside it describing the offer, date and important details. The website uses that sentence as the poster's screen-reader description.

## Poster size

- Recommended: **1200 x 1800 pixels**
- Aspect ratio: **2:3 portrait** (the same proportion as 12 x 18)
- Keep important text away from the outer 60 pixels so it remains readable on small screens.

When an offer expires, remove its image or replace it with the next current poster. If more than one file exists for the same number, the website uses WebP first, then `.jpg`, `.jpeg`, and `.png`.
