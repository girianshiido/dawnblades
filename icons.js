const paths = {
  sun: '<path fill="#ffb01c" stroke="#ad5a1a" d="M16 0l4 10 10-5-7 11 7 11-10-5-4 10-4-10-10 5 7-11L2 5l10 5z"/><path fill="url(#gold)" stroke="#ffed87" d="M16 1l4 11 11 4-11 4-4 11-4-11-11-4 11-4z"/><path fill="white" d="M16 6l1.5 8L24 16l-6.5 1.5L16 25l-2-7.5L8 16l6-2z"/>',
  crystal:
    '<path fill="#8135dc" stroke="#f8c7ff" d="M16 1l11 9-2 12-10 9L5 20V9Z"/><path fill="#c68cff" d="M5 9l8 3 3-11 11 9-6 2-6 19-2-19z"/><path fill="#804de3" d="M13 12l8 0-5-11Z"/><path fill="#f3bdff" d="M5 9l8 3 3-11zM21 12l6-2-2 12z"/><path fill="#fff" d="M13 4l1 7 6 1-6 1-1 6-1-6-5-1 5-1z"/>',
  sword:
    '<path fill="url(#ice)" stroke="#372046" d="M29 2l-1 8-14 14-6-6L22 4Z"/><path stroke="#5a819d" d="M12 20L27 5"/><path stroke="#46223b" stroke-width="4" d="M11 21L3 29"/><path stroke="#efe2b3" stroke-width="2" d="M11 21L3 29"/><path fill="url(#gold)" stroke="#492239" d="M4 13l7 4 4 4 4 7-6-3-7-7zM1 27l4 4 2-3-3-3z"/><circle fill="#26b9ff" stroke="#754126" cx="11" cy="21" r="2.6"/>',
  wing: '<path fill="url(#gold)" d="M15 12L2 5Q2 14 12 16L4 14Q6 21 13 20L9 22L15 25zM17 12L30 5Q30 14 20 16L28 14Q26 21 19 20L23 22L17 25z"/><path fill="url(#ice)" stroke="#554274" d="M16 0l3 6-2 15-1 11-3-26z"/><path fill="#26b9ff" stroke="#ffed9b" stroke-width="1.5" d="M16 12l4 6-4 6-4-6z"/>',
  bolt: '<path fill="url(#gold)" stroke="#ffefae" d="M19 1L4 19h10l-2 12 16-19H17z"/>',
  heroes:
    '<circle cx="16" cy="10" r="5"/><path d="M7 27v-3a9 8 0 0 1 18 0v3zM6 17a4 4 0 1 1 2-8M2 25v-3q0-4 5-4m19-1a4 4 0 1 0-2-8m6 16v-3q0-4-5-4"/>',
  forge:
    '<path d="M6 3l18 11-5 7L2 10zM23 15l4-1 3 2-5 8-3-2-1-3M11 17L4 27l4 3 7-11M22 4v5m-2-3h5m2 2 3-2"/>',
  loop: '<path d="M15.9 16C11 9 10 8 7 8c-7 0-7 16 0 16 6 0 12-16 18-16 7 0 7 16 0 16-4 0-7-5-9-8Z"/><path d="M16 2v6m-3-3h6M16 24v6m-3-3h6"/>',
  rebirth:
    '<path d="M7 11a11 11 0 1 1-1 10M6 4v8h8"/><path d="M17 10l2 5 5 2-5 2-2 5-2-5-5-2 5-2Z"/>',
  scroll:
    '<path d="M5 5h20a4 4 0 0 1 3 6h-4M5 5q-5 0-3 6h6M5 5q3 0 3 6v11m16-13v15q0 4-4 4H7q-5 0-4-6h16q-1 6 3 6M12 11h8m-8 5h5"/>',
  chest:
    '<path d="M3 16h26v12H3zM3 15v-4q0-6 6-6h14q6 0 6 6v4M9 5v10m14 0V5m-9 12v4h4v-4"/>',
  settings:
    '<path d="M12 5l1-3h6l1 3 4 2 3-1 3 5-2 3v4l2 3-3 5-3-1-4 2-1 3h-6l-1-3-4-2-3 1-3-5 2-3v-4l-2-3 3-5 3 1z"/><circle cx="16" cy="16" r="5"/>',
  sound: '<path d="M3 12h6l8-7v22l-8-7H3zM21 11q5 5 0 10m4-15q9 10 0 20"/>',
  mute: '<path d="M3 12h6l8-7v22l-8-7H3zM22 12l8 8m-8 0 8-8"/>',
  star: '<path d="M16 2l4 9 10 1-7 7 2 10-9-5-9 5 2-10-7-7 10-1z"/>',
  flare: '<path d="M19 2q-2 7 3 11 1-3 3-4 5 7 2 14-3 7-11 7S5 25 6 18q0-5 5-10-1 6 2 8 5-5 6-14Z"/><path d="M17 17q5 5 1 11-7-1-4-7z"/>',
  shield: '<path d="M16 3 28 8v9q0 8-12 13Q4 25 4 17V8zM16 8v16M10 15h12"/>',
  heal: '<path d="M12 3h8v9h9v8h-9v9h-8v-9H3v-8h9z"/>',
  spring: '<path d="M16 3Q9 11 9 17a7 7 0 0 0 14 0Q23 11 16 3ZM4 23q4 5 12 5t12-5M4 13l1-4 4 1M23 10l5-1 1 4"/>',
  nova: '<path d="M16 1l3 11 10-5-7 9 9 6-11-2-4 11-4-11-11 2 9-6-7-9 10 5Z"/><circle cx="16" cy="16" r="3"/>',
  surge: '<path d="m18 2-12 16h10l-2 12 13-17H17zM4 5l2 5M27 21l3 4"/>',
  close: '<path d="M7 7l18 18M25 7L7 25"/>',
};
export function icon(name) {
  return (
    '<svg class="icon ' +
    name +
    '" viewBox="0 0 32 32" aria-hidden="true" fill="none" stroke="' +
    (["sun", "crystal", "wing", "sword", "bolt"].includes(name)
      ? "none"
      : "currentColor") +
    '" stroke-width="' +
    (["sun", "crystal", "wing", "sword", "bolt"].includes(name) ? 1 : 2.2) +
    '" stroke-linejoin="round" stroke-linecap="round">' +
    paths[name] +
    "</svg>"
  );
}
