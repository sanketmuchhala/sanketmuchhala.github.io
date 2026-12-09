"use client";

import { useEffect, useState } from "react";

/** Live clock for the footer, fixed to the home timezone. */
export function LocalTime() {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 30_000);
    return () => clearInterval(id);
  }, []);

  const time = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/New_York",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZoneName: "short",
  }).format(now);

  return (
    <span className="tabular-nums" suppressHydrationWarning>
      New York · {time}
    </span>
  );
}
