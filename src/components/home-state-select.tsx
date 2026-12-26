"use client";

import { useRouter } from "next/navigation";

export function HomeStateSelect({ states }: { states: { code: string; state: string }[] }) {
  const router = useRouter();
  return (
    <select id="home-state" name="state" aria-describedby="home-state-hint" defaultValue="" onChange={(event) => {
      if (event.currentTarget.value) router.push(`/pilot/sign-up?state=${encodeURIComponent(event.currentTarget.value)}&topic=rent`);
    }}>
      <option value="">All states</option>
      {states.map(({ code, state }) => <option key={code} value={code}>{state}</option>)}
    </select>
  );
}
