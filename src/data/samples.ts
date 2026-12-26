export interface SampleAsset {
  id: string;
  name: string;
  url: string;
  recommendedTolerance: number;
  recommendedFeather: number;
  removeInterior: boolean;
}

export const SAMPLE_IMAGES: SampleAsset[] = [
  {
    id: 'sample-sneaker',
    name: 'Sneaker',
    url: '/src/assets/images/sample_sneaker_1798289244879.jpg',
    recommendedTolerance: 22,
    recommendedFeather: 10,
    removeInterior: false,
  },
  {
    id: 'sample-headphones',
    name: 'Headphones',
    url: '/src/assets/images/sample_headphones_1798289245026.jpg',
    recommendedTolerance: 24,
    recommendedFeather: 10,
    removeInterior: true,
  },
  {
    id: 'sample-vase',
    name: 'Ceramic Vase',
    url: '/src/assets/images/sample_ceramic_vase_1798289246214.jpg',
    recommendedTolerance: 22,
    recommendedFeather: 12,
    removeInterior: false,
  },
];
