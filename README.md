# TV App

A phone remote for LG webOS TVs, over Wi-Fi. Built with Expo / React Native.

## Install (Android)

Download `tv-app.apk` from the [latest release](../../releases/latest) and open
it on your phone. The first time, connect to the same Wi-Fi as the TV and accept
the prompt on the TV.

## Quick controls (Android)

While the app is in the background, a notification offers volume and OK buttons,
so you can use them without opening the app. It appears if the TV was connected
when you left the app, and goes away when you reopen the app, swipe it away from
recents, tap Close, or leave the buttons unused for about four hours. Allow
notifications when asked.

## Casting (Android)

In a browser, tap Share and choose TV App, or tap the TV icon in the app and
paste a link. The app opens the page, lists the videos it loads and sends the one
you pick to the TV, which plays it by itself. Some pages only load their video
once you press play. YouTube links open in the TV's YouTube app.

Copy-protected services such as Netflix don't work, and sites that need a login
often don't, because the TV fetches the video without your session.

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

Open it with Expo Go. The updater, quick controls, sharing to
the app and finding videos on a page are inactive there.
