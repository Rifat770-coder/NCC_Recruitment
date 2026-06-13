import { Client, Databases, Query } from 'node-appwrite';
import { NextResponse } from 'next/server';

function getDB() {
  const client = new Client()
    .setEndpoint(process.env.APPWRITE_ENDPOINT)
    .setProject(process.env.APPWRITE_PROJECT_ID)
    .setKey(process.env.APPWRITE_API_KEY);
  return new Databases(client);
}

export async function POST(request) {
  try {
    const { email, phone, studentId } = await request.json();
    const databases = getDB();

    const DB  = process.env.APPWRITE_DATABASE_ID;
    const COL = process.env.APPWRITE_COLLECTION_ID;

    // Run three queries in parallel
    const [byEmail, byPhone, byStudentId] = await Promise.all([
      email     ? databases.listDocuments(DB, COL, [Query.equal('EmailAddress', email),   Query.limit(1)]) : { total: 0 },
      phone     ? databases.listDocuments(DB, COL, [Query.equal('PhoneNumber',  phone),   Query.limit(1)]) : { total: 0 },
      studentId ? databases.listDocuments(DB, COL, [Query.equal('StudentID',    studentId), Query.limit(1)]) : { total: 0 },
    ]);

    const duplicates = [];
    if (byEmail.total     > 0) duplicates.push('Email address');
    if (byPhone.total     > 0) duplicates.push('Phone number');
    if (byStudentId.total > 0) duplicates.push('Student ID');

    return NextResponse.json({
      isDuplicate: duplicates.length > 0,
      fields: duplicates,
    });
  } catch (error) {
    console.error('Duplicate check error:', error);
    // Don't block submission on check failure
    return NextResponse.json({ isDuplicate: false, fields: [] });
  }
}
