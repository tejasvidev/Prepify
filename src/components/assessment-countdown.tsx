"use client";

import { useEffect, useRef, useState } from "react";
import { submitAssessmentAttempt } from "@/app/assessments/actions";

export function AssessmentCountdown({ attemptId, expiresAt }: { attemptId: string; expiresAt: string }) {
  const deadline = new Date(expiresAt).getTime();
  const [remaining, setRemaining] = useState<number | null>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const submittedRef = useRef(false);
  useEffect(() => {
    const tick = () => {
      const current = Math.max(0, deadline - Date.now());
      setRemaining(current);
      if (current === 0 && !submittedRef.current) {
        submittedRef.current = true;
        formRef.current?.requestSubmit();
      }
    };
    tick();
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, [deadline]);
  const seconds = Math.floor((remaining ?? 0) / 1000);
  const time = `${Math.floor(seconds / 60).toString().padStart(2, "0")}:${(seconds % 60).toString().padStart(2, "0")}`;
  return <div><p aria-live="polite" className={remaining !== null && remaining <= 60_000 ? "font-semibold text-red-700" : "font-semibold text-[var(--brand)]"}>Time remaining: {remaining === null ? "--:--" : time}</p><form ref={formRef} action={submitAssessmentAttempt} hidden><input type="hidden" name="attemptId" value={attemptId} /></form></div>;
}
