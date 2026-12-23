/**
 * The course, drawn in cells of 50 × 50 pixels, one section after the other.
 * Each section's last line lies on the floor; lines above stack upwards.
 * The tests check that every section can be finished and that no jump needs a too exact timing.
 *
 * `#` block · `=` slab (top half of a cell) · `^` spike · `v` hanging spike · space: empty
 */
export const SECTIONS: readonly (readonly string[])[] = [
  // Warm-up: single and double spikes.
  [
    "                ^        ^        ^^         ^^        ^       ^^      ",
  ],
  // First blocks: jump on, run along, step up, drop down.
  [
    "               ####                         ",
    "     ###########  ####      ^      ####  ^  ",
  ],
  // Spike pits between blocks.
  [
    "   ######^^####^^^####^######     ^^     ",
  ],
  // Hanging spikes: stay low, then jump right after them.
  [
    "        ######                ######           ",
    "        vvvvvv                vvvvvv           ",
    "                ^                       ^^     ",
  ],
  // Stairs up and a long fall.
  [
    "                        ####           ",
    "                 ###########           ",
    "          ##################           ",
    "    ########################    ^      ",
  ],
  // Up on slabs over a field of spikes and down again.
  [
    "                    ===                     ",
    "              ===          ===              ",
    "        ###                       ===       ",
    "  #########^^^^^^^^^^^^^^^^^^^^^^^^^^^      ",
  ],
  // Rhythm: spike, spike, spike.
  [
    "    ^     ^     ^     ^^     ^     ^^     ^     ",
  ],
  // Block hopping with spikes on top.
  [
    "             ^         ^^                  ",
    "    ########################     ^    ^^    ",
  ],
  // A tunnel with hanging spikes: jump from the floor, never from a block.
  [
    "        ##############################        ",
    "        vvvvvvvvvvvvvvvvvvvvvvvvvvvvvv        ",
    "                                              ",
    "                                              ",
    "            ^      ####     ^^    ####     ^  ",
  ],
  // Towers: up one block at a time.
  [
    "                                    ###           ",
    "                         ##############           ",
    "              #########################           ",
    "    ###################################   ^^      ",
  ],
  // Final run: everything at once.
  [
    "                          ===                     ######                        ",
    "              ###   ===          ===              vvvvvv                        ",
    "        #########                       ===                                     ",
    "  ###############^^^^^^^^^^^^^^^^^^^^^^^^^^^^                ^      ^^     ^    ",
  ],
]
