import { initializeApp, getApps, getApp } from "firebase/app";
import {
  getAuth,
  GoogleAuthProvider,
} from "firebase/auth";
import {
  getFirestore,
  collection,
  doc,
  setDoc,
  getDoc,
  getDocs,
  deleteDoc,
  query,
  where,
  orderBy,
  updateDoc,
  serverTimestamp,
} from "firebase/firestore";
import type { WatchlistItem, UserProfile } from "./types";

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY || "placeholder",
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN || "placeholder.firebaseapp.com",
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || "placeholder",
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET || "placeholder.appspot.com",
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID || "000000000000",
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID || "1:000000000000:web:placeholder",
};

const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();
export const auth = getAuth(app);
export const db = getFirestore(app);
export const googleProvider = new GoogleAuthProvider();

export const isFirebaseConfigured =
  process.env.NEXT_PUBLIC_FIREBASE_API_KEY !== undefined &&
  process.env.NEXT_PUBLIC_FIREBASE_API_KEY !== "placeholder";

// ── Watchlist Operations ──────────────────────────────────────────

export async function addToWatchlist(
  userId: string,
  item: Omit<WatchlistItem, "id" | "addedAt">
) {
  const id = `${item.mediaType}_${item.mediaId}`;
  const ref = doc(db, "users", userId, "watchlist", id);
  await setDoc(ref, {
    ...item,
    id,
    addedAt: Date.now(),
  });
  return id;
}

export async function removeFromWatchlist(userId: string, itemId: string) {
  const ref = doc(db, "users", userId, "watchlist", itemId);
  await deleteDoc(ref);
}

export async function getWatchlist(
  userId: string,
  status?: WatchlistItem["status"]
): Promise<WatchlistItem[]> {
  const ref = collection(db, "users", userId, "watchlist");
  const q = status
    ? query(ref, where("status", "==", status), orderBy("addedAt", "desc"))
    : query(ref, orderBy("addedAt", "desc"));
  const snapshot = await getDocs(q);
  return snapshot.docs.map((d) => d.data() as WatchlistItem);
}

export async function updateWatchlistItem(
  userId: string,
  itemId: string,
  updates: Partial<WatchlistItem>
) {
  const ref = doc(db, "users", userId, "watchlist", itemId);
  await updateDoc(ref, updates);
}

export async function isInWatchlist(
  userId: string,
  mediaId: number,
  mediaType: "movie" | "tv"
): Promise<WatchlistItem | null> {
  const id = `${mediaType}_${mediaId}`;
  const ref = doc(db, "users", userId, "watchlist", id);
  const snap = await getDoc(ref);
  return snap.exists() ? (snap.data() as WatchlistItem) : null;
}

// ── User Profile Operations ───────────────────────────────────────

export async function createUserProfile(
  uid: string,
  data: Partial<UserProfile>
) {
  const ref = doc(db, "users", uid);
  const existing = await getDoc(ref);
  if (!existing.exists()) {
    await setDoc(ref, {
      uid,
      displayName: data.displayName || null,
      email: data.email || null,
      photoURL: data.photoURL || null,
      createdAt: Date.now(),
      watchlistCount: 0,
      watchedCount: 0,
      favoriteGenres: [],
    });
  }
}

export async function getUserProfile(
  uid: string
): Promise<UserProfile | null> {
  const ref = doc(db, "users", uid);
  const snap = await getDoc(ref);
  return snap.exists() ? (snap.data() as UserProfile) : null;
}

export async function updateUserProfile(
  uid: string,
  updates: Partial<UserProfile>
) {
  const ref = doc(db, "users", uid);
  await updateDoc(ref, updates);
}
