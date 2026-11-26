// Tools for trying the module out. They are hidden until the crate picture
// on the Printer Hats page is clicked five times quickly. Set both to false
// before sharing the module to remove them completely.

/** The "Add 5 crates" buttons, one per crate type, in the hidden test tools. */
export const TEST_TOOLS = true as boolean;

/** How many crates the button adds. */
export const TEST_CRATES = 5;

/**
 * The "Next crate" panel in the hidden test tools: pick
 * the hat and variant the next crate gives. For debugging and for recording
 * a reveal. Set to false to remove it.
 */
export const RIG_TOOLS = true as boolean;
