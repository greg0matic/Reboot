set -e

# Build the frontend into `www`
vite build --minify false --outDir ../cordova/www

#export ANDROID_HOME=/home/adam/dev/tools/Android/sdk
#export PATH=$PATH:/home/adam/.gradle/wrapper/dists/gradle-8.10-bin/deqhafrv1ntovfmgh0nh3npr9/gradle-8.10/bin

cd cordova && npx cordova build ios
	
