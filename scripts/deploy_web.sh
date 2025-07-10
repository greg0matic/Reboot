set -e

# Compile the client side and upload to GCS

export CLOUDSDK_CORE_ACCOUNT=adam.lofts@gmail.com

npx vite build --base=/ai-reset-public/

gsutil cp -r dist/public/* gs://ai-reset-public/
