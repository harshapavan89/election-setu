# Signing the Android app

## Why the first APKs would not install

The debug APK was signed with the **"Android Debug"** certificate that the
Android SDK ships for everyone, and carried only v1 and v2 signatures:

```
Verified using v1 scheme (JAR signing): true
Verified using v2 scheme (APK Signature Scheme v2): true
Verified using v3 scheme (APK Signature Scheme v3): false
Signer #1 certificate DN: C=US, O=Android, CN=Android Debug
```

Play Protect and the Realme, Oppo and Xiaomi ROMs refuse a sideloaded app
signed with that shared debug certificate, and they expect a v3 signature.
The phone reports it as **"App not installed"** with no further explanation,
which looks like a broken app but is a signing check.

## What is set up now

`android/app/build.gradle` reads `android/keystore.properties` and signs
release builds with a real key, enabling all three schemes:

| Scheme | Who needs it |
|---|---|
| v1 (JAR) | Android 6 and 7 — the app's minSdk is 23, so this must stay on |
| v2 | Android 7+ |
| v3 | Android 9+, and Play Protect's sideload check |

If `keystore.properties` is absent the build still runs and simply produces
an unsigned APK, so CI does not fail for want of a secret.

```powershell
cd client; npm run apk:release
```

## The key

`android/electionsetu-release.jks`, alias `electionsetu`, RSA 2048, valid
10,000 days. The password is in `android/keystore.properties`.

**Both files are gitignored, and both must be backed up somewhere safe.**
Android identifies an app by its signing key. Lose the keystore and you can
never ship an update to anyone who already has the app — they would have to
uninstall and reinstall, losing local data. Anyone who gets a copy can
publish an app Android treats as yours.

For Play Store distribution, enroll in Play App Signing and upload an
`.aab` (`./gradlew bundleRelease`) rather than this APK; Google then holds
the distribution key and this one becomes the upload key.

## Installing the APK on a phone

1. Copy the `.apk` to the phone and tap it.
2. Allow "install from unknown sources" for whichever app opened it.
3. If Play Protect warns, choose **Install anyway** — it flags every app
   that did not come from the Play Store, signed or not.

If it still refuses, the usual causes are a truncated transfer (compare the
file size) or an older build of the same package already installed with a
different signature — uninstall that first, including under
*Settings → Apps → Show system apps* if a work profile has a copy.

Debug builds now install as `com.electionsetu.app.debug`, so one of each can
sit on the phone at the same time.
