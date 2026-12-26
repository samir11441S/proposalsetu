export const YEARS = [
  { year: 1, ngo: [400, 240], firm: [100, 360], ent: [0, 0], stated: 132000 },
  { year: 2, ngo: [3000, 300], firm: [1500, 480], ent: [15, 12000], stated: 1800000 },
  { year: 3, ngo: [10000, 480], firm: [6000, 700], ent: [150, 15000], stated: 11250000 },
  { year: 4, ngo: [22000, 700], firm: [16000, 950], ent: [550, 18000], stated: 40500000 },
  { year: 5, ngo: [40000, 900], firm: [30000, 1200], ent: [1400, 20000], stated: 100000000 },
] as const;
export const projection = () => YEARS.map((y) => ({ ...y, revenue: y.ngo[0] * y.ngo[1] + y.firm[0] * y.firm[1] + y.ent[0] * y.ent[1] }));
export const LAUNCH = { taka: 2440, usd: 20, rate: 122, costUsd: 5 };
export const grossMargin = () => (LAUNCH.usd - LAUNCH.costUsd) / LAUNCH.usd;
