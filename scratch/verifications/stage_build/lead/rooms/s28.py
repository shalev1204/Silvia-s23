# Station 28 · The Stage of the Mirror Speaker — data from s28/INTEGRATION.md
MODAL_ID = 'modal-mirror-stage'
FLAG = 'order_mirror_stage_completed'
FRAGMENT = 'mirror_fragment_9'
RELIC_IDS = ['mirror_fragment_9', 'meridian_dial']
RELICS = '''        mirror_fragment_9: {
          id: "mirror_fragment_9",
          name: "Fragment IX of the Mirror · The Stage of the Mirror Speaker",
          category: "Mirror Fragment",
          image: "assets/items/item_mirror_fragment_9.svg",
          origin: "The Stage of the Mirror Speaker · Tower III · Station 28",
          summary: "The last ninth of the mirror of Tower III: a great door under the middle arch, open, with light inside.",
          lore: "When the eight pieces were in the frame, a woman in grey who was only ever in the side mirror bent down, and when she stood up a ninth piece lay on the velvet. Silvia laid it last. Nine of nine: the mirror is whole."
        },
        meridian_dial: {
          id: "meridian_dial",
          name: "The Meridian Dial",
          category: "Instrument of the Order",
          image: "assets/items/item_meridian_dial.svg",
          origin: "The crest of the great frame · Tower III · Station 28",
          summary: "The brass sun from the crest of the mirror frame. On its back, a small dial with a single needle, set at 354°.",
          lore: "When the glass spoke, the brass sun on the crest of the frame turned and came loose in Aurelia’s hand. On its back, a dial with one needle, almost due north. It remembers a bearing, and waits to be held up somewhere it matters."
        },
'''
EXTRAS = '''        mirror_fragment_9: {
          filterGroup: 'relic',
          nodeId: 48,
          inscription: "A door under the middle arch, open, with light · laid last, by her hand.",
          hermesNote: () => "Nine of nine, Silvia. I never thought I would see that mirror whole again."
        },
        meridian_dial: {
          filterGroup: 'relic',
          nodeId: 48,
          inscription: "The brass sun of the crest · its needle stays at 354°.",
          hermesNote: () => "Almost due north, and not quite. Somebody set that needle on purpose. Keep it close."
        }'''
INQUIRIES = '''        {
          id: "inq-mstage-pieces",
          title: "In what order do the pieces go back?",
          category: "Tower III",
          group: "stage",
          answer: "In the order the rooms gave them to us, Silvia, and the mirror itself keeps count: Gap I at the top right, then round the glass like the hand of a clock, to Gap IX at the top left. Every piece holds a small drawing, a part of what the whole glass shows: a moon, a window with a candle, an arch and a balcony, a winged horse, a stair, a fountain, a copper roof, a lamp-post in the snow. The gap that glows names the room. Think of what that room gave you."
        },
        {
          id: "inq-mstage-house",
          title: "What did the whole mirror show?",
          category: "Tower III",
          group: "stage",
          answer: "Not the stage. A great house in the snow, at night, with five arches high on its front and its middle door open and full of light. When Silvia had counted the arches, the glass spoke the name of the house, backwards first, as a mirror would, and then the right way round. And far behind the house, on a mountain road, a small light was climbing. I did not say anything about that light. I am not saying anything now."
        }'''
REQ_KEYS = [('lantern', 'order_kaleidoscope_lantern_completed', 'Station 27'), ('mirrorstage', 'order_mirror_stage_completed', 'Station 28')]
REQ_KEY = REQ_KEYS[1]
REQS = [('inq-mstage-pieces', 'lantern'), ('inq-mstage-house', 'mirrorstage')]
SHEETS = [('26A', "{ title: 'The Stage of the Mirror Speaker', note: 'The last room: the stage where the mirror of Tower III hangs.', path: 'stage', node: 48, nodeLabel: 'Station 28 · The Stage of the Mirror Speaker' }")]
TESTER_COMPLETE = [['order_mirror_stage_set', '9'], ['order_mirror_stage_arches', '[0,1,2,3,4]']]
TESTER_KEYS = ['order_mirror_stage_set', 'order_mirror_stage_arches', 'order_mirror_stage_misses', 'order_mirror_stage_started',
               'order_mirror_stage_howto', 'order_mirror_stage_cine_intro']
PAGE = '''        s28: {
          note: 'Tower III, the stage at the top. The mirror of the tower in its great gilt frame, broken into nine. Silvia laid the pieces back in the order the rooms gave them, and the ninth came from a woman in grey who was only ever in the glass. The whole mirror showed a house in the snow, and it spoke its name.',
          quote: 'The mirror never forgets what it has once reflected.',
          earned: ['Fragment IX of the mirror', 'The Meridian Dial', 'The name the glass spoke'], sketch: T + 'mirror_stage_preview.webp'
        }'''
PREVIOUSLY = 'On the stage at the top of Tower III, Silvia laid the nine pieces of the mirror back in the order she had won them, the last one given by the woman in the glass. The whole mirror showed a house in the snow, and when she had counted the five arches of its loggia, it spoke the name of the place.'
BED = "{ name: 'empty stage', drone: [0.05, 61.7, 92.5], drips: [0.03, 0.1], music: 'stage' }"
RADIO_OPEN = ['A real stage, Silvia. Boards, footlights, and a mirror taller than me in a gilt frame, broken into nine. Aurelia will not take her eyes off it.',
              'Eight pieces on the velvet, and I can feel every room we walked through in them. One at a time. The glowing gap first.']
