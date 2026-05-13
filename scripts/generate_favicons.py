from PIL import Image
import os

src = "images/logoElixir.png"
out_dir = "public"
os.makedirs(out_dir, exist_ok=True)

img = Image.open(src).convert("RGBA")

# Ensure square canvas with transparent background, centered
max_dim = max(img.size)
square = Image.new("RGBA", (max_dim, max_dim), (0, 0, 0, 0))
offset = ((max_dim - img.size[0]) // 2, (max_dim - img.size[1]) // 2)
square.paste(img, offset)

sizes = {
    "favicon-16x16.png": (16, 16),
    "favicon-32x32.png": (32, 32),
    "apple-touch-icon.png": (180, 180),
    "android-chrome-192x192.png": (192, 192),
    "android-chrome-512x512.png": (512, 512),
}

for name, size in sizes.items():
    resized = square.resize(size, Image.Resampling.LANCZOS)
    resized.save(os.path.join(out_dir, name), "PNG")

# favicon.ico with multiple sizes
ico_sizes = [(16, 16), (32, 32), (48, 48)]
ico_images = [square.resize(s, Image.Resampling.LANCZOS).convert("RGBA") for s in ico_sizes]
# Pillow ICO requires RGB for some viewers, but RGBA works in modern browsers.
# We use RGBA to keep transparency.
ico_images[0].save(
    os.path.join(out_dir, "favicon.ico"),
    format="ICO",
    sizes=[(i.width, i.height) for i in ico_images],
    append_images=ico_images[1:],
)

print("Favicons generated successfully in", out_dir)
