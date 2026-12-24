// Ejecuta las mismas consultas SQL sobre una base en memoria, sin tocar el dispositivo.
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { DatabaseSync } = require("node:sqlite");
const { readFileSync } = require("node:fs");
const ts = require("typescript");
const db = new DatabaseSync(":memory:");
const adapter = {
  openDatabaseSync: () => ({
    execSync: (sql) => db.exec(sql),
    getAllSync: (sql, ...v) => db.prepare(sql).all(...v),
    runSync: (sql, ...v) => db.prepare(sql).run(...v),
  }),
};
const source = ts.transpileModule(readFileSync("data.ts", "utf8"), {
  compilerOptions: {
    module: ts.ModuleKind.CommonJS,
    target: ts.ScriptTarget.ES2022,
  },
}).outputText;
const api = {};
new Function("exports", "require", source)(api, (id) => {
  assert.equal(id, "expo-sqlite");
  return adapter;
});
const { storage, blank } = api;
test("Creación, edición, aislamiento de usuarios y borrado", () => {
  storage.save("a", {
    ...blank,
    title: " Calle O'Higgins ",
    photo: "foto",
    location: "GPS",
  });
  const [r] = storage.list("a");
  assert.equal(r.title, "Calle O'Higgins");
  assert.equal(r.photo, "foto");
  assert.equal(r.location, "GPS");
  assert.deepEqual(storage.list("b"), []);
  storage.save("b", { ...r, status: "Resuelto" });
  storage.remove("b", r.id);
  assert.equal(storage.list("a")[0].status, "Pendiente");
  storage.save("a", { ...r, status: "Resuelto" });
  assert.deepEqual(storage.list("a"), [{ ...r, status: "Resuelto" }]);
  storage.remove("a", r.id);
  assert.deepEqual(storage.list("a"), []);
});

test("Supabase Auth simulado: configuración, confirmación, ingreso y salida", async () => {
  const auth = {};
  let closed = false;
  const sdk = {
    createClient: () => ({
      auth: {
        signUp: async () => ({ data: { session: null } }),
        signInWithPassword: async ({ email }) => ({
          data: { session: { user: { id: "uuid", email } } },
        }),
        signOut: async () => {
          closed = true;
        },
      },
    }),
  };
  const env = {};
  const js = ts.transpileModule(readFileSync("auth.ts", "utf8"), {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
    },
  }).outputText;
  new Function("exports", "require", "process", js)(
    auth,
    (id) => (id === "@supabase/supabase-js" ? sdk : {}),
    { env },
  );
  const email = "test@example.com";
  await assert.rejects(
    auth.access(email, "password", false),
    /Falta configurar/,
  );
  env.EXPO_PUBLIC_SUPABASE_URL = "https://example.com";
  env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY = "demo";
  assert.equal(await auth.access(email, "password", true), null);
  assert.deepEqual(await auth.access(email, "password", false), {
    id: "uuid",
    name: email,
  });
  await auth.logout();
  assert.ok(closed);
});
