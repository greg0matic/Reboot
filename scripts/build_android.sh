set -e

# Check for KEYSTORE_PASSWORD
if [ -z "$KEYSTORE_PASSWORD" ]; then
  echo "Error: KEYSTORE_PASSWORD environment variable is not set."
  exit 1
fi

# Build the frontend into `www`
vite build --minify false --outDir ../cordova/www

export ANDROID_HOME=/home/adam/dev/tools/Android/sdk
export PATH=$PATH:/home/adam/.gradle/wrapper/dists/gradle-8.10-bin/deqhafrv1ntovfmgh0nh3npr9/gradle-8.10/bin

cd cordova && npx cordova build android --release -- \
  --keystore="/home/adam/dev/2025/al/android-keystore.jks" \
  --storePassword="$KEYSTORE_PASSWORD" \
  --password="$KEYSTORE_PASSWORD" \
  --alias key0
