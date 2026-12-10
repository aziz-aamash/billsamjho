// Shrink a phone photo before upload: keeps text readable, keeps requests small.
export async function prepareImage(file: File, maxSide = 1800): Promise<{ data: string; mimeType: string; preview: string }> {
  const url = URL.createObjectURL(file)
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image()
      el.onload = () => resolve(el)
      el.onerror = () => reject(new Error('This file could not be opened as an image.'))
      el.src = url
    })
    const scale = Math.min(1, maxSide / Math.max(img.width, img.height))
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(img.width * scale)
    canvas.height = Math.round(img.height * scale)
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('Your browser could not process the image.')
    ctx.fillStyle = '#fff'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
    const dataUrl = canvas.toDataURL('image/jpeg', 0.85)
    return { data: dataUrl.split(',')[1], mimeType: 'image/jpeg', preview: dataUrl }
  } finally {
    URL.revokeObjectURL(url)
  }
}

export const rs = (n?: number | null) =>
  n == null || Number.isNaN(n) ? '—' : 'Rs ' + Math.round(n).toLocaleString('en-PK')
