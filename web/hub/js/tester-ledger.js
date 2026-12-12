// The station ledger of the tester console (Carles only: hub/js/tester-console.js fetches this file, Silvia's browser never does).
// One row per station in story order, from the dawn after the storm (Cairn I) to the Fourth Door (Station 32). Each row says
// what the story keeps at that station, read from the rooms' own code (6-12-2026):
//   node / floor     the map node, and the Field Wire step syncWire calls the debrief of the room (its arrival step is
//                    TesterDesert.arrival(id).wire)
//   decide           the keys that hold her decisions there (copied from Silvia's save when she made them, else canon)
//   canon            the canonical value of a decision she has not made yet
//   relics(D, owns)  what the room gives and takes: ['gain'|'spend'|'unspend'|'has', id], in the order the room does it ('has':
//                    in the satchel from the room's flag, not from the list). D(key) reads a decision, owns(id) the satchel then.
//                    play = from the door to the win; road = from the win to the next door
//   playKeys/roadKeys keys a rewind forgets on top of TesterDesert's own reset (the room's preludes, the walk to the next door)
//   glyphs, clues    letters of the Order's alphabet (order_glyph_<l> = station id) and the Ashes' clues (order_ashes_clues)
//   seal / pause / watch  the sheet seal of its door, the Stage interval or the Tower watch that leads to it
// A position in the story is a rank: the door of station i is 4i, the room's play 4i+1, "just won" 4i+2, its road 4i+3.
window.TesterLedger = (function () {
  'use strict';
  var J = function (v) { try { return v ? JSON.parse(v) : null; } catch (e) { return null; } };
  var S = {
    cairn1: { label: 'Cairn I · Dawn', node: 22, floor: 4,
      relics: function () { return { play: [['gain', 'seal_cairn_1']] }; },
      roadKeys: ['order_chasm_march_start', 'order_chasm_march_bypassed'] },
    chasm: { label: 'S10 · The Whispering Chasm', node: 10, floor: 4,
      roadKeys: ['order_playa_march_start', 'order_playa_march_bypassed'] },
    playa: { label: 'S11 · The Salt Playa', node: 21, floor: 4,
      playKeys: ['order_playa_first_light_called'],
      roadKeys: ['order_lexicon_march_start', 'order_lexicon_march_bypassed'] },
    lexicon: { label: 'S12 · The Desert Lexicon', node: 11, floor: 6 },
    clepsydra: { label: 'S13 · The Oasis Clepsydra', node: 12, floor: 8,
      relics: function () { return { play: [['gain', 'water_skins'], ['gain', 'falcon_weight']] }; },
      roadKeys: ['order_gates_march_start', 'order_gates_march_bypassed', 'order_lamp_oil_found'] },
    gates: { label: 'S13B · The Gates of Tower II', node: 27, floor: 10,
      decide: ['order_gates_path', 'order_gates_flags'],
      canon: { order_gates_path: 'humble', order_gates_flags: '{"blessing":true}' },
      relics: function (D) {
        var f = J(D('order_gates_flags')) || {}, out = [];
        if (f.blessing) out.push(['gain', 'red_cord']);
        if (f.coin) out.push(['gain', 'servant_coin']);
        return { play: out };
      },
      roadKeys: ['order_monolith_march_start', 'order_monolith_march_bypassed', 'order_monolith_march_hours'] },
    s14: { label: 'S14 · The Sun Monolith', node: 23, floor: 11,
      decide: ['order_night_erg'], canon: { order_night_erg: '{"done":true,"choice":"skipped"}' },
      playKeys: ['order_wire10_arrived'],
      relics: function (D) { var f = J(D('order_gates_flags')) || {}; return { play: f.statues ? [['gain', 'ibis_figure']] : [] }; },
      roadKeys: ['order_labyrinth_march_start', 'order_labyrinth_march_bypassed'] },
    s15: { label: 'S15 · The Sandstone Labyrinth', node: 24, floor: 15,
      decide: ['order_labyrinth_finds'], canon: { order_labyrinth_finds: '["lamp","chalk","survey"]' },
      relics: function (D) {
        var f = J(D('order_labyrinth_finds')) || [], out = [];
        if (f.indexOf('lamp') >= 0) out.push(['gain', 'founders_lamp']);
        if (f.indexOf('survey') >= 0) out.push(['gain', 'raiders_survey']);
        return { play: out };
      },
      roadKeys: ['order_cairn4_march_start', 'order_cairn4_march_bypassed'] },
    s16: { label: 'S16 · Cairn IV', node: 25, floor: 19,
      decide: ['order_stones_dream', 'order_bridge_spyglass'],
      canon: { order_stones_dream: '{"done":true,"skipped":true}', order_bridge_spyglass: '{"done":true,"choice":"skipped"}' },
      // the water skins are drunk on the march to Cairn V (wire-script-marches.js, leg 22), by her pick or when the walk lapses
      relics: function () { return { play: [['gain', 'tuning_pebble']], road: [['spend', 'water_skins']] }; },
      roadKeys: ['order_cairn5_march_start', 'order_cairn5_march_bypassed'] },
    s17: { label: 'S17 · The Arch of the Solstice', node: 26, floor: 23,
      decide: ['order_cairn5_lamp'], canon: { order_cairn5_lamp: 'lit' },
      relics: function (D) { return { play: (D('order_cairn5_lamp') === 'lit' ? [['spend', 'lamp_oil']] : []).concat([['gain', 'signal_mirror']]) }; },
      roadKeys: ['order_stele_march_start', 'order_stele_march_bypassed'] },
    s18: { label: 'S18 · The Polybius Stele', node: 13, floor: 27,
      decide: ['order_stele_falcon', 'order_stele_finds', 'order_stele_coin'], canon: { order_stele_falcon: 'used' },
      relics: function (D) { return { play: (D('order_stele_falcon') === 'used' ? [['spend', 'falcon_weight']] : []).concat([['gain', 'servant_key']]) }; },
      roadKeys: ['order_oracle_stair_start', 'order_oracle_stair_bypassed'] },
    // the return to Tower II (s13b-gates-extras.js) is the prelude of the Oracle's room; the farewell is the road to Tower III
    s19: { label: "S19 · The Oracle's Horizon", node: 14, floor: 31,
      decide: ['order_gates_return', 'order_oracle_key', 'order_oracle_lamp', 'order_oracle_coin', 'order_oracle_pebble', 'order_desert_farewell'],
      canon: { order_gates_return: '{"sealed":true,"asked":true,"survey":true,"done":true,"ending":"trusted","keepers":false}', order_oracle_key: 'turned', order_oracle_lamp: 'lit',
        order_desert_farewell: '{"veil":true,"cord":true,"compass":true,"specs":true,"book":"two","done":true}' },
      relics: function (D, owns) {
        var r = J(D('order_gates_return')) || {}, fw = J(D('order_desert_farewell')) || {}, play = [], road = [];
        if (r.sealed || r.done) [1, 2, 3, 4, 5].forEach(function (i) { play.push(['spend', 'seal_cairn_' + i]); });
        if (r.keepers) { play.push(['spend', 'falcon_weight'], ['spend', 'ibis_figure'], ['gain', 'statue_seal']); }
        if (r.survey) play.push(['spend', 'raiders_survey']);
        if (/^(turned|servant)$/.test(D('order_oracle_key') || '')) play.push(['spend', 'servant_key']);
        if (D('order_oracle_lamp') === 'lit') play.push(['spend', 'founders_lamp']);
        if (D('order_oracle_coin') === 'set') play.push(['spend', 'servant_coin']);
        if (D('order_oracle_pebble') === 'given') play.push(['spend', 'tuning_pebble']);
        play.push(['gain', 'gilded_star']);
        if (fw.book) road.push(['gain', 'watch_page']);
        if (fw.specs) road.push(['gain', 'servant_spectacles']);
        if (fw.flint) road.push(['spend', 'flint_tinder']);
        if (fw.coin) road.push(['unspend', 'servant_coin'], ['gain', 'servant_coin']);
        return { play: play, road: road };
      },
      roadKeys: ['order_desert_farewell', 'order_desert_farewell_pending', 'order_stage_passage_seen', 'order_masks_march_start', 'order_masks_march_bypassed'] },
    s20: { label: 'S20 · The Gate of a Thousand Masks', node: 40, floor: 35, glyphs: ['w'], fragment: 1, clues: ['feather'],
      decide: ['order_masks_feather'], canon: { order_masks_feather: 'declined' },
      relics: function (D) { return { play: D('order_masks_feather') === 'spent' ? [['spend', 'gilded_feather']] : [] }; },
      roadKeys: ['order_stage_pause_skipped_41', 'order_speaker_line_41'] },
    s21: { label: 'S21 · The Camera Obscura', node: 41, floor: 39, glyphs: ['n'], fragment: 2, seal: 41, pause: 41,
      playKeys: ['order_camera_act', 'order_camera_finds', 'order_camera_zones'],
      roadKeys: ['order_stage_pause_skipped_42', 'order_speaker_line_42'] },
    s22: { label: 'S22 · The Whispering Gallery', node: 42, floor: 43, glyphs: ['s'], fragment: 3, pause: 42, letter: 'I',
      playKeys: ['order_whispering_gallery_act', 'order_whispering_gallery_frame', 'order_whispering_gallery_latches', 'order_whispering_gallery_misses'],
      roadKeys: ['order_stage_pause_skipped_43', 'order_speaker_line_43'] },
    s23: { label: 'S23 · The Automaton Orchestra', node: 43, floor: 47, glyphs: ['u'], fragment: 4, pause: 43, clues: ['note2'],
      playKeys: ['order_orchestra_act', 'order_orchestra_mime', 'order_orchestra_verse', 'order_orchestra_notempo', 'order_orchestra_misses'],
      relics: function () { return { play: [['has', 'lutenist_key']] }; } },
    s24: { label: 'S24 · The Fly Tower', node: 44, floor: 51, glyphs: ['y'], fragment: 5, pause: 44, clues: ['chief_walk'],
      playKeys: ['order_fly_tower_act', 'order_fly_tower_flown', 'order_fly_tower_stage'],
      relics: function () { return { play: [['gain', 'mirror_fragment_5'], ['gain', 'brass_plumb_bob']] }; } },
    s25: { label: 'S25 · The Shadow Theatre', node: 45, floor: 55, glyphs: ['l'], fragment: 6, seal: 45, pause: 45, letter: 'II',
      playKeys: ['order_shadow_theatre_tableaux', 'order_shadow_theatre_bell', 'order_shadow_theatre_word_misses'],
      relics: function () { return { play: [['has', 'twin_disc']] }; } },
    s26: { label: 'S26 · The Hall of Mirrors', node: 46, floor: 59, glyphs: ['h'], fragment: 7, pause: 46, clues: ['reflection'],
      playKeys: ['order_hall_of_mirrors_act', 'order_hall_of_mirrors_pivots', 'order_hall_of_mirrors_checks', 'order_hall_of_mirrors_chase', 'order_hall_of_mirrors_door', 'order_hall_of_mirrors_candles', 'order_hall_of_mirrors_snuffed', 'order_hall_of_mirrors_nohurry'],
      relics: function () { return { play: [['gain', 'mirror_fragment_7'], ['gain', 'feather_twin']] }; } },
    s27: { label: 'S27 · The Kaleidoscope Lantern', node: 47, floor: 63, glyphs: ['m'], fragment: 8, pause: 47, letter: 'III', clues: ['note3'],
      decide: ['order_kaleidoscope_lantern_key_used'], canon: { order_kaleidoscope_lantern_key_used: 'true' },
      relics: function (D) { return { play: D('order_kaleidoscope_lantern_key_used') === 'true' ? [['spend', 'lutenist_key']] : [] }; },
      playKeys: ['order_kaleidoscope_lantern_pin_stage', 'order_kaleidoscope_lantern_weights', 'order_kaleidoscope_lantern_terrace', 'order_kaleidoscope_lantern_walk', 'order_kaleidoscope_lantern_misses'] },
    s28: { label: 'S28 · The Stage of the Mirror Speaker', node: 48, floor: 67, fragment: 9, pause: 48, clues: ['s28-climb'],
      relics: function () { return { play: [['gain', 'mirror_fragment_9'], ['gain', 'meridian_dial']] }; },
      playKeys: ['order_mirror_stage_sym', 'order_mirror_stage_sym_misses', 'order_mirror_stage_dial', 'order_mirror_stage_dial_misses'],
      roadKeys: ['order_peaks_march_start', 'order_peaks_march_bypassed'] },
    s29: { label: 'S29 · The Cold Dome', node: 49, floor: 73, glyphs: ['a'], seal: 49,
      decide: ['order_cold_dome_lamp'], canon: { order_cold_dome_lamp: 'lit' },
      // the founders' lamp is lit in the dome only if it is still in the satchel (s29-cold-dome.js)
      relics: function (D, owns) { return { play: D('order_cold_dome_lamp') === 'lit' && owns('founders_lamp') ? [['spend', 'founders_lamp']] : [] }; },
      canonIf: { order_cold_dome_lamp: function (owns) { return owns('founders_lamp'); } },
      playKeys: ['order_cold_dome_act', 'order_cold_dome_gust', 'order_cold_dome_ring', 'order_cold_dome_calm'] },
    s30: { label: 'S30 · The Burnt Chart', node: 50, floor: 77, glyphs: ['e'], watch: 50,
      playKeys: ['order_burnt_chart_act', 'order_burnt_chart_turn', 'order_burnt_chart_found', 'order_burnt_chart_misses'],
      relics: function () { return { play: [['gain', 'vow_chart']] }; } },
    s31: { label: 'S31 · The Alignment', node: 51, floor: 81, glyphs: ['o', 't'], watch: 51,
      playKeys: ['order_alignment_calms', 'order_alignment_duel', 'order_alignment_frost', 'order_alignment_act', 'order_alignment_held'],
      relics: function (D, owns) { return { play: [['gain', 'astrolabe'], ['gain', 'ash_mask'], ['gain', 'joined_discs']].concat(owns('twin_disc') ? [['spend', 'twin_disc']] : []) }; } },
    // the clasp of the Vault takes the first token of the road she has (s32-fourth-door.js TOKENS), or Hermes's own when she has none
    s32: { label: 'S32 · The Fourth Door', node: 52, floor: 85, watch: 52,
      decide: ['order_vault_clasp'],
      relics: function (D) { var c = D('order_vault_clasp'); return { play: c && c !== 'hermes' ? [['spend', c]] : [] }; },
      canonIf: { order_vault_clasp: function (owns) { var t = ['red_cord', 'servant_coin', 'statue_seal'].filter(owns)[0]; return t || 'hermes'; } } }
  };
  var ORDER = Object.keys(S);
  // Clues the Field Wire itself leaves (hub-core.js appendStepIntro / the intercept): kept while the Wire has reached the step
  var WIRE_CLUES = { note1: 35, intercept: 36 };
  // Keys that only remember what was already shown (films, How to play, gestures): "everything unseen" after a jump
  var SEEN = /(_cine_intro|_cine_outro|_cine_open|_howto|_howto2|_gesture_seen|_gesture_petal_seen)$|^order_cinematic_.+_seen$|^order_desert3d_shown_/;
  var SEEN_KEYS = ['order_wire_shown', 'order_last_seen_at'];
  var BASE_RELICS = ['gilded_feather', 'order_wax_seal', 'surveyor_compass'];

  function rank(id, at) { var i = ORDER.indexOf(id); return i < 0 ? -1 : 4 * i + (at === 'won' ? 2 : 0); }
  return { S: S, ORDER: ORDER, WIRE_CLUES: WIRE_CLUES, SEEN: SEEN, SEEN_KEYS: SEEN_KEYS, BASE_RELICS: BASE_RELICS, rank: rank };
})();
