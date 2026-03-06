import corsHeaders from "@/lib/cors";
import { getUserFromRequest } from "@/lib/auth";
import { getClientPromise } from "@/lib/mongodb";
import { ObjectId } from "mongodb";
import { NextResponse } from "next/server";

const DB_NAME = "library_db";

export async function OPTIONS() {
  return new Response(null, { status: 200, headers: corsHeaders });
}

export async function GET() {
  const user = await getUserFromRequest();
  if (!user) return NextResponse.json({ message: "Unauthorized" }, { status: 401, headers: corsHeaders });

  try {
    const client = await getClientPromise();
    const db = client.db(DB_NAME);
    const query = user.role !== "ADMIN" ? { userId: user.id.toString() } : {};
    const borrows = await db.collection("borrows").find(query).toArray();
    return NextResponse.json(borrows, { status: 200, headers: corsHeaders });
  } catch (e) {
    return NextResponse.json({ message: "Internal server error" }, { status: 500, headers: corsHeaders });
  }
}

export async function POST(req) {
  const user = await getUserFromRequest();
  if (!user) return NextResponse.json({ message: "Unauthorized" }, { status: 401, headers: corsHeaders });
  if (user.role !== "USER") return NextResponse.json({ message: "Forbidden" }, { status: 403, headers: corsHeaders });

  const { bookId, targetDate } = await req.json();
  if (!bookId || !targetDate) return NextResponse.json({ message: "Missing required fields" }, { status: 400, headers: corsHeaders });

  try {
    const client = await getClientPromise();
    const db = client.db(DB_NAME);
    const book = await db.collection("books").findOne({ _id: new ObjectId(bookId), status: { $ne: "DELETED" } });
    const status = book ? "INIT" : "CLOSE-NO-AVAILABLE-BOOK";
    const result = await db.collection("borrows").insertOne({
      userId: user.id.toString(),
      bookId,
      createdAt: new Date(),
      targetDate: new Date(targetDate),
      status,
    });
    return NextResponse.json({ id: result.insertedId, status }, { status: 201, headers: corsHeaders });
  } catch (e) {
    return NextResponse.json({ message: "Internal server error" }, { status: 500, headers: corsHeaders });
  }
}