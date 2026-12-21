---
title: "{{TITLE}}"
subtitle: "One line that captures the trip"
description: "One or two sentences used on cards, in Google and when the link is shared."
date: {{DATE}}            # trip start date (YYYY-MM-DD)
endDate: {{DATE}}         # trip end date; remove for a one-day visit
# visits:                 # only if you came back to the same place later (e.g. Tokyo twice); keep date/endDate as first start / last end
#   - { from: 2026-10-11, to: 2026-10-14 }
#   - { from: 2026-10-22, to: 2026-10-24 }
cover: ./cover.jpg        # any photo in this folder (the generated placeholder is fine until you have one)
coverAlt: "Describe the cover photo for screen readers"
region: State or prefecture   # e.g. Rajasthan, Kyoto: shown on cards and counted in the stats
comingSoon: false         # true = page shows "story on its way" until you write it (delete the line when done)
draft: true               # set to false to publish
featured: false           # true = appears in the home-page hero slideshow

# One entry per country. code = 2-letter ISO code (JP, IT, IN, ...) used for the flag.
countries:
  - { name: Country, code: IN }

# Ordered stops, drawn as the route on the map. Get lat/lng by right-clicking a place in Google Maps.
route:
  - { name: First stop, lat: 28.6139, lng: 77.209, note: "Optional short note" }
  - { name: Second stop, lat: 27.1751, lng: 78.0421 }

tags: [city, food]        # lower-case, used for filtering on /journal

# --- Trip at a glance (all optional) ---
rating: 4.5               # 1-5, your overall verdict
budget: "≈ ₹50,000 per person"
bestTime: "October to March"
travelStyle: "Slow travel"
transport: [Train, Walking]

highlights:
  - "The moment you will remember forever"
  - "Another favourite"

tips:
  - "A practical tip for the next traveller"

# --- Where you slept (optional). type: hotel | hostel | guesthouse | apartment | resort | camping | homestay | other
stays:
  - name: Name of the place
    place: Neighbourhood, City
    type: hotel
    nights: 2
    rating: 4
    price: "₹4,500 / night"
    note: "What was good, what was not."
    # link: https://example.com
    # image: ./stay-photo.jpg

# --- Things you did / ate (optional). type: sight | food | hike | beach | museum | market | nightlife | viewpoint | activity | other
places:
  - { name: Place name, type: sight, day: "Day 1", rating: 5, note: "Why it was worth it." }

# --- Photo gallery (optional). Put the files next to this index.md ---
gallery:
  - { src: ./cover.jpg, alt: "What is in the photo", caption: "A caption shown in the lightbox" }
---

Start your diary entry here. Write it the way you would tell a friend.

## Day 1: Arrival

Use normal Markdown: **bold**, *italic*, lists, links and quotes.

> A line you want to stand out.

Add a photo inside the story (the quoted text becomes the caption, click to enlarge):

![Describe the photo](./cover.jpg "Caption goes here")

## Day 2: Wandering

Keep writing. Every `##` heading shows up in the sidebar table of contents.
