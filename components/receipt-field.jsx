"use client";

import { useEffect, useId, useState } from "react";
import { maxReceiptBytes } from "../lib/receipts.js";

export function receiptUrl(id) {
  return "/api/receipts?" + new URLSearchParams({ id });
}

export async function uploadReceipt(file) {
  const response = await fetch("/api/receipts", { method: "POST", headers: { "Content-Type": file.type }, body: file });
  const result = await response.json().catch(() => null);
  if (!response.ok || !result?.id) throw new Error(result?.error || "Could not upload the receipt.");
  return result.id;
}

export function removeUnusedReceipt(id) {
  if (id) void fetch(receiptUrl(id), { method: "DELETE", keepalive: true }).catch(() => {});
}

async function prepareReceipt(file) {
  if (file.size > 25 * 1024 * 1024) throw new Error("Pick a photo under 25 MB.");
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    const ratio = Math.min(1, 1800 / Math.max(image.naturalWidth, image.naturalHeight));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(image.naturalWidth * ratio));
    canvas.height = Math.max(1, Math.round(image.naturalHeight * ratio));
    const context = canvas.getContext("2d");
    context.fillStyle = "#fff";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise(resolve => canvas.toBlob(resolve, "image/jpeg", 0.84));
    if (!blob || blob.size > maxReceiptBytes) throw new Error("The photo is too large. Try a smaller photo.");
    return blob;
  } finally { URL.revokeObjectURL(url); }
}

export function ReceiptField({ receiptId, file, onFile, onRemove, busy, onPreparing }) {
  const id = useId();
  const [error, setError] = useState("");
  const [preview, setPreview] = useState("");

  useEffect(() => {
    if (!file) { setPreview(""); return; }
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  async function select(event) {
    const picked = event.target.files?.[0];
    event.target.value = "";
    if (!picked) return;
    setError("");
    onPreparing(true);
    try { onFile(await prepareReceipt(picked)); }
    catch (error) { setError(error instanceof DOMException ? "This photo could not be opened. Try a JPEG or PNG." : error.message); }
    finally { onPreparing(false); }
  }

  return <div className="stack receipt-field">
    <p className="font-semibold">Receipt photo <span className="hint">Optional</span></p>
    {preview && <img className="receipt-preview" src={preview} alt="Selected receipt photo" />}
    {!file && receiptId && <a className="back-link" href={receiptUrl(receiptId)} target="_blank" rel="noreferrer">Open attached receipt</a>}
    <div className="flex flex-wrap gap-2">
      <label className="button secondary receipt-picker" htmlFor={id}>{file || receiptId ? "Replace photo" : "Add receipt photo"}
        <input className="sr-only" id={id} type="file" accept="image/*" disabled={busy} onChange={select} />
      </label>
      {(file || receiptId) && <button className="button secondary" type="button" disabled={busy} onClick={onRemove}>Remove photo</button>}
    </div>
    {error && <p className="error" role="alert">{error}</p>}
  </div>;
}
