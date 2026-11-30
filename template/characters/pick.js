/* Character casting: which library model a character gets. Loaded by the page (template/characters/glb-chars.js) AND evaluated by Node
   (tools/themes.mjs) so the build embeds exactly the models the page will pick.

   look   = a character's look as the kit sees it: { model?, tags?, outfit?, headgear?, hairStyle?, beard?, holds?, body?, hair?, skin?, name? }
   pool   = catalog entries of the theme's packs [{ id, pack, kind, tags }]      extra = catalog entries reachable only by an explicit look.model
   Rules: look.model ("pack/Model" or just "Model") wins. Otherwise score each model by shared tags (explicit look.tags count triple, tags
   derived from the look count once), skip non-human models (animals, monsters, robots, skeletons...) unless a tag asks for them, then pick
   among the best by a stable hash of the look, so the same character always gets the same model. */
(function (root) {
  const hash = (s) => { let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return Math.abs(h); };

  function derived(L) {
    const w = [], has = (v, ...a) => a.includes(v);
    if (has(L.outfit, "armor") || has(L.headgear, "crown", "kirita", "helmet", "peacock")) w.push("knight", "armor", "king", "warrior");
    if (has(L.outfit, "robe", "ascetic", "dhoti") || has(L.hairStyle, "jata") || L.beard === "long") w.push("mage", "wizard", "elder", "robe");
    if (has(L.holds, "bow", "warrow")) w.push("archer", "ranger", "rogue");
    if (has(L.holds, "mace", "sword", "trishul")) w.push("warrior");
    if (!w.length) w.push("hero", "casual", "everyman");
    return w;
  }

  function pick(look, pool, extra) {
    const L = look || {};
    if (L.model) {
      const all = (pool || []).concat(extra || []);
      const m = all.find((x) => x.id === L.model) || all.find((x) => x.id.endsWith("/" + L.model));
      if (m) return m;
    }
    const explicit = new Set(L.tags || []), der = derived(L);
    const humanOnly = (m) => !m.tags.includes("nonhuman") || m.tags.some((t) => t !== "nonhuman" && explicit.has(t));
    let cands = (pool || []).filter((m) => m.kind !== "static" && humanOnly(m));
    if (!cands.length) cands = (pool || []).filter(humanOnly);
    if (!cands.length) return null;
    const score = (m) => m.tags.reduce((s, t) => s + (explicit.has(t) ? 3 : der.includes(t) ? 1 : 0), 0);
    const best = Math.max(...cands.map(score));
    const top = cands.filter((m) => score(m) === best).sort((a, b) => (a.id < b.id ? -1 : 1));
    return top[hash(L.name || [L.body, L.hair, L.skin, L.outfit, L.headgear].join("|")) % top.length];
  }
  root.CHARPICK = { pick, derived, hash };
})(typeof window !== "undefined" ? window : globalThis);
