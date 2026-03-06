import corsHeaders from "@/lib/cors";
import { getUserFromRequest } from "@/lib/auth";
import { getClientPromise } from "@/lib/mongodb";
import { ObjectId } from "mongodb";
import { NextResponse } from "next/server";

const DB_NAME = "library_db";

export async function OPTIONS() {
  return new Response(null, { status: 200, headers: corsHeaders });
}

export async function PATCH(req, { params }) {
  const user = await getUserFromRequest();
  if (!user) return NextResponse.json({ message: "Unauthorized" }, { status: 401, headers: corsHeaders });

  const { id } = await params;
  const { status } = await req.json();

  const adminStatuses = ["ACCEPTED", "CANCEL-ADMIN", "CLOSE-NO-AVAILABLE-BOOK"];
  const userStatuses  = ["CANCEL-USER"];

  if (user.role === "ADMIN" && !adminStatuses.includes(status))
    return NextResponse.json({ message: "Invalid status" }, { status: 400, headers: corsHeaders });
  if (user.role === "USER" && !userStatuses.includes(status))
    return NextResponse.json({ message: "Forbidden" }, { status: 403, headers: corsHeaders });

  try {
    const client = await getClientPromise();
    const db = client.db(DB_NAME);
    const query = { _id: new ObjectId(id) };
    if (user.role === "USER") query.userId = user.id.toString();
    const result = await db.collection("borrows").updateOne(query, { $set: { status } });
    if (result.matchedCount === 0) return NextResponse.json({ message: "Not found" }, { status: 404, headers: corsHeaders });
    return NextResponse.json({ message: "Updated" }, { status: 200, headers: corsHeaders });
  } catch (e) {
    return NextResponse.json({ message: "Internal server error" }, { status: 500, headers: corsHeaders });
  }
}