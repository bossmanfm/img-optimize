# Image Optimizer

Optimize and convert images (JPG, PNG, WebP).

## Setup

```bash
npm install
```

## Usage

```bash
# Optimize single image
imgopt optimize photo.jpg -q 85

# Resize and optimize
imgopt optimize photo.jpg -w 800 -o thumb.jpg

# Batch optimize
imgopt batch ./images -o ./optimized -q 80

# Convert format
imgopt convert photo.png -t webp -o photo.webp
```

## License

MIT
