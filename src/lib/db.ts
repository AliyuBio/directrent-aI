import fs from "fs";
import path from "path";

export interface Property {
  id: string;
  title: string;
  location: string;
  landlordName: string;
  landlordVerified: boolean;
  annualRentUsd: number;
  depositUsd: number;
  bedrooms: number;
  features: string[];
  status: "AVAILABLE" | "RESERVED";
  lastPaymentSessionId: string | null;
}

const DB_PATH = path.join(process.cwd(), "data", "properties.json");

export function getProperties(): Property[] {
  const raw = fs.readFileSync(DB_PATH, "utf-8");
  return JSON.parse(raw);
}

export function getPropertyById(id: string): Property | undefined {
  return getProperties().find((p) => p.id === id);
}

export function addProperty(
  prop: Omit<Property, "id" | "status" | "lastPaymentSessionId">
): Property {
  const properties = getProperties();
  const newProp: Property = {
    ...prop,
    id: `prop_${Date.now()}`,
    status: "AVAILABLE",
    lastPaymentSessionId: null,
  };
  properties.push(newProp);
  fs.writeFileSync(DB_PATH, JSON.stringify(properties, null, 2));
  return newProp;
}

export function markPropertyReserved(
  propertyId: string,
  sessionId: string
): Property | null {
  const properties = getProperties();
  const idx = properties.findIndex((p) => p.id === propertyId);
  if (idx === -1) return null;

  properties[idx].status = "RESERVED";
  properties[idx].lastPaymentSessionId = sessionId;
  fs.writeFileSync(DB_PATH, JSON.stringify(properties, null, 2));
  return properties[idx];
}