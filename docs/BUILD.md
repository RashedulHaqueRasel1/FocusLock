# Build Focus Lock from source

[← Back to the README](../README.md)

## Requirements

- Node.js 22 or newer
- JDK 17
- Android SDK with Platform 37, Build-Tools 37.0.0, NDK 27.1.12297006 and CMake 3.22.1
- `JAVA_HOME` and `ANDROID_HOME` set

## Build the APK

```powershell
npm install
npx expo prebuild --platform android
cd android
.\gradlew.bat assembleRelease "-PreactNativeArchitectures=armeabi-v7a,arm64-v8a"
```

On macOS or Linux use `./gradlew`. The APK is created at `android/app/build/outputs/apk/release/app-release.apk`.

## Check the code

```powershell
npx tsc --noEmit
npx expo lint
```

## Check the permissions of an APK

With `aapt2` from the Android SDK Build-Tools:

```powershell
aapt2 dump permissions FocusLock.apk
```

## Publish a new version

1. Raise `version` and `versionCode` in `app.json`, and `version` in `package.json`.
2. Build the APK and copy it to `release/FocusLock.apk`.
3. Redraw the README images: `powershell -File scripts/make-readme-images.ps1`
4. Update the version and SHA-256 checksum in the README.

## Project structure

```
App.tsx                         App shell and tabs
src/                            Screens and interface components
modules/focus-lock/             Android module (Kotlin): lock, timer, statistics
plugins/                        Expo config plugin for the dark launch screen
scripts/make-icons.ps1          Draws the app and tab icons
scripts/make-readme-images.ps1  Draws the README banner and download button
release/                        APK for download
```
