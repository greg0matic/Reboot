set -e

vite build
esbuild server/index.ts --platform=node --packages=external --bundle --format=esm --outdir=dist
esbuild server/gcf.ts --platform=node --packages=external --bundle --format=esm --outdir=dist_gcf

# Copy prompt files
cp server/lib/*.prompt.txt dist_gcf

# Copy prompt files and EJS views for the main server bundle (dist/index.js reads these relative to itself)
cp server/lib/*.prompt.txt dist
cp -r server/views dist/views
