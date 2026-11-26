import fs from "fs/promises";
import path from "path";
import { Redis } from "@upstash/redis";
import { del } from "@vercel/blob";
import seed from "../data/products.json";
import { CATEGORIES } from "./shop";

// Online (Vercel): products are kept in Upstash Redis, images in Vercel Blob.
// On your computer (no keys set): products.json and data/uploads are used instead.
const url = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const token = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
const redis = url && token ? new Redis({ url, token }) : null;
const KEY = "flavds:products";

const FILE = path.join(process.cwd(), "data", "products.json");
export const UPLOAD_DIR = path.join(process.cwd(), "data", "uploads");

export async function getProducts() {
  if (redis) {
    let list = await redis.get(KEY);
    if (!Array.isArray(list)) {
      list = seed; // first run: load the 36 products from the flyer
      await redis.set(KEY, list);
    }
    return list;
  }
  try {
    return JSON.parse(await fs.readFile(FILE, "utf8"));
  } catch {
    return [];
  }
}

async function save(list) {
  if (redis) return void (await redis.set(KEY, list));
  if (process.env.VERCEL) {
    throw new Error("Database is not connected. In Vercel, connect Upstash Redis under Storage, then Redeploy.");
  }
  await fs.writeFile(FILE, JSON.stringify(list, null, 2));
}

// Returns a clean product object or null if the input is invalid
export function clean(input) {
  const name = String(input?.name ?? "").trim().slice(0, 120);
  const price = Number(input?.price);
  const category = String(input?.category ?? "");
  const image = String(input?.image ?? "");
  if (!name || !Number.isFinite(price) || price < 0) return null;
  if (!CATEGORIES.includes(category)) return null;
  if (image && !image.startsWith("/api/uploads/") && !/^https:\/\//.test(image)) return null;
  return { name, price: Math.round(price), category, image, inStock: input?.inStock !== false };
}

export async function removeUpload(img) {
  if (typeof img !== "string") return;
  if (img.includes(".blob.vercel-storage.com")) {
    await del(img).catch(() => {});
  } else if (img.startsWith("/api/uploads/")) {
    await fs.unlink(path.join(UPLOAD_DIR, path.basename(img))).catch(() => {});
  }
}

export async function addProduct(data) {
  const list = await getProducts();
  const item = { id: Math.max(0, ...list.map((p) => p.id)) + 1, ...data };
  list.push(item);
  await save(list);
  return item;
}

export async function updateProduct(id, data) {
  const list = await getProducts();
  const i = list.findIndex((p) => p.id === id);
  if (i < 0) return null;
  if (list[i].image && list[i].image !== data.image) await removeUpload(list[i].image);
  list[i] = { id, ...data };
  await save(list);
  return list[i];
}

export async function deleteProduct(id) {
  const list = await getProducts();
  const item = list.find((p) => p.id === id);
  if (!item) return false;
  await removeUpload(item.image);
  await save(list.filter((p) => p.id !== id));
  return true;
}
