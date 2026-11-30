# Station 24 · The Fly Tower — data from s24/INTEGRATION.md
MODAL_ID = 'modal-fly-tower'
FLAG = 'order_fly_tower_completed'
FRAGMENT = 'mirror_fragment_5'
RELIC_IDS = ['mirror_fragment_5', 'brass_plumb_bob']
RELICS = '''        mirror_fragment_5: {
          id: "mirror_fragment_5",
          name: "Fragment V of the Mirror · The Fly Tower",
          category: "Mirror Fragment",
          image: "assets/items/item_mirror_fragment_5.svg",
          origin: "The Fly Tower · Tower III · Station 24",
          summary: "A tall shard of silvered glass with a stair of white stone in it, and a lamp above the stair.",
          lore: "It lay in a slot of the sill under the iron curtain, wrapped in grey velvet, and the slot opened only when the curtain rose. Five of nine."
        },
        brass_plumb_bob: {
          id: "brass_plumb_bob",
          name: "The Brass Plumb-Bob",
          category: "Instrument of the Order",
          image: "assets/items/item_brass_plumb_bob.svg",
          origin: "The clinometer of the Fly Tower · Tower III · Station 24",
          summary: "A heavy brass bob on a waxed line, turned like a spinning top, with the eclipse of the Order engraved on its belly.",
          lore: "It hung from the star of the clinometer and found the true vertical while the knives worked above. Hermes unhooked it when the curtain had risen: a tower that has lost its line will need one."
        },
'''
EXTRAS = '''        mirror_fragment_5: {
          filterGroup: 'relic',
          nodeId: 44,
          inscription: "A stair of white stone under a lamp · it was waiting under the iron curtain.",
          hermesNote: () => "Five of nine, Silvia. More than half the mirror is ours now."
        },
        brass_plumb_bob: {
          filterGroup: 'relic',
          nodeId: 44,
          inscription: "The eclipse of the Order on its belly · it always finds the floor.",
          hermesNote: () => "Hold the line still and it will tell you which way is down, even in the dark. We will need that again."
        }'''
INQUIRIES = '''        {
          id: "inq-fly-clinometer",
          title: "Why must the plumb-bob hang still?",
          category: "Tower III",
          group: "stage",
          answer: "A plumb-bob is the oldest tool of builders: a weight on a line always points to the centre of the Earth, so the line is the true vertical. Serlio and Sabbatini hung one from the beam of the fly tower over a bronze arc of degrees. When the beam tilts, the arc tilts with it and the line does not, so the mark under the line tells how far the beam leans. A swinging bob tells nothing; a still one tells the truth. The page “The Fly Tower” says which mark lets the safety brake go."
        },
        {
          id: "inq-fly-cradle",
          title: "What was under the iron curtain?",
          category: "Tower III",
          group: "stage",
          answer: "When the west cradle weighed exactly what the bronze plate said, the iron curtain rose into the tower by itself, the way stage scenery has always flown: a counterweight for every load. Under it, in a slot of the stone sill, lay Fragment V on grey velvet: a stair of white stone, and a lamp above it. On the oak of the cradle Aurelia found her own chalk from 1970: three strokes, three strokes, three strokes and a V. She had loaded it the same way, long before the Ashes came."
        }'''
REQ_KEY = ('flytower', 'order_fly_tower_completed', 'Station 24')
REQS = [('inq-fly-clinometer', 'orchestra'), ('inq-fly-cradle', 'flytower')]
SHEETS = [('22A', "{ title: 'The Fly Tower', note: 'High above the stage, ropes, pulleys and counterweights hold the scenery.', path: 'stage', node: 44, nodeLabel: 'Station 24 · The Fly Tower' }")]
TESTER_COMPLETE = []
TESTER_KEYS = ['order_fly_tower_calm', 'order_fly_tower_chief', 'order_fly_tower_falls', 'order_fly_tower_time', 'order_fly_tower_howto', 'order_fly_tower_cine_intro', 'order_glyph_y']
PAGE = '''        s24: {
          note: 'Tower III, the Fly Tower. The Ashes were cutting the lines of the iron curtain over our heads, one by one. Silvia read the arc, settled the bob, and counted out the weight in the old numbers. The curtain went up like a breath.',
          quote: 'A still bob tells the truth. A swinging one only tells you that you are in a hurry.',
          earned: ['Fragment V of the mirror', 'The brass plumb-bob', 'Aurelia’s tally on the cradle: III · III · III · V, 1970'], sketch: T + 'fly_tower_preview.webp'
        }'''
PREVIOUSLY = 'Under the fly tower of Tower III, Silvia settled the plumb-bob on its mark while the Ashes cut the lines above, and weighed the west cradle against the iron curtain. It rose, and the fifth piece of the mirror lay in the sill beneath it.'
BED = "{ name: 'fly tower', drone: [0.05, 65.4, 98], drips: [0.05, 0.15], music: 'stage' }"
RADIO_OPEN = ['Ropes everywhere, Silvia, and knives somewhere above them. I have my hand on the wheel. Tell me when to stop.',
              'The curtain is lower than it was a minute ago. Steady. Steady is faster than quick.']
