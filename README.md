# TV App

A phone remote for LG webOS TVs, over Wi-Fi. Built with Expo / React Native.

## Install (Android)

Download `tv-app.apk` from the [latest release](../../releases/latest) and open
it on your phone. The first time, connect to the same Wi-Fi as the TV and accept
the prompt on the TV.

## Updates

Every push to the main branch builds a signed APK and publishes it as a release.
The app checks for a newer release when opened and offers to install it.

The build needs two repository secrets: `KEYSTORE_BASE64` (a PKCS12 keystore with
the alias `tvapp` and the certificate name `CN=TV App`) and `KEYSTORE_PASSWORD`.
Keep a backup: installed apps only accept updates signed with the same key.

## Develop

```sh
npm install
npx expo start
```

Open it with Expo Go. The updater is inactive there.
