import {api} from './api.js';
import {on} from './features.js';
const DISCORD_ON = on('discord');
import {passBadge, passNameStyle, passNameClass, passLookAttrs} from './pass.js';
const PASS_ON = on('pass');
const TEAM_IDS = new Set(["701100a6-bc81-46d2-8367-6ac2dcd35a74", "420eac4f-d2d4-4694-bb33-8422a4bf34a1"]);
const NITRO_IDS = new Set(["420eac4f-d2d4-4694-bb33-8422a4bf34a1"]);
const escapeHTML = value => String(value ?? '').replace(/[&<>"']/g, c => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
}[c]));
let serial = 0;
let pumpkin = {
    ids: new Set(),
    from: 0,
    until: 0,
    skew: 0
};
export function setSeasonalBadges(data) {
    pumpkin = {
        ids: new Set(Array.isArray(data?.ids) ? data.ids : []),
        from: Number(data?.from) || 0,
        until: Number(data?.until) || 0,
        skew: (Number(data?.now) || Date.now()) - Date.now()
    };
}
export async function refreshSeasonalBadges() {
    try {
        setSeasonalBadges(await api.pumpkin());
    } catch {}
}
export function badgeSnapshot(player={}) {
    const snapshot = {};
    for (const key of ['id', 'role', 'anonymous', 'isModerator', 'isCreator', 'isSupporter', 'isTopSupporter', 'isTeam', 'isNitro', 'badges', 'seasonBadges', 'discordBadges', 'isPass', 'pass']) {
        if (player[key] !== undefined)
            snapshot[key] = player[key];
    }
    return snapshot;
}
const svg = (label, body, cls='') => '<svg class="' + cls + '" width="16" height="16" viewBox="0 0 20 20" role="img" aria-label="' + escapeHTML(label) + '"><title>' + escapeHTML(label) + '</title>' + body + '</svg>';
const check = label => '<svg class="' + (label === 'Moderator' ? 'moderator-badge' : 'creator-badge') + '" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" role="img" aria-label="' + label + '"><title>' + label + '</title><path d="M3.85 8.62a4 4 0 0 1 4.78-4.77 4 4 0 0 1 6.74 0 4 4 0 0 1 4.78 4.78 4 4 0 0 1 0 6.74 4 4 0 0 1-4.77 4.78 4 4 0 0 1-6.75 0 4 4 0 0 1-4.78-4.77 4 4 0 0 1 0-6.76Z"/><path d="m9 12 2 2 4-4"/></svg>';
function team() {
    const id = 'rsTeamHud' + ++serial;
    return '<svg class="rs-team-badge" viewBox="-10 200 1220 820" width="19" height="13" role="img" aria-label="Ranked Surfers team"><title>Ranked Surfers team</title><defs><linearGradient id="' + id + '" x1="0" y1="225" x2="1200" y2="1000" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#7d88ea"/><stop offset="1" stop-color="#626dd5"/></linearGradient></defs>' + ['M55 520L390 292C510 205 690 205 810 292L900 353C925 370 925 400 900 418L765 508C740 525 710 525 685 508L665 495C625 468 575 468 535 495L200 720C145 758 70 755 30 700C-10 645 0 565 55 520Z', 'M1145 704L810 932C690 1019 510 1019 390 932L300 871C275 854 275 824 300 806L435 716C460 699 490 699 515 716L535 729C575 756 625 756 665 729L1000 504C1055 466 1130 469 1170 524C1210 579 1200 659 1145 704Z'].map(d => '<path fill="url(#' + id + ')" d="' + d + '"/>').join('') + '</svg>';
}
export const topDonor = () => svg('Top supporter', '<path d="M4.5 3h11L19 7.5 10 18 1 7.5Z" fill="#f3b33f"/><path d="M4.5 3 7 7.5H1ZM15.5 3 13 7.5H19Z" fill="#ffd76b"/><path d="M4.5 3h11L13 7.5H7Z" fill="#ffe9a3"/><path d="m10 3 3 4.5H7Z" fill="#fff8dc"/><path d="M1 7.5h6L10 18Z" fill="#d9901a"/><path d="M19 7.5h-6L10 18Z" fill="#b97510"/><path d="M7 7.5h6L10 18Z" fill="#ffc83d"/><path d="M15.6 1.2l.5 1.2 1.2.5-1.2.5-.5 1.2-.5-1.2-1.2-.5 1.2-.5Z" fill="#fff3b0"/>', 'supporter-badge top-supporter-badge');
const donor = () => svg('Supporter', '<path d="M4.5 3h11L19 7.5 10 18 1 7.5Z" fill="#36b6ec"/><path d="M4.5 3 7 7.5H1ZM15.5 3 13 7.5H19Z" fill="#75d6fb"/><path d="M4.5 3h11L13 7.5H7Z" fill="#b8edff"/><path d="m10 3 3 4.5H7Z" fill="#effbff"/><path d="M1 7.5h6L10 18Z" fill="#2198d4"/><path d="M19 7.5h-6L10 18Z" fill="#1185c7"/><path d="M7 7.5h6L10 18Z" fill="#59ccf7"/>', 'supporter-badge');
const rsClient = () => svg('RS Client', '<path d="M10 1 16.5 6v8L10 19 3.5 14V6Z" fill="#c2198c" stroke="#6e0b50" stroke-width="1" stroke-linejoin="round"/><path d="M10 1 3.5 6 10 8.5Z" fill="#ff9ae2"/><path d="M10 1 16.5 6 10 8.5Z" fill="#f25cc8"/><path d="M3.5 6 10 8.5V15L3.5 14Z" fill="#ea44bb"/><path d="M16.5 6 10 8.5V15l6.5-1Z" fill="#b5137f"/><path d="M3.5 14 10 15v4Z" fill="#a11272"/><path d="M16.5 14 10 15v4Z" fill="#7d0c5a"/><path d="M5.4 6.6 9 8v3.4L5.4 10Z" fill="#ffd6f3" opacity=".85"/>', 'rs-client-badge');
export const modShield = () => svg('Moderator', '<path d="M10 1.5 16.9 3.9v5.5c0 4.3-2.9 7.3-6.9 9-4-1.7-6.9-4.7-6.9-9V3.9Z" fill="#1f9d55" stroke="#14733d" stroke-width=".9" stroke-linejoin="round"/><path d="M10 3.9 14.6 5.5v4c0 3-2 5.2-4.6 6.4-2.6-1.2-4.6-3.4-4.6-6.4v-4Z" fill="none" stroke="#fff" stroke-width="1.2" stroke-linejoin="round"/>', 'moderator-badge');
const KINDS = [['champion', 'Season champion', p => p === 1], ['top3', 'Top 3 of a season', p => p >= 2 && p <= 3], ['top10', 'Top 10 of a season', p => p >= 4]];
export function groupSeasonBadges(list) {
    const seen = new Set()
      , out = [];
    for (const a of Array.isArray(list) ? list : []) {
        if (!a || typeof a !== 'object')
            continue;
        const key = a.seasonId || a.seasonName;
        if (key !== undefined && seen.has(key))
            continue;
        if (key !== undefined)
            seen.add(key);
        const pos = Number(a.position) || 10
          , k = KINDS.find(x => x[2](pos)) || KINDS[2];
        let g = out.find(x => x.kind === k[0]);
        if (!g) {
            g = {
                kind: k[0],
                label: k[1],
                seasons: []
            };
            out.push(g);
        }
        g.seasons.push(String(a.seasonName || 'Season'));
    }
    return KINDS.map( ([k]) => out.find(g => g.kind === k)).filter(Boolean).map(g => ({
        kind: g.kind,
        label: g.label,
        seasons: g.seasons,
        count: g.seasons.length,
        title: g.label + (g.seasons.length > 1 ? ', ' + g.seasons.length + ' times' : '') + ': ' + g.seasons.join(', ')
    }));
}
export const oneTrophy = gs => gs.length === 1 ? gs[0] : {
    kind: gs[0].kind,
    label: gs[0].label,
    seasons: gs.flatMap(g => g.seasons),
    count: gs.reduce( (n, g) => n + g.count, 0),
    title: gs.map(g => g.title).join(' · ')
};
const trophyGroup = g => '<span class="season-badge-group" title="' + escapeHTML(g.title) + '">' + svg(g.title, TROPHY, 'season-top-ten season-' + g.kind) + (g.count > 1 ? '<small class="season-count">' + g.count + 'x</small>' : '') + '</span>';
const TROPHY = '<path d="M3 3H1v3c0 3 2 5 5 5l1-2C4 9 3 7 3 5Z" fill="#d99b12"/><path d="M17 3h2v3c0 3-2 5-5 5l-1-2c3 0 4-2 4-4Z" fill="#bb7d06"/><path d="M5 2h10v5c0 3-2 5-5 6-3-1-5-3-5-6Z" fill="#f4b928"/><path d="M5 2h5v11C7 12 5 10 5 7Z" fill="#ffe37b"/><path d="m10 5 2 2-2 3-2-3Z" fill="#39b5ed"/><path d="M9 12h2v4H9Z" fill="#c78c16"/><path d="M6 16h8v2H6Z" fill="#edb738"/>';
const BUG_HUNTER_PNG = 'data:image/png;base64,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';
const bugHunter = () => svg('Bug Hunter: found bugs that got fixed', '<image href="' + BUG_HUNTER_PNG + '" x="0" y="0" width="20" height="20"/>', 'bug-hunter-badge');
const pumpkinIcon = () => '<svg class="rs-pumpkin-badge" viewBox="0 0 32 32" width="16" height="16" role="img" aria-label="Halloween pumpkin"><title>Halloween pumpkin</title><path d="M15.2 9.4c-.4-2.9.5-5.4 2.8-7 .6-.4 1.3.3.9.9-1.4 1.6-1.9 3.6-1.6 6z" fill="#4caf50"/><ellipse cx="8.6" cy="19.4" rx="7.2" ry="9.4" fill="#f57c00"/><ellipse cx="23.4" cy="19.4" rx="7.2" ry="9.4" fill="#f57c00"/><ellipse cx="12.4" cy="19.4" rx="6.6" ry="10.2" fill="#fb8c00"/><ellipse cx="19.6" cy="19.4" rx="6.6" ry="10.2" fill="#fb8c00"/><ellipse cx="16" cy="19.4" rx="4.6" ry="10.5" fill="#ff9800"/></svg>';
export function renderPlayerName(player={}, podium=false) {
    const p = player
      , names = new Set(Array.isArray(p.badges) ? p.badges : []);
    const known = !p.anonymous;
    const has = name => known && names.has(name);
    const nitro = known && (p.isNitro === true || NITRO_IDS.has(p.id) || has('nitro'));
    const icons = [];
    const clock = Date.now() + pumpkin.skew;
    if (known && pumpkin.ids.has(p.id) && clock >= pumpkin.from && clock < pumpkin.until)
        icons.push(pumpkinIcon());
    if (known && (p.isTeam === true || TEAM_IDS.has(p.id) || has('team')))
        icons.push(team());
    if (known && (p.isModerator === true || ['moderator', 'admin'].includes(p.role) || has('moderator')))
        icons.push(modShield());
    if (known && (p.isCreator === true || has('creator')))
        icons.push(check('Content creator'));
    if (known && (p.isTopSupporter === true || has('top-supporter')))
        icons.push(topDonor());
    else if (known && (p.isSupporter === true || has('supporter')))
        icons.push(donor());
    if (PASS_ON)
        icons.push(passBadge(p));
    if (DISCORD_ON && known && Array.isArray(p.discordBadges)) {
        if (p.discordBadges.includes('booster'))
            icons.push(rsClient());
        if (p.discordBadges.includes('bug-finder'))
            icons.push(bugHunter());
    }
    if (known) {
        const gs = groupSeasonBadges(p.seasonBadges);
        if (gs.length)
            icons.push(trophyGroup(oneTrophy(gs)));
    }
    if (podium)
        return icons.filter(Boolean).slice(0, 3).join('');
    return '<span class="player-name"' + (PASS_ON ? passLookAttrs(p) : '') + '><span class="player-label' + (nitro ? ' rs-nitro' : '') + (PASS_ON ? passNameClass(p) : '') + '"' + (PASS_ON ? passNameStyle(p) : '') + '>' + escapeHTML(p.name || 'Player') + '</span><span class="name-badges">' + icons.join('') + '</span></span>';
}

export const streakPill = ( () => {
    let gid = 0;
    const heat = (n) => (n >= 10 ? 3 : n >= 5 ? 2 : 1)
      , tone = {
        1: ['#fbbf24', '#ea580c', '#fff7ed'],
        2: ['#fb923c', '#dc2626', '#fef3c7'],
        3: ['#7dd3fc', '#1d4ed8', '#eff6ff']
    };
    const svg = (n) => {
        const c = tone[heat(n)]
          , id = 'wsmg' + (++gid);
        return `<svg viewBox="0 0 24 24" aria-hidden="true"><defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c[0]}"/><stop offset="1" stop-color="${c[1]}"/></linearGradient></defs><path fill="url(#${id})" d="M12.4 1.5c.5 4.6 6.4 6.9 6.4 13.3a6.8 6.8 0 0 1-13.6 0c0-3 1.6-4.7 2.7-6.9.9 1.2 1.5 2.3 1.8 3.5 1.6-2.9 2.9-6 2.7-9.9z"/><path fill="${c[2]}" d="M12.2 12.6c.3 2 2.9 3.1 2.9 5.6a3.1 3.1 0 0 1-6.2 0c0-1.5.9-2.4 1.5-3.5.4.6.7 1.1.8 1.7.6-1.2 1.1-2.4 1-3.8z"/></svg>`;
    }
    ;
    const pill = (n, lg=false, text='') => `<span class="wsm-p wsm-t${heat(n)}${lg ? ' wsm-lg' : ''}" title="${n} wins in a row">${svg(n)}${text || n}</span>`;

    return (value, large=false) => Number.isSafeInteger(value) && value >= 2 ? pill(value, large, large ? value + ' wins in a row' : '') : '';
}
)();
