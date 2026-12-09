import { catalogImages } from "../data/catalogImages"

export function productFallbackImage(type: string): string {
  const normalized = type.toLowerCase()

  if (normalized.includes("coentro") || normalized.includes("cebolinha"))
    return catalogImages.herbs

  if (normalized.includes("couve") || normalized.includes("folha"))
    return catalogImages.leafyGreens

  return catalogImages.lettuce
}

export function applyImageFallback(
  image: HTMLImageElement,
  originalSource: string,
  fallback: string,
): void {
  if (image.dataset.fallbackSource === originalSource) return

  image.dataset.fallbackSource = originalSource

  image.src = fallback
}
