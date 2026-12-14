import { NextRequest, NextResponse } from "next/server";
import Stripe from "stripe";
import fs from "fs/promises";
import path from "path";

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!);

export async function POST(req: NextRequest) {
  const sig = req.headers.get("stripe-signature");
  const secret = process.env.STRIPE_WEBHOOK_SECRET;

  if (!sig || !secret) {
    return NextResponse.json({ error: "Missing webhook config" }, { status: 400 });
  }

  const rawBody = await req.text();
  let event: Stripe.Event;

  try {
    event = stripe.webhooks.constructEvent(rawBody, sig, secret);
  } catch (err) {
    console.error("Webhook signature verification failed:", err);
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }

  if (event.type === "checkout.session.completed") {
    const session = event.data.object as Stripe.Checkout.Session;
    const propertyId = session.metadata?.propertyId;

    if (propertyId) {
      const filePath = path.join(process.cwd(), "data", "properties.json");
      const raw = await fs.readFile(filePath, "utf-8");
      const properties = JSON.parse(raw);

      const updated = Array.isArray(properties)
        ? properties.map((p) =>
            p.id === propertyId ? { ...p, status: "RESERVED" } : p
          )
        : properties;

      await fs.writeFile(filePath, JSON.stringify(updated, null, 2), "utf-8");
    }
  }

  return NextResponse.json({ received: true });
}