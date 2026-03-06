import corsHeaders from "@/lib/cors";
import { getUserFromRequest } from "@/lib/auth";
import { getClientPromise } from "@/lib/mongodb";
import { NextResponse } from "next/server";

const DB_NAME = "library_db";

export async function OPTIONS() {
  return new Response(null, { status: 200, headers: corsHeaders });
}

export async function GET(req) {
  const user = await getUserFromRequest();
  if (!user) return NextResponse.json({ message: "Unauthorized" }, { status: 401, headers: corsHeaders });

  const { searchParams } = new URL(req.url);
  const title = searchParams.get("title");
  const author = searchParams.get("author");

  const query = {};
  if (title)  query.title  = { $regex: title,  $options: "i" };
  if (author) query.author = { $regex: author, $options: "i" };
  if (user.role !== "ADMIN") query.status = { $ne: "DELETED" };

  try {
    const client = await getClientPromise();
    const db = client.db(DB_NAME);
    const books = await db.collection("books").find(query).toArray();
    return NextResponse.json(books, { status: 200, headers: corsHeaders });
  } catch (e) {
    return NextResponse.json({ message: "Internal server error" }, { status: 500, headers: corsHeaders });
  }
}

export async function POST(req) {
  const user = await getUserFromRequest();
  if (!user) return NextResponse.json({ message: "Unauthorized" }, { status: 401, headers: corsHeaders });
  if (user.role !== "ADMIN") return NextResponse.json({ message: "Forbidden" }, { status: 403, headers: corsHeaders });

  const { title, author, quantity, location } = await req.json();
  if (!title || !author) return NextResponse.json({ message: "Missing required fields" }, { status: 400, headers: corsHeaders });

  try {
    const client = await getClientPromise();
    const db = client.db(DB_NAME);
    const result = await db.collection("books").insertOne({
      title, author,
      quantity: quantity || 0,
      location: location || "",
      status: "ACTIVE",
    });
    return NextResponse.json({ id: result.insertedId }, { status: 201, headers: corsHeaders });
  } catch (e) {
    return NextResponse.json({ message: "Internal server error" }, { status: 500, headers: corsHeaders });
  }
}