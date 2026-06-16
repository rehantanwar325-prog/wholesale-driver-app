import firebase from '@react-native-firebase/app';
import auth from '@react-native-firebase/auth';
import firestore from '@react-native-firebase/firestore';
import messaging from '@react-native-firebase/messaging';

// Firebase is auto-initialized via google-services.json (Android)
// and GoogleService-Info.plist (iOS).
// No manual initialization needed when using @react-native-firebase.

export {firebase, auth, firestore, messaging};
