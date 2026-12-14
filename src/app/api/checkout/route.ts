import { NextResponse } from "next/server";
import { stripe } from "@/lib/stripe";
import { getPropertyById } from "@/lib/db";

export async function POST(req: Request) {
  try {
    const { propertyId, paymentType } = await req.json();
    const property = getPropertyById(propertyId);

    if (!property) {
      return NextResponse.json({ error: "Property not found" }, { status: 404 });
    }

    if (property.status === "RESERVED") {
      return NextResponse.json(
        { error: "This property is already reserved" },
        { status: 409 }
      );
    }

    const isDepositOnly = paymentType === "deposit";
    const amountUsd = isDepositOnly ? property.depositUsd : property.annualRentUsd;
    const labelSuffix = isDepositOnly
      ? "Refundable Viewing / Reservation Deposit"
      : "Direct Annual Rent (Zero Agent Fee)";

    const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      line_items: [
        {
          price_data: {
            currency: "usd",
            product_data: {
              name: `${property.title} — ${labelSuffix}`,
              description: `Direct from landlord ${property.landlordName} (${property.location}). Zero agent commission.`,
            },
            unit_amount: amountUsd * 100,
          },
          quantity: 1,
        },
      ],
      metadata: {
        propertyId: property.id,
        paymentType: isDepositOnly ? "deposit" : "full_rent",
      },
      success_url: `${appUrl}/?reserved=success&propertyId=${property.id}`,
      cancel_url: `${appUrl}/?reserved=cancelled`,
    });

    return NextResponse.json({ url: session.url });
  } catch (err) {
    console.error("Checkout session error:", err);
    return NextResponse.json(
      { error: "Failed to create Stripe Checkout session" },
      { status: 500 }
    );
  }
}