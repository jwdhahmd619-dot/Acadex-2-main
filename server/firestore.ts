import { cert, getApps, initializeApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import type { SupportRequest } from './store.ts';

let firestore: ReturnType<typeof getFirestore> | null = null;

function getFirestoreClient(): ReturnType<typeof getFirestore> | null {
  if (firestore) return firestore;

  const rawCredentials = process.env.FIREBASE_SERVICE_ACCOUNT_JSON?.trim();
  if (!rawCredentials) return null;

  try {
    const credentials = JSON.parse(rawCredentials) as {
      project_id: string;
      client_email: string;
      private_key: string;
    };
    if (!getApps().length) {
      initializeApp({
        credential: cert({
          projectId: credentials.project_id,
          clientEmail: credentials.client_email,
          privateKey: credentials.private_key,
        }),
        projectId: credentials.project_id,
      });
    }
    firestore = getFirestore();
    return firestore;
  } catch (error) {
    console.error('Failed to initialize Firebase Admin:', error);
    return null;
  }
}

export async function createSupportRequest(request: SupportRequest): Promise<boolean> {
  const db = getFirestoreClient();
  if (!db) return false;

  try {
    await db.collection('supportRequests').doc(String(request.request_id)).set(request);
    return true;
  } catch (error) {
    console.error('Failed to create Firestore support request:', error);
    return false;
  }
}

export async function listSupportRequests(): Promise<SupportRequest[]> {
  const db = getFirestoreClient();
  if (!db) return [];

  try {
    const snapshot = await db.collection('supportRequests').orderBy('created_at', 'desc').limit(200).get();
    return snapshot.docs.map((doc) => doc.data() as SupportRequest);
  } catch (error) {
    console.error('Failed to read Firestore support requests:', error);
    return [];
  }
}
