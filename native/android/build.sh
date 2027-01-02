#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/../.."
sdk="${ANDROID_HOME:-${ANDROID_SDK_ROOT:-$HOME/android-sdk}}"
tools="$sdk/build-tools/35.0.0"
platform="$sdk/platforms/android-35/android.jar"
build="$PWD/dist/android"
signing="${MY2027_SIGNING_DIR:-$PWD/.android-signing}"
output="$PWD/public/downloads/my-2027.apk"

vite build --config native/vite.config.mjs
cp -R public/{fonts,icons,illustrations,audio} "$build/web/"
rm -f "$build/web/illustrations/diary/preview.png"
mkdir -p "$build"/{classes,res/drawable-nodpi} public/downloads
cp -R native/android/res/. "$build/res/"
cp public/icons/ribbon-512.png "$build/res/drawable-nodpi/ribbon.png"
"$tools/aapt2" compile --dir "$build/res" -o "$build/icons.zip"
"$tools/aapt2" link -0 mp3 -I "$platform" --manifest native/android/AndroidManifest.xml \
    --java "$build" -A "$build/web" "$build/icons.zip" -o "$build/app.apk"
javac --release 8 -classpath "$platform" -d "$build/classes" native/android/*.java "$build/app/my2027/planner/R.java"
"$tools/d8" --lib "$platform" --min-api 26 --output "$build" "$build"/classes/app/my2027/planner/*.class
(cd "$build" && zip -q app.apk classes.dex)
"$tools/zipalign" -f 4 "$build/app.apk" "$build/aligned.apk"

# Reuse the same private key for updates. Never copy it to the public directory.
if [[ ! -e "$signing" ]]; then
    (umask 077
     mkdir "$signing"
     openssl rand -hex 32 > "$signing/password"
     keytool -genkeypair -alias planner -keystore "$signing/planner.p12" -storetype PKCS12 \
         -storepass:file "$signing/password" -keyalg RSA -keysize 3072 -validity 10000 -dname "CN=My 2027")
fi
"$tools/apksigner" sign --ks "$signing/planner.p12" --ks-pass "file:$signing/password" \
    --out "$build/signed.apk" "$build/aligned.apk"
"$tools/apksigner" verify --verbose "$build/signed.apk"
cp "$build/signed.apk" "$output"
echo "Android APK: $output"
