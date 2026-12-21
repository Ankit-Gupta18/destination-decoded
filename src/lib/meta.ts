/** Display metadata for the `type` fields used in post front matter. */

export const STAY_TYPES: Record<string, { label: string; icon: string }> = {
  hotel: { label: 'Hotel', icon: 'building-2' },
  hostel: { label: 'Hostel', icon: 'bed-double' },
  guesthouse: { label: 'Guesthouse', icon: 'house' },
  apartment: { label: 'Apartment', icon: 'building' },
  resort: { label: 'Resort', icon: 'tree-palm' },
  camping: { label: 'Camping', icon: 'tent' },
  homestay: { label: 'Homestay', icon: 'heart' },
  other: { label: 'Stay', icon: 'bed' },
};

export const PLACE_TYPES: Record<string, { label: string; icon: string }> = {
  sight: { label: 'Sights', icon: 'landmark' },
  food: { label: 'Food & drink', icon: 'utensils' },
  hike: { label: 'Hikes & walks', icon: 'footprints' },
  beach: { label: 'Beaches', icon: 'waves' },
  museum: { label: 'Museums', icon: 'frame' },
  market: { label: 'Markets', icon: 'shopping-basket' },
  nightlife: { label: 'Nightlife', icon: 'wine' },
  viewpoint: { label: 'Viewpoints', icon: 'binoculars' },
  activity: { label: 'Activities', icon: 'sparkles' },
  other: { label: 'Other', icon: 'map-pin' },
};
