"use client";

import { useRef, useState, type Dispatch, type SetStateAction } from "react";
import { Check, Loader2, MapPin } from "lucide-react";
import {
  cleanPostalCodeInput,
  INDIAN_STATES,
  POSTAL_CODE_ERROR,
  POSTAL_CODE_PATTERN,
  type PinCodeInfo,
} from "@/lib/customerValidation";
import type { CustomerDetails } from "@/types";

type AddressField = "postalCode" | "address" | "locality" | "city" | "state";
type LookupStatus = "idle" | "loading" | "found" | "not_found" | "error";

const inputClass =
  "mt-2 w-full px-3 py-2.5 bg-neutral-950 border border-neutral-700 text-white outline-none focus:border-yellow-400";
const labelClass = "block text-xs font-mono uppercase text-neutral-400";

/**
 * Delivery address with PIN code lookup. Entering all 6 digits of a PIN fills in
 * City and State (through /api/pincode). Every field stays editable, and a value
 * the customer typed is never overwritten: a "Use …" suggestion is shown instead.
 */
export default function AddressFields({
  details,
  setDetails,
}: {
  details: CustomerDetails;
  setDetails: Dispatch<SetStateAction<CustomerDetails>>;
}) {
  const [pinInfo, setPinInfo] = useState<PinCodeInfo | null>(null);
  const [status, setStatus] = useState<LookupStatus>("idle");
  const [statusPin, setStatusPin] = useState("");
  const [message, setMessage] = useState("");
  // City/state as last filled from a PIN: if the field still holds that value it was
  // not edited by hand, so a new PIN may replace it.
  const [autoFilled, setAutoFilled] = useState<{ city: string; state: string }>({ city: "", state: "" });
  const pending = useRef<AbortController | null>(null);
  const cache = useRef(new Map<string, PinCodeInfo>());

  function applyPinInfo(info: PinCodeInfo) {
    const previous = autoFilled;
    setDetails((current) => {
      const untouched = (value: string | undefined, auto: string) => !value?.trim() || value === auto;
      return {
        ...current,
        city: untouched(current.city, previous.city) ? info.city : current.city,
        state: untouched(current.state, previous.state) ? info.state : (current.state ?? ""),
      };
    });
    setAutoFilled({ city: info.city, state: info.state });
    setPinInfo(info);
    setStatus("found");
    setStatusPin(info.pin);
    setMessage("");
  }

  async function lookUp(pin: string) {
    pending.current?.abort();
    const cached = cache.current.get(pin);
    if (cached) {
      applyPinInfo(cached);
      return;
    }
    const controller = new AbortController();
    pending.current = controller;
    setStatus("loading");
    setStatusPin(pin);
    setMessage("");
    try {
      const response = await fetch(`/api/pincode/${pin}`, { signal: controller.signal });
      const data = await response.json().catch(() => ({}));
      if (controller.signal.aborted) return;
      if (response.ok) {
        cache.current.set(pin, data as PinCodeInfo);
        applyPinInfo(data as PinCodeInfo);
      } else {
        setStatus(response.status === 404 ? "not_found" : "error");
        setMessage(data.error || "Could not look up this PIN code. Please enter your city and state.");
      }
    } catch {
      if (controller.signal.aborted) return; // replaced by a newer PIN
      setStatus("error");
      setMessage("Could not look up this PIN code right now. Please enter your city and state.");
    }
  }

  function update(field: AddressField, value: string) {
    if (field === "postalCode") {
      const pin = cleanPostalCodeInput(value);
      setDetails((current) => ({ ...current, postalCode: pin }));
      // Look up only once all 6 digits are in; a shorter PIN cancels any lookup.
      if (POSTAL_CODE_PATTERN.test(pin)) {
        if (pin !== statusPin || status === "error") void lookUp(pin);
      } else {
        pending.current?.abort();
        setStatus("idle");
        setStatusPin("");
        setMessage("");
      }
      return;
    }
    setDetails((current) => ({ ...current, [field]: value }));
  }

  const pinMatches = pinInfo !== null && pinInfo.pin === details.postalCode;
  const pinIncomplete = details.postalCode.length > 0 && details.postalCode.length < 6;
  const pinInvalid = details.postalCode.length === 6 && !POSTAL_CODE_PATTERN.test(details.postalCode);
  const showStatus = statusPin === details.postalCode;

  /** "From PIN code" when the value came from the lookup; "Use X" when the customer typed something else. */
  function pinHint(field: "city" | "state") {
    if (!pinMatches) return null;
    const suggested = pinInfo[field];
    const value = details[field] ?? "";
    if (value === suggested) {
      return (
        <span className="mt-1 flex items-center gap-1 normal-case text-[11px] text-emerald-400">
          <Check className="h-3 w-3" /> Filled from PIN code. You can change it.
        </span>
      );
    }
    return (
      <button
        type="button"
        onClick={() => setDetails((current) => ({ ...current, [field]: suggested }))}
        className="mt-1 block normal-case text-[11px] text-yellow-400 underline-offset-2 hover:underline"
      >
        PIN {pinInfo.pin} is in {suggested}. Use it
      </button>
    );
  }

  return (
    <fieldset className="space-y-4 border-t border-neutral-800 pt-4">
      <legend className="flex items-center gap-1.5 text-xs font-mono uppercase text-neutral-500">
        <MapPin className="h-3.5 w-3.5" /> Delivery address
      </legend>

      <label className={labelClass}>
        PIN code (6 digits)
        <div className="relative">
          <input
            name="postalCode"
            type="text"
            inputMode="numeric"
            autoComplete="postal-code"
            pattern="[1-9]\d{5}"
            title={POSTAL_CODE_ERROR}
            required
            value={details.postalCode}
            onChange={(event) => update("postalCode", event.target.value)}
            aria-describedby="pin-status"
            className={`${inputClass} font-mono tracking-wider ${pinIncomplete || pinInvalid ? "border-yellow-400/60" : ""}`}
          />
          {showStatus && status === "loading" && (
            <Loader2 className="absolute right-3 top-1/2 mt-1 h-4 w-4 -translate-y-1/2 animate-spin text-neutral-400" aria-hidden />
          )}
        </div>
        <span id="pin-status" aria-live="polite" className="mt-1 block normal-case text-[11px]">
          {pinIncomplete && <span className="text-yellow-400">{details.postalCode.length}/6 digits</span>}
          {pinInvalid && <span className="text-yellow-400">{POSTAL_CODE_ERROR}</span>}
          {showStatus && status === "loading" && <span className="text-neutral-400">Looking up your PIN code…</span>}
          {showStatus && status === "found" && pinInfo && (
            <span className="text-emerald-400">
              {pinInfo.city}, {pinInfo.state}
            </span>
          )}
          {showStatus && (status === "not_found" || status === "error") && <span className="text-yellow-400">{message}</span>}
        </span>
      </label>

      <label className={labelClass}>
        House no. / street address
        <input
          name="address"
          type="text"
          autoComplete="address-line1"
          required
          maxLength={300}
          value={details.address}
          onChange={(event) => update("address", event.target.value)}
          className={inputClass}
        />
      </label>

      <label className={labelClass}>
        Apartment / area / locality <span className="normal-case text-neutral-600">(optional)</span>
        <input
          name="locality"
          type="text"
          autoComplete="address-line2"
          list={pinMatches && pinInfo.localities.length > 0 ? "pin-localities" : undefined}
          maxLength={200}
          value={details.locality ?? ""}
          onChange={(event) => update("locality", event.target.value)}
          className={inputClass}
        />
        {pinMatches && (
          <datalist id="pin-localities">
            {pinInfo.localities.map((name) => (
              <option key={name} value={name} />
            ))}
          </datalist>
        )}
      </label>

      <div className="grid gap-4 sm:grid-cols-2">
        <label className={labelClass}>
          City / district
          <input
            name="city"
            type="text"
            autoComplete="address-level2"
            required
            maxLength={120}
            value={details.city}
            onChange={(event) => update("city", event.target.value)}
            className={inputClass}
          />
          {pinHint("city")}
        </label>
        <label className={labelClass}>
          State
          <input
            name="state"
            type="text"
            autoComplete="address-level1"
            list="indian-states"
            required
            maxLength={80}
            value={details.state ?? ""}
            onChange={(event) => update("state", event.target.value)}
            className={inputClass}
          />
          <datalist id="indian-states">
            {INDIAN_STATES.map((state) => (
              <option key={state} value={state} />
            ))}
          </datalist>
          {pinHint("state")}
        </label>
      </div>
    </fieldset>
  );
}
