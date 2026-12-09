"use client";

import Link from "next/link";
import { useState } from "react";
import {
  isCompatibleLandlordDecisionNote,
  listCompatibleLandlordNoteOptions,
  type LandlordRequestDecision,
  type LandlordRequestStatus,
  type LandlordResponseNotePresetId,
} from "./config";

export function LandlordResponseForm({
  sessionId,
  requestId,
  applicantAccountId,
  draftId,
  agency,
  revision,
  currentStatus,
  currentNotePreset,
  submitAction,
}: {
  sessionId: string;
  requestId: string;
  applicantAccountId: string;
  draftId: string;
  agency: string;
  revision: number;
  currentStatus: LandlordRequestStatus;
  currentNotePreset: LandlordResponseNotePresetId;
  submitAction: (formData: FormData) => Promise<void>;
}) {
  const initialDecision: LandlordRequestDecision =
    currentStatus === "discrepancy" ? "discrepancy" : "confirmed";
  const initialNote: LandlordResponseNotePresetId = isCompatibleLandlordDecisionNote(
    initialDecision,
    currentNotePreset
  )
    ? currentNotePreset
    : "none";

  const [decision, setDecision] = useState<LandlordRequestDecision>(initialDecision);
  const [notePreset, setNotePreset] = useState<LandlordResponseNotePresetId>(initialNote);

  const compatibleOptions = listCompatibleLandlordNoteOptions(decision);

  function handleDecisionChange(nextDecision: LandlordRequestDecision) {
    setDecision(nextDecision);
    if (!isCompatibleLandlordDecisionNote(nextDecision, notePreset)) {
      setNotePreset("none");
    }
  }

  return (
    <form className="stack" action={submitAction}>
      <input type="hidden" name="sessionId" value={sessionId} />
      <input type="hidden" name="requestId" value={requestId} />
      <input type="hidden" name="applicantAccountId" value={applicantAccountId} />
      <input type="hidden" name="draftId" value={draftId} />
      <input type="hidden" name="agency" value={agency} />
      <input type="hidden" name="revision" value={String(revision)} />

      <fieldset className="review-box stack">
        <legend>
          <strong>Synthetic verification decision</strong>
        </legend>
        <label className="checkbox-field" htmlFor="landlord-decision-confirmed">
          <input
            id="landlord-decision-confirmed"
            name="decision"
            type="radio"
            value="confirmed"
            checked={decision === "confirmed"}
            onChange={() => handleDecisionChange("confirmed")}
          />
          <span>Confirm lease &amp; arrears details</span>
        </label>
        <label className="checkbox-field" htmlFor="landlord-decision-discrepancy">
          <input
            id="landlord-decision-discrepancy"
            name="decision"
            type="radio"
            value="discrepancy"
            checked={decision === "discrepancy"}
            onChange={() => handleDecisionChange("discrepancy")}
          />
          <span>Flag discrepancy</span>
        </label>
      </fieldset>

      <div className="draft-field">
        <label htmlFor="landlord-response-note">Synthetic response note</label>
        <select
          id="landlord-response-note"
          name="notePreset"
          value={notePreset}
          onChange={(event) => setNotePreset(event.target.value as LandlordResponseNotePresetId)}
        >
          {compatibleOptions.map((option) => (
            <option key={option.id} value={option.id}>
              {option.label}
            </option>
          ))}
        </select>
      </div>

      <div className="actions">
        <button className="button" type="submit">
          Save verification decision
        </button>
        <Link className="button secondary" href="/workspace/landlord/requests">
          Back to request list
        </Link>
      </div>
    </form>
  );
}
