import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const html = readFileSync(join(root, "index.html"), "utf8");
const js = readFileSync(join(root, "script.js"), "utf8");
const css = readFileSync(join(root, "style.css"), "utf8");

test("one h1", () => {
  assert.equal((html.match(/<h1[\s>]/g) || []).length, 1);
});

test("title and description lengths", () => {
  const title = html.match(/<title>([^<]*)<\/title>/)[1];
  assert.ok(title.length >= 30 && title.length <= 60, "title " + title.length);
  const desc = html.match(/<meta name="description" content="([^"]*)"/)[1];
  assert.ok(desc.length >= 120 && desc.length <= 160, "description " + desc.length);
});

test("canonical matches og:url", () => {
  const canon = html.match(/<link rel="canonical" href="([^"]+)"/)[1];
  const og = html.match(/<meta property="og:url" content="([^"]+)"/)[1];
  assert.equal(canon, og);
});

test("every image has alt, width and height", () => {
  for (const tag of html.match(/<img\b[^>]*>/g)) {
    assert.match(tag, /\balt="/, tag);
    assert.match(tag, /\bwidth="\d+"/, tag);
    assert.match(tag, /\bheight="\d+"/, tag);
  }
});

test("local assets exist", () => {
  const refs = [...html.matchAll(/(?:src|href)="([^"#:]+)"/g)].map((m) => m[1]).filter((r) => !r.startsWith("//"));
  const cssRefs = [...css.matchAll(/url\("([^"]+)"\)/g)].map((m) => m[1]);
  for (const r of [...refs, ...cssRefs, "assets/vendor/three.bundle.js", "og.jpg", "robots.txt", "sitemap.xml"]) {
    assert.ok(existsSync(join(root, r)), "missing " + r);
  }
});

test("no placeholder text or invented contacts", () => {
  const all = html + js;
  assert.doesNotMatch(all, /lorem|TODO|FIXME|example\.com/i);
  const emails = new Set(all.match(/[\w.+-]+@[\w-]+\.[\w.]+/g));
  assert.deepEqual([...emails], ["info@compassdigital.space"]);
  const phones = (all.match(/\+?94\s?\d{2}\s?\d{3}\s?\d{4}|94763651998/g) || []).map((p) => p.replace(/\D/g, ""));
  for (const p of phones) assert.equal(p, "94763651998");
});

test("no prices shown", () => {
  assert.doesNotMatch(html, /\b(Rs\.?|LKR|USD|\$)\s?\d/);
});

test("JSON-LD parses", () => {
  const block = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1];
  const data = JSON.parse(block);
  assert.ok(data["@graph"].length >= 2);
});

test("3D start call comes after every top-level const", () => {
  const lastConst = [...js.matchAll(/^const /gm)].pop().index;
  const startCall = [...js.matchAll(/^start\(\);\s*$/gm)].pop();
  assert.ok(startCall, "start(); call missing");
  assert.ok(startCall.index > lastConst, "start() runs before a const is defined");
});

test("order form ends in WhatsApp and email, no payment", () => {
  assert.match(html, /data-wa href="https:\/\/wa\.me\/94763651998"/);
  assert.match(html, /data-mail href="mailto:info@compassdigital\.space"/);
  assert.doesNotMatch(html, /checkout|card number|pay now/i);
});
