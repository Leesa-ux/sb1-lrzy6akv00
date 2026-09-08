import assert from "node:assert/strict";
import { test } from "node:test";
import React, { act } from "react";
import { JSDOM } from "jsdom";

test("four-step provider form gates navigation, preserves edits, and recovers from failed submission", async () => {
  const dom = new JSDOM('<div id="root"></div>', { url: "http://localhost/beauty-pro/apply" });
  for (const key of ["window", "self", "document", "navigator", "HTMLElement", "HTMLInputElement", "Event", "File", "FileList"]) {
    Object.defineProperty(globalThis, key, { configurable: true, value: (dom.window as any)[key] });
  }
  (globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
  dom.window.scrollTo = () => {};
  const oldCreateURL = URL.createObjectURL;
  URL.createObjectURL = () => "blob:test-photo";
  const oldFetch = globalThis.fetch;
  let requests = 0;
  let rejectRequest: (reason: Error) => void = () => {};
  globalThis.fetch = async () => {
    requests++;
    return new Promise<Response>((_, reject) => { rejectRequest = reject; });
  };
  const { createRoot } = await import("react-dom/client");
  const { default: Form } = await import("../../app/beauty-pro/apply/page");
  const root = createRoot(document.getElementById("root")!);
  const visible = () => document.body.textContent || "";
  const button = (label: string) => {
    const element = Array.from(document.querySelectorAll("button")).find(b => b.textContent?.includes(label));
    assert.ok(element, `Missing button: ${label}`);
    return element;
  };
  const click = async (label: string) => { await act(async () => button(label).click()); };
  const fill = async (placeholder: string, value: string) => {
    const input = document.querySelector<HTMLInputElement>(`input[placeholder="${placeholder}"]`);
    assert.ok(input, `Missing input: ${placeholder}`);
    await act(async () => {
      Object.getOwnPropertyDescriptor(dom.window.HTMLInputElement.prototype, "value")!.set!.call(input, value);
      input.dispatchEvent(new dom.window.Event("input", { bubbles: true }));
    });
  };
  try {
    await act(async () => root.render(<Form />));
    await click("Déposer ma candidature");
    await click("Continuer");
    assert.match(visible(), /Prénom requis/);
    assert.equal(requests, 0);
    await fill("Marie", "Test"); await fill("Dupont", "Provider");
    const email = document.querySelector<HTMLInputElement>('input[type="email"]')!;
    await fill(email.placeholder, "provider@example.com");
    await fill("+32 470 00 00 00", "+32 470 00 00 00");
    await fill("1000", "1000");
    assert.equal(document.querySelector<HTMLInputElement>('input[placeholder="Votre commune"]')!.value, "Bruxelles");
    await fill("1000", "4000");
    assert.equal(document.querySelector<HTMLInputElement>('input[placeholder="Votre commune"]')!.value, "Liège");
    await fill("Votre commune", "Localité manuelle");
    await fill("1000", "1000");
    assert.equal(document.querySelector<HTMLInputElement>('input[placeholder="Votre commune"]')!.value, "Localité manuelle");
    await act(async () => { button("Continuer").click(); button("Continuer").click(); });
    assert.ok(button("Braider Expert"), "double Continue must not skip specialties");
    await click("Continuer");
    assert.match(visible(), /Sélectionnez au moins une spécialité/);
    await click("Braider Expert");
    await click("Continuer");
    await click("Continuer");
    assert.match(visible(), /Téléchargez 1 à 3 photos/);
    const upload = document.querySelector<HTMLInputElement>('input[type="file"][multiple]')!;
    await act(async () => {
      Object.defineProperty(upload, "files", { configurable: true, value: [new dom.window.File(["photo"], "photo.jpg", { type: "image/jpeg" })] });
      upload.dispatchEvent(new dom.window.Event("change", { bubbles: true }));
    });
    await click("Continuer");
    await click("Soumettre ma candidature");
    assert.match(visible(), /Consentement obligatoire/);
    await click("Retour"); await click("Retour"); await click("Retour");
    assert.equal(document.querySelector<HTMLInputElement>('input[placeholder="Votre commune"]')!.value, "Localité manuelle");
    await fill(email.placeholder, "a@");
    await click("Continuer");
    assert.match(visible(), /Email valide requis/);
    await fill(email.placeholder, "provider@example.com");
    await click("Continuer"); await click("Continuer"); await click("Continuer");
    const consent = Array.from(document.querySelectorAll("p")).find(p => p.textContent?.startsWith("Missions & disponibilités"))!;
    await act(async () => (consent.parentElement!.parentElement as HTMLElement).click());
    await act(async () => { button("Soumettre ma candidature").click(); button("Soumettre ma candidature").click(); });
    assert.equal(requests, 1, "double submit must produce one request");
    await act(async () => rejectRequest(new Error("Network unavailable")));
    assert.match(visible(), /Envoi impossible/);
    assert.equal(button("Soumettre ma candidature").disabled, false);
  } finally {
    await act(async () => root.unmount());
    globalThis.fetch = oldFetch;
    URL.createObjectURL = oldCreateURL;
    dom.window.close();
  }
});

test("legacy form restores text at step one and cannot skip identity or portfolio validation", async () => {
  const dom = new JSDOM('<div id="root"></div>', { url: "http://localhost/pro/apply" });
  for (const key of ["window", "self", "document", "navigator", "HTMLElement", "HTMLInputElement", "Event", "File", "FileList", "FileReader", "localStorage"]) {
    Object.defineProperty(globalThis, key, { configurable: true, value: (dom.window as any)[key] });
  }
  dom.window.scrollTo = () => {};
  localStorage.setItem("afroe_pro_application", JSON.stringify({ step: 99, values: {
    first_name: "", last_name: "Provider", email: "provider@example.com", phone: "+32 470 00 00 00",
    postal_code: "1000", city: "Brussel", services_offered: [], certifications: "", portfolio: { 0: {} },
  } }));
  const { createRoot } = await import("react-dom/client");
  const { ProApplicationMultiStepForm } = await import("../../src/components/pro/ProApplicationMultiStepForm");
  const root = createRoot(document.getElementById("root")!);
  const click = async () => {
    await act(async () => Array.from(document.querySelectorAll("button")).find(b => b.textContent?.includes("Continuer"))!.click());
  };
  try {
    await act(async () => root.render(<ProApplicationMultiStepForm />));
    assert.match(document.body.textContent!, /Étape 1\/3/);
    await click();
    assert.match(document.body.textContent!, /Prénom requis/);
    const input = document.querySelector<HTMLInputElement>('input[name="first_name"]')!;
    await act(async () => {
      Object.getOwnPropertyDescriptor(dom.window.HTMLInputElement.prototype, "value")!.set!.call(input, "Test");
      input.dispatchEvent(new dom.window.Event("input", { bubbles: true }));
    });
    await click();
    assert.match(document.body.textContent!, /Étape 2\/3/);
    await click();
    assert.match(document.body.textContent!, /Sélectionnez au moins une spécialité/);
    await act(async () => document.querySelector<HTMLInputElement>('input[value="Braider Expert"]')!.click());
    await click();
    assert.match(document.body.textContent!, /Téléchargez 1 à 3 photos/);
  } finally {
    await act(async () => root.unmount());
    dom.window.close();
  }
});
