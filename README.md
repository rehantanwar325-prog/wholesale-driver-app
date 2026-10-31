# Go Menu - Driver App

React Native app for delivery drivers on the Go Menu wholesale platform - assigned deliveries, live location, proof-of-delivery photos and push notifications.

## Tech stack

- React Native 0.86 (TypeScript)
- Firebase Auth, Firestore and Cloud Messaging
- react-native-geolocation-service
- react-native-image-picker
- Zustand + React Navigation

## Getting started

```bash
npm install
npm start            # Metro bundler
npm run android      # Android build
npm run ios          # iOS build (macOS)
npm test
npm run lint
```

Firebase configuration is loaded from the platform config files in `android/` and `ios/`.

## Structure

```
App.tsx      app root and navigation
src/         screens, components, services
android/     Android project
ios/         iOS project
```

## Author

Rehan Tanwar
