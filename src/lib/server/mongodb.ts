import { MongoClient, type Db } from "mongodb";

const cache = globalThis as typeof globalThis & { my2027Mongo?: Promise<Db> };

export function mongoConfigured() {
  return Boolean(process.env.MONGODB_URI?.trim());
}

async function connect(uri: string): Promise<Db> {
  const client = new MongoClient(uri, {
    maxPoolSize: 8, minPoolSize: 0, maxIdleTimeMS: 60000,
    serverSelectionTimeoutMS: 6000, connectTimeoutMS: 6000,
  });
  try {
    await client.connect();
    const name = process.env.MONGODB_DB?.trim();
    const db = name ? client.db(name) : client.db();
    const app = !name && db.databaseName === "test" ? client.db("my2027") : db;
    await Promise.all([
      app.collection("access_codes").createIndex({ codeHash: 1 }, { unique: true }),
      app.collection("access_codes").createIndex({ createdAt: -1 }),
      app.collection("user").createIndex({ email: 1 }, { unique: true }),
      app.collection("session").createIndex({ token: 1 }, { unique: true }),
      app.collection("session").createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
      app.collection("account").createIndex({ providerId: 1, accountId: 1 }, { unique: true }),
      app.collection("support_requests").createIndex({ createdAt: -1 }),
      app.collection("reminder_push").createIndex({ next_at: 1 }),
      app.collection("reminder_push").createIndex({ code_id: 1, device_id: 1 }),
    ]);
    return app;
  } catch (error) {
    await client.close().catch(() => {});
    throw error;
  }
}

// Reuse one pool across requests in a warm Vercel instance. Retry a failed
// connection on the next request instead of retaining a rejected promise.
export async function getMongoDb(): Promise<Db> {
  const uri = process.env.MONGODB_URI?.trim();
  if (!uri) throw new Error("MongoDB is not configured");
  cache.my2027Mongo ??= connect(uri).catch(error => {
    delete cache.my2027Mongo;
    throw error;
  });
  return cache.my2027Mongo;
}

export function mongoAdminError(error: unknown) {
  if (!mongoConfigured()) return "أضف MONGODB_URI في إعدادات الخادم ثم أعد نشر التطبيق.";
  const { code, name } = (error ?? {}) as { code?: number; name?: string };
  if (code === 13) return "تحقق من صلاحية قراءة وكتابة البيانات وإنشاء الفهارس في MongoDB.";
  if (code === 18 || code === 8000 || name === "MongoParseError") {
    return "تحقّق من رابط MONGODB_URI وبيانات مستخدم قاعدة MongoDB.";
  }
  if (code === 11000) return "تعذّر حفظ البيانات بسبب وجود قيمة مكررة في MongoDB.";
  return "تعذّر الاتصال بقاعدة MongoDB. تحقّق من رابط الاتصال وإعدادات الشبكة في Atlas.";
}
