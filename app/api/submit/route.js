import { Client, Databases, ID, Query } from 'node-appwrite';
import { NextResponse } from 'next/server';

function getAppwriteClient() {
  const client = new Client()
    .setEndpoint(process.env.APPWRITE_ENDPOINT)
    .setProject(process.env.APPWRITE_PROJECT_ID)
    .setKey(process.env.APPWRITE_API_KEY);
  return new Databases(client);
}

/**
 * Generate serial application number: NCC-YYYYMM + 3-digit serial
 * Example: NCC-202606001, NCC-202606002, ...
 * Counts all docs whose ApplicationNumber starts with NCC-YYYYMM
 */
async function generateApplicationNumber(databases) {
  const now    = new Date();
  const year   = now.getFullYear();
  const month  = String(now.getMonth() + 1).padStart(2, '0');
  const prefix = `NCC-${year}${month}`;

  try {
    // Count how many applications already exist this month
    const result = await databases.listDocuments(
      process.env.APPWRITE_DATABASE_ID,
      process.env.APPWRITE_COLLECTION_ID,
      [
        Query.startsWith('ApplicationNumber', prefix),
        Query.limit(1),    // we only need the total count
        Query.select(['ApplicationNumber']),
      ]
    );

    const serial = String(result.total + 1).padStart(3, '0');
    return `${prefix}${serial}`;
  } catch {
    // Fallback: use timestamp-based if query fails
    const ts = String(Date.now()).slice(-5);
    return `${prefix}${ts}`;
  }
}

export async function POST(request) {
  try {
    const body = await request.json();
    const {
      name, studentId, department, contact,
      email, applicationDate, skills, priorKnowledge, whyJoin,
      photoFileId,
    } = body;

    if (!name || !studentId || !department || !contact || !email) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    const databases = getAppwriteClient();

    // Generate serial application number server-side
    const applicationNumber = await generateApplicationNumber(databases);

    const documentData = {
      ApplicationNumber: applicationNumber,
      Name:              name,
      StudentID:         studentId,
      Department:        department,
      PhoneNumber:       contact,
      EmailAddress:      email,
      SkillsInterests:   skills        || '',
      PriorKnowledge:    priorKnowledge || '',
      Whyjoinncc:        whyJoin       || '',
      ApplicationDate:   applicationDate || '',
    };

    if (photoFileId) {
      documentData.PhotoFileID = photoFileId;
    }

    const doc = await databases.createDocument(
      process.env.APPWRITE_DATABASE_ID,
      process.env.APPWRITE_COLLECTION_ID,
      ID.unique(),
      documentData
    );

    console.log(`✅ Application saved: ${applicationNumber} | ID: ${doc.$id}${photoFileId ? ` | Photo: ${photoFileId}` : ''}`);

    return NextResponse.json({
      success: true,
      id: doc.$id,
      applicationNumber,   // ← return to client for success page
    }, { status: 201 });

  } catch (error) {
    console.error('Submit error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to submit application' },
      { status: 500 }
    );
  }
}
