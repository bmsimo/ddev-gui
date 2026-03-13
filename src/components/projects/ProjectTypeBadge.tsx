import { Badge } from "../ui/Badge";

const typeLabels: Record<string, string> = {
  wordpress: "WordPress",
  drupal: "Drupal",
  drupal7: "Drupal 7",
  drupal9: "Drupal 9",
  drupal10: "Drupal 10",
  drupal11: "Drupal 11",
  laravel: "Laravel",
  magento: "Magento",
  magento2: "Magento 2",
  typo3: "TYPO3",
  shopware6: "Shopware 6",
  php: "PHP",
  backdrop: "Backdrop",
  craftcms: "Craft CMS",
  "": "Generic",
};

export function ProjectTypeBadge({ type }: { type: string }) {
  const label = typeLabels[type] ?? (type || "Generic");
  return <Badge variant="info">{label}</Badge>;
}
