# Station 27 · The Kaleidoscope Lantern — data from s27/INTEGRATION.md
MODAL_ID = 'modal-kaleidoscope-lantern'
FLAG = 'order_kaleidoscope_lantern_completed'
FRAGMENT = 'mirror_fragment_8'
RELIC_IDS = ['mirror_fragment_8', 'aurelia_iron_pin']
RELICS = '''        mirror_fragment_8: {
          id: "mirror_fragment_8",
          name: "Fragment VIII of the Mirror · The Kaleidoscope Lantern",
          category: "Mirror Fragment",
          image: "assets/items/item_mirror_fragment_8.svg",
          origin: "The Kaleidoscope Lantern · Tower III · Station 27",
          summary: "A shard of old silvered glass. In it, a lamp-post with two globes, in falling snow.",
          lore: "It lay in a little drawer in the base of the Kaleidoscope Lantern, which opened when the passage dial took its word. The lantern had kept it since 1970. Eight of nine."
        },
        aurelia_iron_pin: {
          id: "aurelia_iron_pin",
          name: "Aurelia’s Iron Pin",
          category: "Order Relic",
          image: "assets/items/item_aurelia_iron_pin.svg",
          origin: "The gear train of the Kaleidoscope Lantern · Tower III · Station 27",
          summary: "A hand-forged iron pin with a ring for a head, a little bent, grey with the dust of fifty-six years.",
          lore: "In 1970 Aurelia dropped it into the gear train of the lantern so that no stranger could turn the glass. Hermes saw it there in 1998 and left it. Silvia freed it, and Aurelia put it into Hermes’s hand without a word."
        },
'''
EXTRAS = '''        mirror_fragment_8: {
          filterGroup: 'relic',
          nodeId: 47,
          inscription: "A lamp-post with two globes, in falling snow · it waited in the base of the lantern.",
          hermesNote: () => "Eight of nine, Silvia. One more, and the mirror of Tower III is whole."
        },
        aurelia_iron_pin: {
          filterGroup: 'relic',
          nodeId: 47,
          inscription: "Forged by hand · it held the glass on the northern angle for fifty-six years.",
          hermesNote: () => "She locked the lantern with it, and the observatory had a lock just like it once. I am keeping it for the way home."
        }'''
INQUIRIES = '''        {
          id: "inq-lantern-angle",
          title: "What is “the northern angle”?",
          category: "Tower III",
          group: "stage",
          answer: "On the page “The Kaleidoscope Lantern” Aurelia wrote that she turned the glass to the northern angle, and a beam of amber light showed her companions the way through the high archway. A lantern in a round gallery can throw its light at any of the eight arches. Only one of them faces north, and the old builders marked it the way sailors marked their wind-roses: a lily for the north, a cross for the east. The stair from the stage always comes up on the side away from the terrace."
        },
        {
          id: "inq-lantern-terrace",
          title: "What did we find on the northern terrace?",
          category: "Tower III",
          group: "stage",
          answer: "When the passage dial took its word, a little drawer in the base of the lantern slid open with Fragment VIII in it: a lamp-post with two globes, in falling snow. Then the door under the lily opened onto a terrace under the stars. Across the gorge a line of torches was climbing toward the ice and the peak of Tower I. Under a stone on the balustrade lay a folded note with the seal of a circle cut by a line: “The last door does not need me. Walk.” Aurelia read it twice and said nothing."
        }'''
REQ_KEYS = [('mirrors', 'order_hall_of_mirrors_completed', 'Station 26'), ('lantern', 'order_kaleidoscope_lantern_completed', 'Station 27')]
REQ_KEY = REQ_KEYS[1]
REQS = [('inq-lantern-angle', 'mirrors'), ('inq-lantern-terrace', 'lantern')]
SHEETS = [('25A', "{ title: 'The Kaleidoscope Lantern', note: 'The great lantern of the theatre, its glass waiting to be set.', path: 'stage', node: 47, nodeLabel: 'Station 27 · The Kaleidoscope Lantern' }")]
TESTER_COMPLETE = [['order_kaleidoscope_lantern_pin', 'true'], ['order_kaleidoscope_lantern_north', 'true'], ['order_kaleidoscope_lantern_ring', '0'],
                   ['order_kaleidoscope_lantern_prisms', '[3,3,3,3,3]']]
TESTER_KEYS = ['order_kaleidoscope_lantern_pin', 'order_kaleidoscope_lantern_north', 'order_kaleidoscope_lantern_ring', 'order_kaleidoscope_lantern_prisms',
               'order_kaleidoscope_lantern_howto', 'order_kaleidoscope_lantern_cine_intro', 'order_kaleidoscope_lantern_cine_outro',
               'order_kaleidoscope_lantern_answer', 'order_kaleidoscope_lantern_key_used', 'order_glyph_m']
PAGE = '''        s27: {
          note: 'Tower III, the Kaleidoscope Lantern. A round gallery thirty paces above the stage, eight arches, and Aurelia’s iron pin still in the gears. Silvia rocked it free, found the lily over the north arch, and set the five prisms until the light spelt its word on the passage dial.',
          quote: 'North. For once, the needle and the light agreed.',
          earned: ['Fragment VIII of the mirror', 'Aurelia’s iron pin', 'A note under a stone: “The last door does not need me. Walk.”'], sketch: T + 'kaleidoscope_lantern_preview.webp'
        }'''
PREVIOUSLY = 'High under the dome of Tower III, Silvia freed Aurelia’s old pin from the gears of the Kaleidoscope Lantern, turned its amber light to the northern angle, and read the word of the light on the passage dial. The door to the northern terrace opened, and the eighth piece of the mirror was hers.'
BED = "{ name: 'the lantern gallery', drone: [0.05, 65.4, 98], drips: [0.04, 0.12], music: 'stage' }"
RADIO_OPEN = ['We are thirty paces above the stage, Silvia, and the lantern is right in front of me. Guide my hands.',
              'Eight arches, one light. Aurelia knows which one. So does your page.']
