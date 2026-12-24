import { ACCOUNTS, GOAL, balances, firstDays, money, spendByCategory, suggestBudget, totalOut } from "./data";

// The numbers in the landing's four small drawings (FeaturePieces.js), from the same payments as
// the app, so they always match it. `months` is buildMonths(today): this month, then the last three.

export const GOAL_TILES = 25;   // a square of them, five by five

export function featureData(months, today = new Date()) {
  const whole = (n) => money(n, { whole: true });

  // groceries over the last three full months, and the budget suggested from them
  const past = months.slice(1).reverse().map((m) => ({ short: m.short, total: spendByCategory(m).find((c) => c.id === "groceries")?.total || 0 }));
  const suggested = suggestBudget(months, "groceries"), top = Math.max(suggested, ...past.map((p) => p.total)) || 1;

  // this month so far against the same days of the last one, on one scale: the longer of this
  // month so far and all of last month
  const day = today.getDate(), [now, last] = months, same = firstDays(last, day);
  const spent = totalOut(now), before = totalOut(same), all = totalOut(last), scale = Math.max(spent, all) || 1;

  const have = balances(months, today);
  return {
    budget: { bars: past.map((p) => ({ short: p.short, share: p.total / top })), line: suggested / top, amount: whole(suggested) },
    compare: {
      now: { label: day === 1 ? `${now.short} 1` : `${now.short} 1–${day}`, amount: whole(spent), share: spent / scale },
      last: { label: day === 1 ? `${last.short} 1` : same.range, amount: whole(before), share: before / scale, rest: (all - before) / scale },
    },
    accounts: ACCOUNTS.map((a) => ({ id: a.id, name: a.name, amount: money(have[a.id]) })),
    goal: { filled: Math.min(GOAL_TILES, Math.round((GOAL.saved / GOAL.target) * GOAL_TILES)), saved: whole(GOAL.saved), target: whole(GOAL.target), payday: whole(GOAL.payday) },
  };
}
