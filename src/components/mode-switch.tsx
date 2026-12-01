"use client";

import { useSyncExternalStore } from "react";
import { DayIcon, NightIcon } from "@/components/icons";
import { changeService, type Service } from "@/lib/theme";
import { Action } from "@/components/ui/action";

/** The page's attribute is the source of truth, so what is read here is exactly what is painted. */
function subscribe(onChange: () => void) {
  const watcher = new MutationObserver(onChange);
  watcher.observe(document.documentElement, { attributes: true, attributeFilter: ["data-service"] });
  return () => watcher.disconnect();
}
const read = (): Service => (document.documentElement.dataset.service === "night" ? "night" : "day");

/** Switch between day service and night service. The server cannot know which, so it renders day and the client corrects it. */
export function ModeSwitch() {
  const service = useSyncExternalStore(subscribe, read, () => "day" as Service);
  const target: Service = service === "day" ? "night" : "day";
  return (
    <Action
      look="quiet"
      size="sm"
      aria-label={`Switch to ${target} service`}
      onClick={(e) => {
        // The new service spreads from the middle of the button that was pressed.
        const box = e.currentTarget.getBoundingClientRect();
        changeService(target, { x: box.left + box.width / 2, y: box.top + box.height / 2 });
      }}
    >
      {service === "day" ? <NightIcon className="size-4" /> : <DayIcon className="size-4" />}
      <span className="hidden sm:inline">{service === "day" ? "Night service" : "Day service"}</span>
    </Action>
  );
}
