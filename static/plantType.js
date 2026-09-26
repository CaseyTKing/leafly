import {
  TreeDeciduous,
  Shrub,
  Sprout,
  Flower,
  Flower2,
  LeafyGreen,
  Leaf,
  Grape,
  Wheat,
  Carrot,
  Cherry,
} from 'lucide-react-native';

// Colours double as the My Plants legend text and the tint behind each plant
// badge, so they need to stay legible on both the light frosted-glass panel
// and the dark aqua one — hence the brighter, more saturated set. Each type
// also carries a Lucide icon, drawn in the type's colour on the badge.
const TYPE_MAP = {
  tree: { icon: TreeDeciduous, color: '#43b064' },
  shrub: { icon: Shrub, color: '#4cc85f' },
  herb: { icon: Sprout, color: '#74d982' },
  flower: { icon: Flower2, color: '#ff53a8' },
  succulent: { icon: LeafyGreen, color: '#9fd251' },
  fern: { icon: Leaf, color: '#4dc274' },
  vine: { icon: Grape, color: '#c59b74' },
  grass: { icon: Wheat, color: '#ccce46' },
  vegetable: { icon: Carrot, color: '#4ecb60' },
  fruit: { icon: Cherry, color: '#f5487e' },
};

const DEFAULT_TYPE = { icon: Flower, color: '#8fa39c' };

export function getPlantTypeInfo(type) {
  if (!type) return DEFAULT_TYPE;
  const key = type.toLowerCase().trim();
  return TYPE_MAP[key] ?? DEFAULT_TYPE;
}

export function getAllPlantTypes() {
  return Object.entries(TYPE_MAP).map(([key, value]) => ({
    label: key.charAt(0).toUpperCase() + key.slice(1),
    ...value,
  }));
}
