# Invoice Generator — Expo (React Native)

Run the invoice generator as a native mobile app with **Expo Go**.

## Quick start

1. Install the **Expo Go** app on your phone ([iOS](https://apps.apple.com/app/expo-go/id982107779) / [Android](https://play.google.com/store/apps/details?id=host.exp.exponent)).

2. From the project root:

   ```bash
   npm run mobile
   ```

   Or from this folder:

   ```bash
   cd mobile
   npm start
   ```

3. Scan the QR code with your phone camera (iOS) or the Expo Go app (Android).

## Features

- Full invoice editing (WYSIWYG fields, line items, totals)
- Logo upload from photo library
- PDF export & share via `expo-print` + `expo-sharing`
- Draft history saved with AsyncStorage
- Bottom tab navigation: Invoice · Style · Drafts · More

## Project structure

```
mobile/
  App.tsx              — Navigation + providers
  context/             — Invoice state & persistence
  components/          — InvoiceSheet, TemplateSettings, InvoiceHistory
  screens/             — Tab screens
  lib/                 — types, utils, storage, PDF generation
```

## Notes

- The web app (`npm run dev`) and mobile app share the same business logic but are separate codebases.
- PDF export opens the native share sheet so you can save to Files, email, etc.
- For App Store / Play Store builds, run `npx eas build` (requires an Expo account).
