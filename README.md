
## Package.json

### Overrides

whatwg-url: https://github.com/supabase/supabase-js/issues/914


## Android Install

```
npm run build:android
../../../tools/Android/sdk/platform-tools/adb install \
    cordova/platforms/android/app/build/outputs/apk/debug/app-debug.apk
```

## Android Release

adamadam

```
KEYSTORE_PASSWORD=xyz npm run build:android
```

Bump version in `cordova/config.xml`
