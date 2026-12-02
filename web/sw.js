// The Hub without a signal (docs/IDEAS_BACKLOG.md #21). Registered by hub/js/offline.js on the published site.
// - Installing keeps the Hub (its page, scripts, styles and pictures: PRECACHE) in one cache per version.
// - The constellation games and the fonts are kept the first time they are opened, and refreshed in the
//   background whenever there is a signal.
// - A new version installs in the background and waits; offline.js lets it in the next time the Hub is
//   opened, so a deploy never reloads the page in the middle of a puzzle.
// - The cloud save (Supabase) and anything else outside the site are never touched.
'use strict';
// <offline-list> written by scripts/web/offline_list.py; do not edit by hand
var VERSION = '27a3bc914f96';  // 432 files, 78.1 MB
var PRECACHE = [
  "./",
  "./assets/audio/stage/music/automaton_orchestra.mp3",
  "./assets/audio/stage/music/camera_obscura.mp3",
  "./assets/audio/stage/music/fly_tower.mp3",
  "./assets/audio/stage/music/hall_of_mirrors.mp3",
  "./assets/audio/stage/music/kaleidoscope_lantern.mp3",
  "./assets/audio/stage/music/masks_gate.mp3",
  "./assets/audio/stage/music/mirror_stage.mp3",
  "./assets/audio/stage/music/mirror_whole.mp3",
  "./assets/audio/stage/music/shadow_theatre.mp3",
  "./assets/audio/stage/music/stage_hub.mp3",
  "./assets/audio/stage/music/whispering_gallery.mp3",
  "./assets/audio/stage/music/wire_stage.mp3",
  "./assets/audio/stage/sfx/applause_ghost.mp3",
  "./assets/audio/stage/sfx/bell_A5.mp3",
  "./assets/audio/stage/sfx/bell_C5.mp3",
  "./assets/audio/stage/sfx/bell_D5.mp3",
  "./assets/audio/stage/sfx/bell_E5.mp3",
  "./assets/audio/stage/sfx/bell_F5.mp3",
  "./assets/audio/stage/sfx/bell_G5.mp3",
  "./assets/audio/stage/sfx/boards_step_1.mp3",
  "./assets/audio/stage/sfx/boards_step_2.mp3",
  "./assets/audio/stage/sfx/boards_step_3.mp3",
  "./assets/audio/stage/sfx/brass_figure_set.mp3",
  "./assets/audio/stage/sfx/candle_snuff.mp3",
  "./assets/audio/stage/sfx/clockwork_run.mp3",
  "./assets/audio/stage/sfx/clockwork_wind.mp3",
  "./assets/audio/stage/sfx/counterweight_thud.mp3",
  "./assets/audio/stage/sfx/curtain_fall.mp3",
  "./assets/audio/stage/sfx/curtain_rise.mp3",
  "./assets/audio/stage/sfx/door_open_stage.mp3",
  "./assets/audio/stage/sfx/footlights_on.mp3",
  "./assets/audio/stage/sfx/fragment_set.mp3",
  "./assets/audio/stage/sfx/glass_bump.mp3",
  "./assets/audio/stage/sfx/interval_bell.mp3",
  "./assets/audio/stage/sfx/lamp_light.mp3",
  "./assets/audio/stage/sfx/lens_slide.mp3",
  "./assets/audio/stage/sfx/linen_roll.mp3",
  "./assets/audio/stage/sfx/lute_A4.mp3",
  "./assets/audio/stage/sfx/lute_C4.mp3",
  "./assets/audio/stage/sfx/lute_D4.mp3",
  "./assets/audio/stage/sfx/lute_E4.mp3",
  "./assets/audio/stage/sfx/lute_F4.mp3",
  "./assets/audio/stage/sfx/lute_G4.mp3",
  "./assets/audio/stage/sfx/mask_turn.mp3",
  "./assets/audio/stage/sfx/mirror_turn.mp3",
  "./assets/audio/stage/sfx/musicbox_A4.mp3",
  "./assets/audio/stage/sfx/musicbox_C4.mp3",
  "./assets/audio/stage/sfx/musicbox_D4.mp3",
  "./assets/audio/stage/sfx/musicbox_E4.mp3",
  "./assets/audio/stage/sfx/musicbox_F4.mp3",
  "./assets/audio/stage/sfx/musicbox_G4.mp3",
  "./assets/audio/stage/sfx/pin_click.mp3",
  "./assets/audio/stage/sfx/prism_chime.mp3",
  "./assets/audio/stage/sfx/prism_turn.mp3",
  "./assets/audio/stage/sfx/prompter_bell.mp3",
  "./assets/audio/stage/sfx/pulley_run.mp3",
  "./assets/audio/stage/sfx/quill_scratch.mp3",
  "./assets/audio/stage/sfx/rope_creak.mp3",
  "./assets/audio/stage/sfx/rope_cut.mp3",
  "./assets/audio/stage/sfx/three_knocks.mp3",
  "./assets/audio/stage/sfx/whisper_pass.mp3",
  "./assets/audio/stage/sfx/wire_tick_soft.mp3",
  "./assets/branding/favicon-192.png",
  "./assets/branding/favicon-32.png",
  "./assets/branding/logo-the-eclipse-order.png",
  "./assets/branding/logo-the-eclipse-order.svg",
  "./assets/cartographer_distant_light_elder.jpg",
  "./assets/chat/sketch_cairn_one.webp",
  "./assets/chat/sketch_chasm_mouth.webp",
  "./assets/chat/sketch_dry_wash.webp",
  "./assets/cinematics/manifest.json",
  "./assets/cliffside_workshop_bg.jpg",
  "./assets/css/desert-map-3d.css",
  "./assets/emails/email-01-parchment-full.webp",
  "./assets/emails/email-01-parchment.webp",
  "./assets/emails/email-02-fragment-1-full.webp",
  "./assets/emails/email-02-fragment-1.webp",
  "./assets/emails/email-03-zodiac-outpost-full.webp",
  "./assets/emails/email-03-zodiac-outpost.webp",
  "./assets/items/item_ash_mask.jpg",
  "./assets/items/item_astrolabe.jpg",
  "./assets/items/item_aurelia_iron_pin.jpg",
  "./assets/items/item_aurelia_iron_pin.svg",
  "./assets/items/item_brass_compass.png",
  "./assets/items/item_brass_plumb_bob.jpg",
  "./assets/items/item_brass_plumb_bob.svg",
  "./assets/items/item_chart_case.jpg",
  "./assets/items/item_falcon_weight.jpg",
  "./assets/items/item_falcon_weight.png",
  "./assets/items/item_feather_twin.jpg",
  "./assets/items/item_feather_twin.svg",
  "./assets/items/item_flint_juniper.jpg",
  "./assets/items/item_flint_tinder.png",
  "./assets/items/item_founders_lamp.jpg",
  "./assets/items/item_founders_lamp.png",
  "./assets/items/item_founders_lamp.svg",
  "./assets/items/item_gilded_feather.jpg",
  "./assets/items/item_gilded_feather.png",
  "./assets/items/item_gilded_star.webp",
  "./assets/items/item_ibis_figure.jpg",
  "./assets/items/item_ibis_figure.png",
  "./assets/items/item_joined_discs.jpg",
  "./assets/items/item_lamp_oil.jpg",
  "./assets/items/item_lamp_oil.png",
  "./assets/items/item_lamp_oil_half.jpg",
  "./assets/items/item_lamp_oil_half.png",
  "./assets/items/item_lutenist_key.jpg",
  "./assets/items/item_lutenist_key.svg",
  "./assets/items/item_meridian_dial.jpg",
  "./assets/items/item_meridian_dial.svg",
  "./assets/items/item_mirror_fragment_1.jpg",
  "./assets/items/item_mirror_fragment_1.svg",
  "./assets/items/item_mirror_fragment_2.jpg",
  "./assets/items/item_mirror_fragment_2.svg",
  "./assets/items/item_mirror_fragment_3.jpg",
  "./assets/items/item_mirror_fragment_3.svg",
  "./assets/items/item_mirror_fragment_4.jpg",
  "./assets/items/item_mirror_fragment_4.svg",
  "./assets/items/item_mirror_fragment_5.jpg",
  "./assets/items/item_mirror_fragment_5.svg",
  "./assets/items/item_mirror_fragment_6.jpg",
  "./assets/items/item_mirror_fragment_6.svg",
  "./assets/items/item_mirror_fragment_7.jpg",
  "./assets/items/item_mirror_fragment_7.svg",
  "./assets/items/item_mirror_fragment_8.jpg",
  "./assets/items/item_mirror_fragment_8.svg",
  "./assets/items/item_mirror_fragment_9.jpg",
  "./assets/items/item_mirror_fragment_9.svg",
  "./assets/items/item_order_wax_seal.jpg",
  "./assets/items/item_order_wax_seal.png",
  "./assets/items/item_raiders_survey.jpg",
  "./assets/items/item_raiders_survey.png",
  "./assets/items/item_raiders_survey.svg",
  "./assets/items/item_red_cord.jpg",
  "./assets/items/item_red_cord.png",
  "./assets/items/item_scorched_lens.jpg",
  "./assets/items/item_seal_cairn_1.jpg",
  "./assets/items/item_seal_cairn_1.png",
  "./assets/items/item_seal_cairn_2.jpg",
  "./assets/items/item_seal_cairn_2.png",
  "./assets/items/item_seal_cairn_2.svg",
  "./assets/items/item_seal_cairn_3.jpg",
  "./assets/items/item_seal_cairn_3.png",
  "./assets/items/item_seal_cairn_3.svg",
  "./assets/items/item_seal_cairn_4.jpg",
  "./assets/items/item_seal_cairn_4.png",
  "./assets/items/item_seal_cairn_4.svg",
  "./assets/items/item_seal_cairn_5.jpg",
  "./assets/items/item_seal_cairn_5.png",
  "./assets/items/item_seal_cairn_5.svg",
  "./assets/items/item_servant_coin.jpg",
  "./assets/items/item_servant_coin.png",
  "./assets/items/item_servant_key.webp",
  "./assets/items/item_servant_spectacles.jpg",
  "./assets/items/item_servant_spectacles.svg",
  "./assets/items/item_signal_mirror.jpg",
  "./assets/items/item_signal_mirror.png",
  "./assets/items/item_signal_mirror.webp",
  "./assets/items/item_spyglass_lens.png",
  "./assets/items/item_statue_seal.jpg",
  "./assets/items/item_statue_seal.png",
  "./assets/items/item_surveyor_compass.jpg",
  "./assets/items/item_tuning_pebble.jpg",
  "./assets/items/item_tuning_pebble.png",
  "./assets/items/item_tuning_pebble.webp",
  "./assets/items/item_twin_disc.jpg",
  "./assets/items/item_twin_disc.svg",
  "./assets/items/item_vow_chart.jpg",
  "./assets/items/item_watch_page.jpg",
  "./assets/items/item_watch_page.svg",
  "./assets/items/item_water_skins.jpg",
  "./assets/items/item_water_skins.png",
  "./assets/journal_pages/page_08a_the_desert.webp",
  "./assets/journal_pages/page_09b_whispering_chasm.webp",
  "./assets/journal_pages/page_10a_salt_playa.webp",
  "./assets/journal_pages/page_10b_salt_playa_study.webp",
  "./assets/journal_pages/page_11a_desert_lexicon.webp",
  "./assets/journal_pages/page_12b_oasis_clepsydra.webp",
  "./assets/journal_pages/page_13a_gates_tower_ii.webp",
  "./assets/journal_pages/page_13b_sun_monolith.webp",
  "./assets/journal_pages/page_14a_five_cairns.webp",
  "./assets/journal_pages/page_14b_sandstone_labyrinth.webp",
  "./assets/journal_pages/page_15a_cairn_iv.webp",
  "./assets/journal_pages/page_15b_natural_bridge.webp",
  "./assets/journal_pages/page_16a_eastern_buttress.webp",
  "./assets/journal_pages/page_16b_solstice_arch.webp",
  "./assets/journal_pages/page_17a_polybius_stele.webp",
  "./assets/journal_pages/page_17b_desert_oracle.webp",
  "./assets/journal_pages/page_18a_oracle_horizon.webp",
  "./assets/journal_pages/page_18b_desert_to_stage.webp",
  "./assets/js/camera-city-data.js",
  "./assets/js/desert-map-3d.js",
  "./assets/js/stage-mirror-data.js",
  "./assets/js/stage-mirror.js",
  "./assets/js/tower-dome.js",
  "./assets/js/whisper-gallery-data.js",
  "./assets/maps/desert_quadrant_1_nw.webp",
  "./assets/maps/desert_quadrant_2_ne.webp",
  "./assets/maps/desert_quadrant_3_sw.webp",
  "./assets/maps/desert_quadrant_4_se.webp",
  "./assets/maps/desert_relief_data.js",
  "./assets/maps/desert_relief_height.png",
  "./assets/maps/desert_relief_ink.webp",
  "./assets/maps/grand_desert_map_overview.webp",
  "./assets/maps/grand_desert_map_spread1.webp",
  "./assets/maps/grand_desert_map_spread2.webp",
  "./assets/radio_station_bg.jpg",
  "./assets/silvia_navigator_avatar.jpg",
  "./assets/stage/aurelia_note.webp",
  "./assets/stage/camera_city_ink.webp",
  "./assets/stage/camera_city_light.webp",
  "./assets/stage/footlight_shell.webp",
  "./assets/stage/glimpse_1.webp",
  "./assets/stage/glimpse_2.webp",
  "./assets/stage/glimpse_3.webp",
  "./assets/stage/glimpse_4.webp",
  "./assets/stage/glimpse_5.webp",
  "./assets/stage/glimpse_6.webp",
  "./assets/stage/glimpse_7.webp",
  "./assets/stage/glimpse_8.webp",
  "./assets/stage/glimpse_9.webp",
  "./assets/stage/gold_fringe.webp",
  "./assets/stage/mirror_reflection.webp",
  "./assets/stage/playbill_paper.webp",
  "./assets/stage/tower_cutaway.webp",
  "./assets/stage/velvet_curtain.webp",
  "./assets/thumbnails/automaton_orchestra_preview.webp",
  "./assets/thumbnails/bridge_spyglass_preview.webp",
  "./assets/thumbnails/cairn_iv_preview.webp",
  "./assets/thumbnails/camera_obscura_preview.webp",
  "./assets/thumbnails/celestial_flower_preview.webp",
  "./assets/thumbnails/chronicle_station8_locked.webp",
  "./assets/thumbnails/cold_dome_preview.webp",
  "./assets/thumbnails/desert_frontier_preview.webp",
  "./assets/thumbnails/desert_lexicon_preview.webp",
  "./assets/thumbnails/fly_tower_preview.webp",
  "./assets/thumbnails/hall_of_mirrors_preview.webp",
  "./assets/thumbnails/kaleidoscope_lantern_preview.webp",
  "./assets/thumbnails/masks_gate_preview.webp",
  "./assets/thumbnails/midnight_calibration_preview.webp",
  "./assets/thumbnails/midnight_transit_preview.webp",
  "./assets/thumbnails/mirror_stage_preview.webp",
  "./assets/thumbnails/oasis_clepsydra_preview.webp",
  "./assets/thumbnails/oracle_horizon_preview.webp",
  "./assets/thumbnails/planisphere_preview.webp",
  "./assets/thumbnails/polybius_stele_preview.webp",
  "./assets/thumbnails/radio_cover.webp",
  "./assets/thumbnails/salt_playa_preview.webp",
  "./assets/thumbnails/sandstone_labyrinth_preview.webp",
  "./assets/thumbnails/severed_sky.webp",
  "./assets/thumbnails/shadow_theatre_preview.webp",
  "./assets/thumbnails/solstice_arch_preview.webp",
  "./assets/thumbnails/stage_mirror_preview.webp",
  "./assets/thumbnails/stones_dream_preview.webp",
  "./assets/thumbnails/sun_monolith_preview.webp",
  "./assets/thumbnails/tower2_gates_preview.webp",
  "./assets/thumbnails/transceiver_offline_preview.webp",
  "./assets/thumbnails/whispering_chasm_preview.webp",
  "./assets/thumbnails/whispering_gallery_preview.webp",
  "./assets/thumbnails/zodiac_journal_preview.webp",
  "./assets/vendor/three.min.js",
  "./constellation/celestial-cipher/assets/distant-light-precipice.jpg",
  "./constellation/midnight-calibration/logo-path-constellation.png",
  "./constellation/midnight-calibration/video/tempest_poster.jpg",
  "./favicon.ico",
  "./favicon.svg",
  "./hub/css/a11y.css",
  "./hub/css/ambience.css",
  "./hub/css/aurelia-letters.css",
  "./hub/css/base.css",
  "./hub/css/calm-panel.css",
  "./hub/css/camp-messenger.css",
  "./hub/css/cinematic.css",
  "./hub/css/desert-farewell.css",
  "./hub/css/desert-map.css",
  "./hub/css/field-journal.css",
  "./hub/css/game-radio.css",
  "./hub/css/game-toolbar.css",
  "./hub/css/gate-profiles.css",
  "./hub/css/hint-ladder.css",
  "./hub/css/layout.css",
  "./hub/css/ledger-balance.css",
  "./hub/css/ledger-complete.css",
  "./hub/css/living-mirror.css",
  "./hub/css/path-themes.css",
  "./hub/css/previously.css",
  "./hub/css/relic-use.css",
  "./hub/css/sandstorm.css",
  "./hub/css/stage-frame.css",
  "./hub/css/stage-theme.css",
  "./hub/css/stations/desert-reward.css",
  "./hub/css/stations/s10-chasm-walk.css",
  "./hub/css/stations/s10-whispering-chasm.css",
  "./hub/css/stations/s11-salt-playa.css",
  "./hub/css/stations/s12-desert-lexicon.css",
  "./hub/css/stations/s13-oasis-clepsydra.css",
  "./hub/css/stations/s13-oasis-visions.css",
  "./hub/css/stations/s13b-gates-tower-ii.css",
  "./hub/css/stations/s14-sun-monolith.css",
  "./hub/css/stations/s14b-sun-monolith-3d.css",
  "./hub/css/stations/s15-sandstone-labyrinth.css",
  "./hub/css/stations/s15b-interludes.css",
  "./hub/css/stations/s15b-labyrinth-3d.css",
  "./hub/css/stations/s16-cairn-iv.css",
  "./hub/css/stations/s16b-pillars-3d.css",
  "./hub/css/stations/s17-solstice-arch.css",
  "./hub/css/stations/s17b-solstice-3d.css",
  "./hub/css/stations/s18-polybius-stele.css",
  "./hub/css/stations/s18b-stele-3d.css",
  "./hub/css/stations/s19-oracle-horizon.css",
  "./hub/css/stations/s19b-oracle-3d.css",
  "./hub/css/stations/s20-masks-gate.css",
  "./hub/css/stations/s20b-masks-3d.css",
  "./hub/css/stations/s21-camera-obscura.css",
  "./hub/css/stations/s21b-camera-3d.css",
  "./hub/css/stations/s22-whispering-gallery.css",
  "./hub/css/stations/s22b-gallery-3d.css",
  "./hub/css/stations/s23-automaton-orchestra.css",
  "./hub/css/stations/s23b-orchestra-3d.css",
  "./hub/css/stations/s24-fly-tower.css",
  "./hub/css/stations/s24b-fly-3d.css",
  "./hub/css/stations/s25-shadow-theatre.css",
  "./hub/css/stations/s25b-shadow-3d.css",
  "./hub/css/stations/s26-hall-of-mirrors.css",
  "./hub/css/stations/s26b-mirrors-3d.css",
  "./hub/css/stations/s27-kaleidoscope-lantern.css",
  "./hub/css/stations/s27b-lantern-3d.css",
  "./hub/css/stations/s28-mirror-stage.css",
  "./hub/css/stations/s28b-mirror-3d.css",
  "./hub/css/stations/s29-cold-dome.css",
  "./hub/css/stations/s30-burnt-chart.css",
  "./hub/css/stations/s31-alignment.css",
  "./hub/css/stations/s31b-bridge-memory.css",
  "./hub/css/stations/s52-fourth-door.css",
  "./hub/css/tower-dome.css",
  "./hub/css/tower-frame.css",
  "./hub/css/trail-overlays.css",
  "./hub/css/view-archives.css",
  "./hub/css/view-chronicles.css",
  "./hub/css/view-cipher.css",
  "./hub/css/view-trail.css",
  "./hub/css/view-transmissions.css",
  "./hub/css/view-workshop.css",
  "./hub/css/wire-ceremony.css",
  "./hub/css/wire-chapters.css",
  "./hub/css/workshop-chat.css",
  "./hub/js/a11y.js",
  "./hub/js/ambience.js",
  "./hub/js/aurelia-letters.js",
  "./hub/js/calm-panel.js",
  "./hub/js/cinematic.js",
  "./hub/js/cloud-config.js",
  "./hub/js/cloud-save.js",
  "./hub/js/dawn-map-layer.js",
  "./hub/js/desert-farewell.js",
  "./hub/js/engine/eclipse-figure.js",
  "./hub/js/engine/eclipse-fx.js",
  "./hub/js/engine/eclipse-scenery.js",
  "./hub/js/engine/story-chat.js",
  "./hub/js/field-journal.js",
  "./hub/js/game-frame.js",
  "./hub/js/game-radio.js",
  "./hub/js/game-toolbar.js",
  "./hub/js/gates-road.js",
  "./hub/js/glyph-card.js",
  "./hub/js/hide-solve-shortcuts.js",
  "./hub/js/hint-ladder.js",
  "./hub/js/hub-core.js",
  "./hub/js/journey-profile.js",
  "./hub/js/ledger-balance.js",
  "./hub/js/ledger-complete.js",
  "./hub/js/mirror-speaker.js",
  "./hub/js/music-composer.js",
  "./hub/js/offline.js",
  "./hub/js/peak-watch.js",
  "./hub/js/previously.js",
  "./hub/js/profiles.js",
  "./hub/js/relic-use.js",
  "./hub/js/reward-screen.js",
  "./hub/js/sandstorm-lockdown.js",
  "./hub/js/satchel-and-cairn-one.js",
  "./hub/js/sheet-seals.js",
  "./hub/js/stage-frame.js",
  "./hub/js/stage-pause.js",
  "./hub/js/stations/s10-desert-map-and-chasm.js",
  "./hub/js/stations/s10-whispering-chasm.js",
  "./hub/js/stations/s11-salt-playa.js",
  "./hub/js/stations/s12-desert-lexicon.js",
  "./hub/js/stations/s13-oasis-clepsydra.js",
  "./hub/js/stations/s13-oasis-visions.js",
  "./hub/js/stations/s13b-gates-extras.js",
  "./hub/js/stations/s13b-gates-tower-ii.js",
  "./hub/js/stations/s13c-night-erg.js",
  "./hub/js/stations/s14-sun-monolith.js",
  "./hub/js/stations/s15-sandstone-labyrinth.js",
  "./hub/js/stations/s15b-stones-dream.js",
  "./hub/js/stations/s15c-bridge-spyglass.js",
  "./hub/js/stations/s16-cairn-iv.js",
  "./hub/js/stations/s17-solstice-arch.js",
  "./hub/js/stations/s18-polybius-stele.js",
  "./hub/js/stations/s19-oracle-horizon.js",
  "./hub/js/stations/s20-masks-gate.js",
  "./hub/js/stations/s21-camera-obscura.js",
  "./hub/js/stations/s22-whispering-gallery.js",
  "./hub/js/stations/s23-automaton-orchestra.js",
  "./hub/js/stations/s24-fly-tower.js",
  "./hub/js/stations/s25-shadow-theatre.js",
  "./hub/js/stations/s26-hall-of-mirrors.js",
  "./hub/js/stations/s27-kaleidoscope-lantern.js",
  "./hub/js/stations/s28-mirror-stage.js",
  "./hub/js/stations/s29-cold-dome.js",
  "./hub/js/stations/s30-burnt-chart.js",
  "./hub/js/stations/s31-alignment.js",
  "./hub/js/stations/s31b-bridge-memory.js",
  "./hub/js/stations/s52-fourth-door.js",
  "./hub/js/story-point.js",
  "./hub/js/tester-answers-data.js",
  "./hub/js/tester-answers.js",
  "./hub/js/tester-panel.js",
  "./hub/js/tower-frame.js",
  "./hub/js/wire-ceremony.js",
  "./hub/js/wire-script-bridge.js",
  "./hub/js/wire-script-marches.js",
  "./hub/js/wire-script-mirror.js",
  "./hub/js/wire-script-monolith.js",
  "./hub/js/wire-script-peaks.js",
  "./hub/js/wire-script-stage.js",
  "./hub/js/wire-script-tower.js",
  "./hub/js/wire-show.js",
  "./shared/navigator.css",
  "./shared/navigator.js"
];
// </offline-list>
var HUB = 'eclipse-hub-' + VERSION;
var VISITED = 'eclipse-visited';
var FONTS = ['https://fonts.googleapis.com', 'https://fonts.gstatic.com'];

// Pages of the site are kept without their query (the Hub reads it, the server does not). The published
// site answers ".../index.html" with a redirect to ".../": both names find the same page
function aliases(url) {
  var u = new URL(url);
  u.hash = '';
  if (u.origin !== self.location.origin) return [u.href];   // a font: its address names it, query and all
  u.search = '';
  var list = [u.href];
  if (/\/index\.html$/.test(u.pathname)) list.push(u.href.replace(/index\.html$/, ''));
  else if (/\/$/.test(u.pathname)) list.push(u.href + 'index.html');
  return list;
}
// A redirected answer cannot be given back to a page: keep its body under the address that was asked
function clean(res) {
  if (!res.redirected) return Promise.resolve(res);
  return res.blob().then(function (body) { return new Response(body, { status: res.status, statusText: res.statusText, headers: res.headers }); });
}
function lookup(name, url) {
  return caches.open(name).then(function (cache) {
    var list = aliases(url), i = 0;
    function next() {
      if (i >= list.length) return undefined;
      return cache.match(list[i++]).then(function (hit) { return hit || next(); });
    }
    return next();
  });
}
// Audio and video ask for a slice (Range); a kept file answers with that slice
function slice(request, res) {
  var m = /bytes=(\d*)-(\d*)/.exec(request.headers.get('range') || '');
  if (!m) return res;
  return res.blob().then(function (blob) {
    var start = m[1] ? parseInt(m[1], 10) : Math.max(0, blob.size - parseInt(m[2], 10));
    var end = m[1] && m[2] ? Math.min(parseInt(m[2], 10), blob.size - 1) : blob.size - 1;
    var headers = new Headers(res.headers);
    headers.set('Content-Range', 'bytes ' + start + '-' + end + '/' + blob.size);
    headers.set('Content-Length', String(end - start + 1));
    return new Response(blob.slice(start, end + 1), { status: 206, statusText: 'Partial Content', headers: headers });
  });
}

self.addEventListener('install', function (event) {
  event.waitUntil(caches.open(HUB).then(function (cache) {
    return Promise.all(PRECACHE.map(function (url) {
      // 'no-cache' asks the server whether each file changed: a new version downloads only what did
      return fetch(new Request(url, { cache: 'no-cache' })).then(function (res) {
        if (!res.ok) throw new Error(url + ': HTTP ' + res.status);
        return clean(res).then(function (body) { return cache.put(url, body); });
      });
    }));
  }));
});

self.addEventListener('activate', function (event) {
  event.waitUntil(caches.keys().then(function (names) {
    return Promise.all(names.filter(function (n) { return n.indexOf('eclipse-hub-') === 0 && n !== HUB; })
      .map(function (n) { return caches.delete(n); }));
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener('message', function (event) {
  if (event.data === 'eclipse-sw-update') self.skipWaiting();
});

self.addEventListener('fetch', function (event) {
  var req = event.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  if (url.origin !== self.location.origin && FONTS.indexOf(url.origin) < 0) return;   // the cloud save goes straight out
  var ranged = req.headers.has('range');
  event.respondWith(lookup(HUB, req.url).then(function (hub) {
    if (hub) return ranged ? slice(req, hub) : hub;
    return lookup(VISITED, req.url).then(function (kept) {
      if (ranged) return kept ? slice(req, kept) : fetch(req);
      // a game or a font: the kept copy answers at once and the signal, when there is one, refreshes it
      var fresh = fetch(req).then(function (res) {
        if (res.ok || res.type === 'opaque') {
          var copy = res.clone();
          event.waitUntil(clean(copy).then(function (body) {
            return caches.open(VISITED).then(function (c) { return c.put(aliases(req.url)[0], body); });
          }).catch(function () {}));
        }
        return res;
      });
      if (!kept) return fresh;
      event.waitUntil(fresh.catch(function () {}));
      return kept;
    });
  }));
});
