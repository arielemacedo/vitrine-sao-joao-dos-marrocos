export async function readProductImage(file: File): Promise<string> {
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
    throw new Error("Escolha uma foto JPG, PNG ou WebP.")
  }

  if (file.size > 10 * 1024 * 1024) {
    throw new Error("A foto deve ter até 10 MB.")
  }

  const bitmap = await createImageBitmap(file).catch(() => {
    throw new Error("Não foi possível abrir essa foto. Escolha outro arquivo.")
  })

  try {
    const scale = Math.min(1, 1200 / Math.max(bitmap.width, bitmap.height))

    const canvas = document.createElement("canvas")

    canvas.width = Math.max(1, Math.round(bitmap.width * scale))

    canvas.height = Math.max(1, Math.round(bitmap.height * scale))

    const context = canvas.getContext("2d")

    if (!context) throw new Error("Não foi possível preparar a foto.")

    context.fillStyle = "#ffffff"

    context.fillRect(0, 0, canvas.width, canvas.height)

    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height)

    return canvas.toDataURL("image/jpeg", 0.8)
  } finally {
    bitmap.close()
  }
}
