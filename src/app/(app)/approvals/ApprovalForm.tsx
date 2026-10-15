"use client";

import { useActionState, useState } from "react";
import { approveTimesheetAction, rejectTimesheetAction, type ApprovalFormState } from "./actions";

const initial: ApprovalFormState = {};

export default function ApprovalForm({ timesheetId }: { timesheetId: string }) {
  const [comment, setComment] = useState("");
  const [approveState, approveFormAction, approvePending] = useActionState(approveTimesheetAction, initial);
  const [rejectState, rejectFormAction, rejectPending] = useActionState(rejectTimesheetAction, initial);

  return (
    <div className="space-y-2 w-full">
      <textarea
        value={comment}
        onChange={(e) => setComment(e.target.value)}
        placeholder="Comment (required to reject)"
        rows={2}
        className="inp w-full"
      />
      {(approveState.error || rejectState.error) && (
        <p className="text-sm text-red-600 dark:text-red-400">{approveState.error || rejectState.error}</p>
      )}
      <div className="flex gap-2">
        <form action={approveFormAction}>
          <input type="hidden" name="timesheetId" value={timesheetId} />
          <input type="hidden" name="comment" value={comment} />
          <button type="submit" disabled={approvePending || rejectPending} className="btn">
            {approvePending ? "Approving..." : "Approve"}
          </button>
        </form>
        <form action={rejectFormAction}>
          <input type="hidden" name="timesheetId" value={timesheetId} />
          <input type="hidden" name="comment" value={comment} />
          <button type="submit" disabled={approvePending || rejectPending} className="btn-danger">
            {rejectPending ? "Rejecting..." : "Reject"}
          </button>
        </form>
      </div>
    </div>
  );
}
