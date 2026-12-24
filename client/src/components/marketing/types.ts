/** Shapes of the marketing content in src/data. */

export interface DetailPageData {
  title: string;
  subtitle: string;
  description: string;
  benefits: readonly string[];
  steps: readonly string[];
}

export interface CatalogItem {
  id: number;
  title: string;
  description: string;
  icon: string;
  path: string;
}
