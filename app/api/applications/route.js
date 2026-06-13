import { Client, Databases, Query } from 'node-appwrite';
import { NextResponse } from 'next/server';

function getAppwriteClient() {
  const client = new Client()
    .setEndpoint(process.env.APPWRITE_ENDPOINT)
    .setProject(process.env.APPWRITE_PROJECT_ID)
    .setKey(process.env.APPWRITE_API_KEY);
  return new Databases(client);
}

// GET — list all applications (admin only, password checked client-side)
export async function GET() {
  try {
    const databases = getAppwriteClient();

    const response = await databases.listDocuments(
      process.env.APPWRITE_DATABASE_ID,
      process.env.APPWRITE_COLLECTION_ID,
      [Query.limit(100), Query.orderDesc('$createdAt')]
    );

    return NextResponse.json({ documents: response.documents, total: response.total });
  } catch (error) {
    console.error('List error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
