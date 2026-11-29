// =====================================================================
// Timer traction — écran d'un combat de boss (mode « Base stellaire »)
//
// window.TTCombatUI.mount(el, options) dessine un combat et remonte les ordres choisis.
// options : { fight, title, names, art(type), bossArt, escapeHtml, onRound(ordres), onAbandon() }
// Rien n'est enregistré ici : la sélection en cours reste en mémoire, game.js garde le combat.
// =====================================================================
(() => {
  'use strict';
  const CB = () => window.TTCombat;

  const LABELS = {
    tir: 'Tirer', esquive: 'Esquiver', proteger: 'Protéger', charger: 'Charger', commander: 'Commander',
    bombarder: 'Bombarder', rempart: 'Rempart', reparer: 'Réparer',
  };
  const num = v => String(v).replace('.', ',');
  const less = k => Math.round((1 - k) * 100);

  // Aide d'une action, déduite des règles (pas de chiffres recopiés)
  function help(squad, action) {
    const d = CB().TYPES[squad.type].actions[action];
    if (action === 'tir') {
      if (squad.charged) return `Tir chargé ×${num(CB().RULES.chargeMult)}, perce le bouclier`;
      return d.mult < 1 ? 'Tir faible' : 'Dégâts normaux';
    }
    const parts = [];
    if (d.mult !== undefined) parts.push(`Dégâts ×${num(d.mult)}`);
    if (d.pierce) parts.push('perce le bouclier');
    if (d.reload) parts.push('recharge 1 manche');
    if (d.charge) parts.push(`Prochain tir ×${num(CB().RULES.chargeMult)}`);
    if (d.command) parts.push('Un ordre de plus ensuite');
    if (d.heal) parts.push(`Rend ${Math.round(d.heal * 100)} % à la plus abîmée`);
    if (d.own === 0) parts.push('Aucun dégât subi, ne tire pas');
    else if (d.own !== undefined) parts.push(`encaisse ${less(d.own)} % de moins`);
    if (d.fleet !== undefined) parts.push(`Toute la flotte subit ${less(d.fleet)} % de moins`);
    return parts.join(' ; ');
  }
  function comboHelp(d) {
    const parts = [];
    if (d.mult) parts.push(`dégâts ×${num(d.mult)}`);
    if (d.pierce) parts.push('perce le bouclier');
    if (d.healAll) parts.push(`soigne ${Math.round(d.healAll * 100)} %`);
    if (d.fleet !== undefined) parts.push(`flotte −${less(d.fleet)} % de dégâts`);
    if (d.command) parts.push('un ordre de plus ensuite');
    return parts.join(', ');
  }

  function intentText({ kind, target }, names) {
    return {
      repos: '😮‍💨 Il reprend son souffle',
      bouclier: '🛡 Bouclier levé : tes tirs sont presque bloqués',
      charge: '⏳ Il charge une attaque dévastatrice',
      salve: `⚠ Il vise tes ${(names[target] || '').toLowerCase()}`,
      barrage: '⚠ Barrage sur toute la flotte',
      nova: '💥 Nova imminente sur toute la flotte',
    }[kind];
  }

  // ---------- Sélection de la manche en cours ----------
  let sel = { key: null, actions: {}, combos: [] };
  const keyOf = f => `${f.bossId}|${f.seed}|${f.round}`;
  const orders = () => [
    ...sel.combos.map(combo => ({ combo })),
    ...Object.entries(sel.actions).map(([type, action]) => ({ type, action })),
  ];
  const spent = () => sel.combos.length * 2 + Object.keys(sel.actions).length;
  const inCombo = type => sel.combos.some(id => CB().COMBOS[id].pair.includes(type));

  function toggleOrder(f, type, action) {
    if (sel.actions[type] === action) delete sel.actions[type];
    else if (!inCombo(type) && (type in sel.actions || spent() < CB().maxOrders(f))) sel.actions[type] = action;
  }
  function toggleCombo(f, id) {
    if (sel.combos.includes(id)) { sel.combos = sel.combos.filter(c => c !== id); return; }
    const pair = CB().COMBOS[id].pair;
    const freed = pair.filter(t => t in sel.actions).length; // les ordres de la paire sont remplacés
    if (pair.some(inCombo) || spent() - freed + 2 > CB().maxOrders(f)) return;
    pair.forEach(t => delete sel.actions[t]);
    sel.combos.push(id);
  }

  // ---------- Rendu ----------
  function squadHtml(f, s, o, legal, left) {
    const rules = CB().TYPES[s.type];
    const dead = s.hp <= 0;
    const remaining = Math.ceil(s.count * s.hp - 1e-9);
    const pct = Math.round(s.hp * 100);
    const combo = inCombo(s.type);
    const buttons = Object.keys(rules.actions).map(a => {
      const on = sel.actions[s.type] === a;
      const allowed = !dead && !combo && legal?.actions.includes(a) && (on || s.type in sel.actions || left > 0);
      const text = help(s, a);
      return `<button data-c="order" data-type="${s.type}" data-action="${a}" aria-pressed="${on}" title="${o.escapeHtml(text)}" ${allowed ? '' : 'disabled'}>` +
        `<b>${LABELS[a]}</b><small>${o.escapeHtml(text)}</small></button>`;
    }).join('');
    const note = dead ? 'Hors de combat' : combo ? 'Engagée dans une combinaison' : s.charged ? '⚡ Chargée' : s.reload ? 'En recharge' : '';
    return `<div class="c-squad${dead ? ' dead' : ''}${combo || s.type in sel.actions ? ' busy' : ''}">${o.art(s.type)}` +
      `<b>${o.escapeHtml(o.names[s.type])} <em>${remaining} / ${s.count}</em></b>` +
      `<div class="c-bar c-hp" role="img" aria-label="${pct} % en état"><i style="width:${pct}%"></i></div>` +
      `<small class="c-note">${note}</small><div class="c-actions">${buttons}</div></div>`;
  }

  function lastHtml(f, o) {
    const l = f.last;
    if (!l) return '';
    const parts = [`Tu as infligé <b>${Math.round(l.dealt)}</b>${l.blocked >= 1 ? ` (${Math.round(l.blocked)} bloqués ou en trop)` : ''}`];
    const losses = Object.entries(l.losses).map(([t, v]) => `${o.escapeHtml(o.names[t])} −${Math.round(v * 100)} %`);
    parts.push(losses.length ? `<span class="bad">Pertes : ${losses.join(', ')}</span>` : 'flotte indemne');
    if (l.repaired > 0) parts.push(`<span class="good">réparations +${Math.round(l.repaired * 100)} %</span>`);
    return `<p class="c-last">Manche précédente · ${parts.join(' · ')}</p>`;
  }

  function mount(el, o) {
    const f = o.fight;
    if (sel.key !== keyOf(f)) sel = { key: keyOf(f), actions: {}, combos: [] };

    const draw = () => {
      const legal = CB().legalOrders(f);
      const max = CB().maxOrders(f), left = max - spent();
      const hp = Math.max(0, f.hp / f.maxHp * 100);
      const combos = legal.combos.map(c => {
        const d = CB().COMBOS[c.id];
        const on = sel.combos.includes(c.id);
        const freed = d.pair.filter(t => t in sel.actions).length;
        const allowed = on || (c.ready && !d.pair.some(inCombo) && left + freed >= 2);
        return `<button class="c-combo" data-c="combo" data-id="${c.id}" aria-pressed="${on}" ${allowed ? '' : 'disabled'}>` +
          `<b>✨ ${d.name}</b><small>${d.pair.map(t => o.escapeHtml(o.names[t].toLowerCase())).join(' + ')} · ${comboHelp(d)}</small>` +
          `<em>${c.ready ? 'prête · 2 ordres' : `dans ${c.wait} manche${c.wait > 1 ? 's' : ''}`}</em></button>`;
      }).join('');
      el.innerHTML =
        '<div class="c-fight">' +
        `<div class="c-boss">${o.bossArt}<div><div class="c-title"><h3>${o.escapeHtml(o.title)}</h3><span>Manche ${f.round} / ${CB().RULES.maxRounds}</span></div>` +
        `<div class="c-bar c-boss-hp"><i style="width:${hp}%"></i></div><small>${Math.ceil(f.hp)} / ${f.maxHp}</small>` +
        `<p class="c-intent ${f.intent.kind}" aria-live="polite">${o.escapeHtml(intentText(f.intent, o.names))}</p></div></div>` +
        lastHtml(f, o) +
        `<p class="c-orders" aria-label="${left} ordre(s) restant(s)">Ordres ${Array.from({ length: max }, (_, i) => `<i class="${i < spent() ? 'used' : ''}"></i>`).join('')}</p>` +
        `<div class="c-squads">${f.squads.map(s => squadHtml(f, s, o, legal.squads.find(x => x.type === s.type), left)).join('')}</div>` +
        (combos ? `<div class="c-combos">${combos}</div>` : '') +
        '<div class="c-foot"><button class="btn-skip" data-c="validate">▶ Valider la manche</button>' +
        '<button class="btn-link btn-danger" data-c="abandon">Abandonner</button></div></div>';
    };

    el.onclick = e => {
      const b = e.target.closest('button[data-c]');
      if (!b || b.disabled) return;
      const { c } = b.dataset;
      if (c === 'order') toggleOrder(f, b.dataset.type, b.dataset.action);
      else if (c === 'combo') toggleCombo(f, b.dataset.id);
      else if (c === 'validate') {
        const list = orders();
        if (!list.length && !confirm('Valider la manche sans donner aucun ordre ?')) return;
        el.onclick = null; // un double clic ne joue pas deux manches
        return o.onRound(list);
      } else if (c === 'abandon') {
        if (confirm('Abandonner le combat ?\n\nIl comptera comme une défaite : l\'assaut et le carburant sont perdus.')) o.onAbandon();
        return;
      }
      draw();
    };
    draw();
  }

  window.TTCombatUI = { mount };
})();
