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
    const profile = await db.collection("users").findOne({ _id: new ObjectId(user.id) });
    return NextResponse.json(profile, { headers: corsHeaders });
  } catch (error) {
    return NextResponse.json({ message: error.toString() }, { status: 500, headers: corsHeaders });
  }
}