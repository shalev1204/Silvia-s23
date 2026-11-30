# Station 23 · The Automaton Orchestra — data from s23/INTEGRATION.md
MODAL_ID = 'modal-automaton-orchestra'
FLAG = 'order_automaton_orchestra_completed'
FRAGMENT = 'mirror_fragment_4'
RELIC_IDS = ['mirror_fragment_4', 'lutenist_key']
RELICS = '''        mirror_fragment_4: {
          id: "mirror_fragment_4",
          name: "Fragment IV of the Mirror · The Automaton Orchestra",
          category: "Mirror Fragment",
          image: "assets/items/item_mirror_fragment_4.svg",
          origin: "The Automaton Orchestra · Tower III · Station 23",
          summary: "A shard of silvered glass with a winged horse in it, in bronze, rearing.",
          lore: "When the orchestra had played the song in the mirror, the drum turned once more by itself and a drawer opened in its end. It lay inside, beside a note sealed with ash. Four of nine."
        },
        lutenist_key: {
          id: "lutenist_key",
          name: "The Lutenist’s Key",
          category: "Clockwork",
          image: "assets/items/item_lutenist_key.svg",
          origin: "The Automaton Orchestra · Tower III · Station 23",
          summary: "The brass winding key of the clockwork players, with a lute on its bow.",
          lore: "It lay under the lutenist’s stool, dropped long ago. Aurelia says the Order’s machines all wind from the same gear. She closed Hermes’s hand round it: keep it, we will need it higher up."
        },
'''
EXTRAS = '''        mirror_fragment_4: {
          filterGroup: 'relic',
          nodeId: 43,
          inscription: "A winged horse in bronze · it rang once when the last bolt slid back.",
          hermesNote: () => "Four of nine, Silvia. The mirror is almost half itself again."
        },
        lutenist_key: {
          filterGroup: 'relic',
          nodeId: 43,
          inscription: "A lute on its bow · the square end fits a clockwork arbor.",
          hermesNote: () => "Aurelia says every machine of the Order winds from the same gear. I keep it in the pocket with the pencils."
        }'''
INQUIRIES = '''        {
          id: "inq-orchestra-mirror",
          title: "Why would a song be read backwards?",
          category: "Tower III",
          group: "stage",
          answer: "A pin drum is a song written in iron: each pin lifts a hammer as the drum turns past, from one rim to the other. Turn the reading round and you get the song in the mirror, the last note first. Composers loved the trick. Bach wrote a canon in which one voice plays the line forwards while another plays it from the end, and the two fit. The Order used it as a lock: the old song is on the drum for anyone to hear, and only the one who reads it from the opposite rim plays the door open. The page “The Automaton Orchestra” says which way to read; the rust rings keep the old song."
        },
        {
          id: "inq-orchestra-drawer",
          title: "What was in the drawer of the drum?",
          category: "Tower III",
          group: "stage",
          answer: "When the six bolts slid back, the drum turned once more by itself and a drawer opened in its left end. Fragment IV lay in it: a winged horse in bronze, rearing, and nothing in this tower looks like it. Beside it, a note in the same slanted hand as at the gate, sealed with a circle of ash cut by a line: “You were never only the seeker.” The key with a lute on its bow lay under the lutenist’s stool. Aurelia says the Order’s machines all wind from the same gear, so it goes up the stair with us."
        }'''
REQ_KEY = ('orchestra', 'order_automaton_orchestra_completed', 'Station 23')
REQS = [('inq-orchestra-mirror', 'gallery'), ('inq-orchestra-drawer', 'orchestra')]
SHEETS = []   # '21B' is already there
TESTER_COMPLETE = [['order_orchestra_heard', 'true'], ['order_orchestra_pins', '[2,1,5,0,5,3]']]
TESTER_KEYS = ['order_orchestra_heard', 'order_orchestra_pins', 'order_orchestra_howto', 'order_orchestra_cine_intro', 'order_glyph_u']
PAGE = '''        s23: {
          note: 'Tower III, the Automaton Orchestra. Three clockwork players on a little stage, a drum with every pin pulled out, and six bolts on the door. Silvia read the old song from the opposite rim.',
          quote: 'Played the right way round, a song only remembers. Played from the end, it opens.',
          earned: ['Fragment IV of the mirror', 'The Lutenist’s Key', 'A second note sealed with ash'], sketch: T + 'automaton_orchestra_preview.webp'
        }'''
PREVIOUSLY = 'In the music room above the gallery, Silvia put the old pins back in their rust rings, heard the song the drum remembered, and played it from the last note to the first. The door opened, and a drawer in the drum gave up the fourth piece of the mirror and a second note sealed with ash.'
BED = "{ name: 'music room', drone: [0.05, 87.31, 130.81], music: 'stage' }"
RADIO_OPEN = ['Three players, and not one pin in their drum. Read me the old song, Silvia, and I will be your hands.']
