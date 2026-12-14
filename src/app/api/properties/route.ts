import { NextResponse } from "next/server";
import { addProperty, getProperties } from "@/lib/db";

export async function GET() {
  return NextResponse.json({ properties: getProperties() });
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const created = addProperty({
      title: String(body.title),
      location: String(body.location),
      landlordName: String(body.landlordName),
      landlordVerified: true,
      annualRentUsd: Number(body.annualRentUsd),
      depositUsd: Number(body.depositUsd),
      bedrooms: Number(body.bedrooms || 1),
      features: ["Direct Landlord", "Zero Agent Fee", "Verified Listing"],
    });
    return NextResponse.json({ property: created }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Invalid property payload" },
      { status: 400 }
    );
  }
}