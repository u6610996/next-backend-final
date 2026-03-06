import corsHeaders from "@/lib/cors";
import { getUserFromRequest } from "@/lib/auth";
import { getClientPromise } from "@/lib/mongodb";
import { ObjectId } from "mongodb";
import { NextResponse } from "next/server";

const DB_NAME = "library_db";

export async function OPTIONS() {
  return new Response(null, { status: 200, headers: corsHeaders });
}

export async function GET(req, { params }) {
  const user = await getUserFromRequest();
  if (!user) return NextResponse.json({ message: "Unauthorized" }, { status: 401, headers: corsHeaders });

  try {
    const { id } = await params;
    const client = await getClientPromise();
    const db = client.db(DB_NAME);
    const book = await db.collection("books").findOne({ _id: new ObjectId(id) });
    if (!book) return NextResponse.json({ message: "Not found" }, { status: 404, headers: corsHeaders });
    if (user.role !== "ADMIN" && book.status === "DELETED")
      return NextResponse.json({ message: "Not found" }, { status: 404, headers: corsHeaders });
    return NextResponse.json(book, { status: 200, headers: corsHeaders });
  } catch (e) {
    return NextResponse.json({ message: "Internal server error" }, { status: 500, headers: corsHeaders });
  }
}

export async function PATCH(req, { params }) {
  const user = await getUserFromRequest();
  if (!user) return NextResponse.json({ message: "Unauthorized" }, { status: 401, headers: corsHeaders });
  if (user.role !== "ADMIN") return NextResponse.json({ message: "Forbidden" }, { status: 403, headers: corsHeaders });

  try {
    const { id } = await params;
    const data = await req.json();
    const client = await getClientPromise();
    const db = client.db(DB_NAME);
    const result = await db.collection("books").updateOne(
      { _id: new ObjectId(id) },
      { $set: data }
    );
    if (result.matchedCount === 0) return NextResponse.json({ message: "Not found" }, { status: 404, headers: corsHeaders });
    return NextResponse.json({ message: "Updated" }, { status: 200, headers: corsHeaders });
  } catch (e) {
    return NextResponse.json({ message: "Internal server error" }, { status: 500, headers: corsHeaders });
  }
}

export async function DELETE(req, { params }) {
  const user = await getUserFromRequest();
  if (!user) return NextResponse.json({ message: "Unauthorized" }, { status: 401, headers: corsHeaders });
  if (user.role !== "ADMIN") return NextResponse.json({ message: "Forbidden" }, { status: 403, headers: corsHeaders });

  try {
    const { id } = await params;
    const client = await getClientPromise();
    const db = client.db(DB_NAME);
    const result = await db.collection("books").updateOne(
      { _id: new ObjectId(id) },
      { $set: { status: "DELETED" } }
    );
    if (result.matchedCount === 0) return NextResponse.json({ message: "Not found" }, { status: 404, headers: corsHeaders });
    return NextResponse.json({ message: "Deleted" }, { status: 200, headers: corsHeaders });
  } catch (e) {
    return NextResponse.json({ message: "Internal server error" }, { status: 500, headers: corsHeaders });
  }
}