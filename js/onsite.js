window.FRG = window.FRG || {};

/**
 * FRG.Onsite: jobs done where the machine is, not in bay 1. A job template's `site` names a place in SITES; the
 * work order then says where to go, the goal arrow points there, bay 1 stays empty, and walking up to the machine
 * at that place opens the job (a spot added through FRG.World.setExtraSpots in game.js).
 *   SITES[id]      { name (for "at the fire hall"), short (a label), map, at: [x, y] (the work spot), r, who?: the
 *                  customers it applies to (others bring the machine to the garage), decor?: a piece drawn only
 *                  while the job is open }
 *   site(job)      the site of a job (an order or FRG.Jobs.current()), or null for bay 1
 *   where(job)     "bay 1" or "the fire hall" ...
 *   spots(mapId)   the work spot for the job in hand, if it is on this map
 * Loaded after guide.js and phone.js (adds a goal rule and a text).
 */
FRG.Onsite = (function () {
  const SITES = {
    firehall: { name: "the fire hall", short: "Fire truck", map: "in_firehall", at: [4.6, 3.2], r: 1.4 },
    arena: { name: "the arena", short: "Ice resurfacer", map: "in_arena", at: [10.7, 4.1], r: 1.2 },
    farm: { name: "Coldwell Farm", short: "Gail's tractor", map: "farm", at: [13, 12.5], r: 1.3, who: ["coldwell"] },
    farmYard: { name: "Coldwell Farm", short: "Log splitter", map: "farm", at: [20, 9.6], r: 1.3, who: ["coldwell"],
      decor: { sprite: "splitter", x: 19, y: 8, w: 2, d: 1 } },
    schoolLot: { name: "the school bus lot", short: "School bus", map: "fundy", at: [21.5, 26.6], r: 1.3 },
    wharf: { name: "the wharf", short: "Outboard motor", map: "fundy", at: [30.3, 42.6], r: 1.2 }
  };
  const tplOf = (o) => (o && (o.t || (FRG.JobData && FRG.JobData.get(o.tpl)))) || null;
  function siteId(o) {
    const t = tplOf(o), S = t && t.site && SITES[t.site];
    if (!S) return null;
    if (S.who && S.who.indexOf(o.customer || (o.cust && o.cust.id)) < 0) return null;
    return t.site;
  }
  const site = (o) => { const id = siteId(o); return id ? SITES[id] : null; };
  const where = (o) => { const S = site(o); return S ? S.name : "bay 1"; };
  const active = () => (FRG.Jobs ? FRG.Jobs.current() : null);

  function spots(mapId) {
    const a = active(), S = site(a);
    if (!S || S.map !== mapId) return [];
    return [{ id: "onsite", x: S.at[0], y: S.at[1], r: S.r || 1.2, label: S.short, verb: "work on the job", use: () => FRG.Jobs.work() }];
  }

  // the machine's own "look" spot steps aside while its job is open there
  function hideWhileOpen(mapId, spotId, siteName) {
    const M = FRG.Maps[mapId], sp = M && (M.spots || []).find((s) => s.id === spotId);
    if (!sp) return;
    const was = sp.when;
    sp.when = () => siteId(active()) !== siteName && (!was || was());
  }
  hideWhileOpen("in_firehall", "truck", "firehall");

  // a piece that is only there while its job is open (the splitter in the farm yard)
  for (const [id, S] of Object.entries(SITES)) {
    if (!S.decor) continue;
    const M = FRG.Maps[S.map];
    if (!M || !M.decor) continue;
    const base = M.decor;
    M.decor = () => base().concat(siteId(active()) === id ? [Object.assign({ block: true }, S.decor)] : []);
  }

  // the goal arrow: "Finish the job at the fire hall: ..."
  if (FRG.Guide) FRG.Guide.RULES.unshift([/Finish the job at /i, () => { const S = site(active()); return S ? { map: S.map, at: S.at } : { map: "garage", spot: "bay" }; }]);

  // a text the first time a job takes you out of the garage
  if (FRG.Phone) FRG.Phone.MSGS.push({ id: "onsite", from: "ainsley", when: () => !!site(active()),
    text: () => `Some machines are too big to bring in, or easier to fix where they are. Take your tools to ${where(active())}. The arrow shows the way.` });

  return { SITES, site, siteId, where, spots };
})();
