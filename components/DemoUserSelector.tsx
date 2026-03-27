"use client";

import { useEffect, useState } from "react";
import { useAppStore } from "@/store/useAppStore";
import { fetchPersonas } from "@/lib/data";
import type { Persona } from "@/types";

export default function DemoUserSelector() {
  const [personas, setPersonas] = useState<Persona[]>([]);
  const { demoUserId, setDemoUserId } = useAppStore();

  useEffect(() => {
    fetchPersonas().then(setPersonas).catch(console.error);
  }, []);

  if (personas.length === 0) return null;

  return (
    <div className="fixed top-3 right-3 z-50">
      <select
        value={demoUserId}
        onChange={(e) => setDemoUserId(e.target.value)}
        className="text-xs bg-background border rounded-md px-2 py-1.5 shadow-sm text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
        title="Demo kullanıcı seç (jüri demosu için)"
      >
        {personas.map((p) => (
          <option key={p.user_id} value={p.user_id}>
            {p.user_id} · {p.risk_profile} · {p.age}y
          </option>
        ))}
      </select>
    </div>
  );
}
