/**
 * A level 20 Wizard (School of Evocation) built on SRD 5.2 (CC-BY-4.0) content, as a
 * large, realistic stress-test sheet. All descriptions are short original paraphrases.
 *
 *   import { formulas, document, scaled } from './fixtures/wizard-20.mjs';
 */

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** @type {Record<string, { id: string, formula: string, view?: 'sign' | 'dots' }>} */
const F = {};
/** Defines a formula and returns its id, so blocks can reference it inline. */
const f = (id, formula, extra = {}) => {
	if (F[id]) throw Error(`Duplicate formula ${id}`);
	F[id] = { id, formula: String(formula), ...extra };
	return id;
};
const sign = (id, formula) => f(id, formula, { view: 'sign' });
const toggle = (id, on = false) => f(id, on ? 'true' : 'false');
const idOf = (name) =>
	name
		.toUpperCase()
		.replace(/[^A-Z0-9]+/g, '_')
		.replace(/^_|_$/g, '');
/** `({A} ? 1 : 0) + ({B} ? 1 : 0) …`: how many of the boolean fields are true. */
const countTrue = (ids) => (ids.length ? ids.map((id) => `({${id}} ? 1 : 0)`).join(' + ') : '0');

const text = (cls, value) => ({
	type: 'textBlock',
	attrs: { class: cls },
	content: [{ type: 'text', text: value }]
});
const box = (cls, ...content) => ({
	type: 'container',
	attrs: { class: cls },
	content: content.flat(Infinity)
});
const value = (cls, field, label = '') => ({
	type: 'formula',
	attrs: { class: cls, field, label, showLabel: Boolean(label) }
});
const check = (cls, field, label = '') => ({
	type: 'checkmark',
	attrs: { class: cls, label, field }
});
const section = (heading, ...content) =>
	box('sheet-section', text('sheet-heading', heading), ...content);
const checkRow = (label, field, valueField) =>
	box('check-row', check('prof-check', field, label), value('row-value', valueField));
const slotRow = (label, fields) =>
	box('slot-row', text('row-label', label), ...fields.map((id) => check('slot-check', id)));
const notesText = (...paragraphs) => paragraphs.map((p) => text('sheet-note', p));

/**
 * A card with a details dialog. `shown` lists [label, field] pairs rendered on the card;
 * `properties` lists [label, field] pairs in the dialog; `notes` maps title → content.
 */
const element = ({ name, shown = [], properties = [], notes = {}, roll = '' }) => ({
	type: 'element',
	attrs: {
		class: 'sheet-element',
		properties: properties.map(([label, field]) => ({ label, field })),
		notes: Object.entries(notes).map(([title, content]) => ({ title, content })),
		clickAction: roll ? 'roll' : Object.keys(notes).length ? 'notes' : 'properties',
		rollField: roll
	},
	content: [
		text('row-label', name),
		...shown.map(([label, field]) => value('row-value', field, label))
	]
});
const elementList = (...elements) => box('element-list', ...elements);

// ---------------------------------------------------------------------------
// Core numbers
// ---------------------------------------------------------------------------

f('LEVEL', '20');
sign('PROF', 'ceil({LEVEL} / 4) + 1');
f('XP', '355000');
f('D20', '1d20');
f('EXHAUSTION', '0');
sign('D20_PENALTY', '-2 * {EXHAUSTION}');
toggle('HEROIC_INSPIRATION');

// Point buy 15/14/13/12/10/8, Sage +2 INT +1 CON, ASIs at 4/8/12/16, Boon of Spell Recall +1 INT.
const abilities = [
	['STR', 'Strength', 8, '0'],
	['DEX', 'Dexterity', 13, '2'],
	['CON', 'Constitution', 14, '1 + 1 + 1'],
	['INT', 'Intelligence', 15, '2 + 1 + 2 + 1'],
	['WIS', 'Wisdom', 12, '1'],
	['CHA', 'Charisma', 10, '0']
];
for (const [key, , base, bonus] of abilities) {
	f(`${key}_BASE`, base);
	f(`${key}_BONUS`, bonus);
	f(`${key}_CAP`, key === 'INT' ? '30' : '20');
	f(key, `min({${key}_BASE} + {${key}_BONUS}, {${key}_CAP})`);
	sign(`${key}_MOD`, `floor(({${key}} - 10) / 2)`);
	f(`${key}_CHECK`, `1d20 + {${key}_MOD} + {D20_PENALTY}`);
}

// Attunement and worn gear feed AC, saves and spellcasting.
toggle('ATTUNE_ROBE', true);
toggle('ATTUNE_STAFF', true);
toggle('ATTUNE_RING', true);
toggle('ATTUNE_PEARL', false);
f('ATTUNE_MAX', '3');
f('ATTUNED_COUNT', countTrue(['ATTUNE_ROBE', 'ATTUNE_STAFF', 'ATTUNE_RING', 'ATTUNE_PEARL']));
f('ATTUNE_OK', '{ATTUNED_COUNT} <= {ATTUNE_MAX}');
toggle('MAGE_ARMOR', false);
toggle('SHIELD_UP', false);
sign('ITEM_SAVE_BONUS', '({ATTUNE_STAFF} ? 2 : 0) + ({ATTUNE_RING} ? 1 : 0)');
sign('ITEM_SPELL_ATTACK', '({ATTUNE_ROBE} ? 2 : 0) + ({ATTUNE_STAFF} ? 2 : 0)');
sign('ITEM_SPELL_DC', '{ATTUNE_ROBE} ? 2 : 0');
f('AC_BASE', '{ATTUNE_ROBE} ? 15 + {DEX_MOD} : ({MAGE_ARMOR} ? 13 + {DEX_MOD} : 10 + {DEX_MOD})');
f('AC', '{AC_BASE} + ({ATTUNE_STAFF} ? 2 : 0) + ({ATTUNE_RING} ? 1 : 0) + ({SHIELD_UP} ? 5 : 0)');

// Saving throws: Wizards are proficient in Intelligence and Wisdom.
for (const [key] of abilities) {
	toggle(`PROF_SAVE_${key}`, key === 'INT' || key === 'WIS');
	sign(`SAVE_${key}`, `{${key}_MOD} + ({PROF_SAVE_${key}} ? {PROF} : 0) + {ITEM_SAVE_BONUS}`);
}

// Skills: Sage (Arcana, History), Wizard (Investigation, Religion), Elf Keen Senses
// (Perception); Scholar gives expertise in Arcana.
const skills = [
	['Acrobatics', 'DEX'],
	['Animal Handling', 'WIS'],
	['Arcana', 'INT'],
	['Athletics', 'STR'],
	['Deception', 'CHA'],
	['History', 'INT'],
	['Insight', 'WIS'],
	['Intimidation', 'CHA'],
	['Investigation', 'INT'],
	['Medicine', 'WIS'],
	['Nature', 'INT'],
	['Perception', 'WIS'],
	['Performance', 'CHA'],
	['Persuasion', 'CHA'],
	['Religion', 'INT'],
	['Sleight of Hand', 'DEX'],
	['Stealth', 'DEX'],
	['Survival', 'WIS']
];
const proficientSkills = ['Arcana', 'History', 'Investigation', 'Religion', 'Perception'];
const scholarSkills = ['Arcana', 'History', 'Investigation', 'Medicine', 'Nature', 'Religion'];
for (const [name, ability] of skills) {
	const id = idOf(name);
	toggle(`PROF_${id}`, proficientSkills.includes(name));
	const expertise = scholarSkills.includes(name) ? ` + ({EXP_${id}} ? {PROF} : 0)` : '';
	if (expertise) toggle(`EXP_${id}`, name === 'Arcana');
	sign(id, `{${ability}_MOD} + ({PROF_${id}} ? {PROF} : 0)${expertise}`);
}
f('PASSIVE_PERCEPTION', '10 + {PERCEPTION}');
f('PASSIVE_INSIGHT', '10 + {INSIGHT}');
f('PASSIVE_INVESTIGATION', '10 + {INVESTIGATION}');

// Vitals
sign('INITIATIVE', '{DEX_MOD}');
f('INITIATIVE_ROLL', '1d20 + {INITIATIVE} + {D20_PENALTY}');
f('SPEED_BASE', '30');
f('SPEED', 'max({SPEED_BASE} - 5 * {EXHAUSTION}, 0)');
f('DARKVISION', '60');
f('HIT_DIE_SIZE', '6');
f('HP_MAX', '{HIT_DIE_SIZE} + ({LEVEL} - 1) * ({HIT_DIE_SIZE} / 2 + 1) + {CON_MOD} * {LEVEL}');
f('HP_CURRENT', '142');
f('HP_TEMP', '0');
f('HP_TOTAL', '{HP_CURRENT} + {HP_TEMP}');
f('BLOODIED', '{HP_CURRENT} <= floor({HP_MAX} / 2)');
f('HIT_DICE_MAX', '{LEVEL}');
f('HIT_DICE_LEFT', '20');
f('HIT_DIE', '1d6 + {CON_MOD}');
f('SHORT_REST_HEAL', '{HIT_DICE_LEFT} * (4 + {CON_MOD})');
const deathSaves = ['SUCCESS', 'FAIL'].flatMap((kind) =>
	[1, 2, 3].map((n) => toggle(`DEATH_${kind}_${n}`))
);
f('DEATH_SUCCESSES', countTrue(deathSaves.slice(0, 3)));
f('DEATH_FAILURES', countTrue(deathSaves.slice(3)));
f('DEATH_SAVE', '1d20');

// Spellcasting
f('SPELL_DC', '8 + {PROF} + {INT_MOD} + {ITEM_SPELL_DC}');
sign('SPELL_ATTACK', '{PROF} + {INT_MOD} + {ITEM_SPELL_ATTACK}');
f('SPELL_ATTACK_ROLL', '1d20 + {SPELL_ATTACK} + {D20_PENALTY}');
f('CANTRIPS_KNOWN', '{LEVEL} >= 10 ? 5 : ({LEVEL} >= 4 ? 4 : 3)');
f('CANTRIP_DICE', '{LEVEL} >= 17 ? 4 : ({LEVEL} >= 11 ? 3 : ({LEVEL} >= 5 ? 2 : 1))');
const preparedTable = [4, 5, 6, 7, 9, 10, 11, 12, 14, 15, 16, 16, 17, 18, 19, 21, 22, 23, 24, 25];
f(
	'PREPARED_MAX',
	preparedTable.reduce(
		(rest, count, index) => `({LEVEL} >= ${index + 1} ? ${count} : ${rest})`,
		'0'
	)
);
sign('EMPOWERED', '{LEVEL} >= 10 ? {INT_MOD} : 0');
f('ARCANE_RECOVERY', 'ceil({LEVEL} / 2)');
toggle('ARCANE_RECOVERY_USED');
f('ARCANE_RECOVERY_LEFT', '{ARCANE_RECOVERY_USED} ? 0 : {ARCANE_RECOVERY}');

// Spell slots by level: [slot level, [character level, slots]...] for a full caster.
const slotTable = {
	1: [
		[1, 2],
		[2, 3],
		[3, 4]
	],
	2: [
		[3, 2],
		[4, 3]
	],
	3: [
		[5, 2],
		[6, 3]
	],
	4: [
		[7, 1],
		[8, 2],
		[9, 3]
	],
	5: [
		[9, 1],
		[10, 2],
		[18, 3]
	],
	6: [
		[11, 1],
		[19, 2]
	],
	7: [
		[13, 1],
		[20, 2]
	],
	8: [[15, 1]],
	9: [[17, 1]]
};
const slotsAtTwenty = {};
for (const [level, steps] of Object.entries(slotTable)) {
	f(
		`SLOTS_${level}`,
		steps.reduce((rest, [at, count]) => `({LEVEL} >= ${at} ? ${count} : ${rest})`, '0')
	);
	const count = steps.at(-1)[1];
	slotsAtTwenty[level] = Array.from({ length: count }, (_, i) => toggle(`SLOT_${level}_${i + 1}`));
	f(`SLOTS_USED_${level}`, countTrue(slotsAtTwenty[level]));
	f(`SLOTS_LEFT_${level}`, `max({SLOTS_${level}} - {SLOTS_USED_${level}}, 0)`);
}
f(
	'SLOTS_LEFT_TOTAL',
	Object.keys(slotTable)
		.map((l) => `{SLOTS_LEFT_${l}}`)
		.join(' + ')
);
f(
	'SLOT_LEVELS_LEFT',
	Object.keys(slotTable)
		.map((l) => `{SLOTS_LEFT_${l}} * ${l}`)
		.join(' + ')
);

// Limited-use features
toggle('SIG_FIREBALL_USED');
toggle('SIG_COUNTERSPELL_USED');
toggle('BOON_RECALL_USED');
toggle('OVERCHANNEL_FREE_USED');
f('OVERCHANNEL_COUNT', '0');
f('OVERCHANNEL_DICE_PER_LEVEL', '2 + max({OVERCHANNEL_COUNT} - 1, 0)');
f('OVERCHANNEL_L5_SELF', '10d12');
toggle('ELF_DETECT_MAGIC_USED');
toggle('ELF_MISTY_STEP_USED');
toggle('MI_FIND_FAMILIAR_USED');
f('SCULPT_CREATURES_L3', '1 + 3');
f('SCULPT_CREATURES_L5', '1 + 5');
f('SCULPT_CREATURES_L9', '1 + 9');

// ---------------------------------------------------------------------------
// Spells
// ---------------------------------------------------------------------------

/**
 * [name, level, school, casting time, range, components, duration, description, options]
 * options: dmg (dice), save (ability), attack, prepared, ritual
 */
const spellData = [
	// Cantrips (5 class + 2 Magic Initiate + 1 High Elf)
	[
		'Fire Bolt',
		0,
		'Evocation',
		'Action',
		'120 ft',
		'V, S',
		'Instantaneous',
		'Hurl a mote of fire at a creature or object. Flammable objects that are not worn or carried catch fire.',
		{ dmg: '4d10', attack: true }
	],
	[
		'Ray of Frost',
		0,
		'Evocation',
		'Action',
		'60 ft',
		'V, S',
		'Instantaneous',
		'A pale beam of cold strikes one creature, and its Speed drops by 10 feet until the start of your next turn.',
		{ dmg: '4d8', attack: true }
	],
	[
		'Shocking Grasp',
		0,
		'Evocation',
		'Action',
		'Touch',
		'V, S',
		'Instantaneous',
		'Lightning leaps from your hand into a creature you touch, which then cannot take Opportunity Attacks until its next turn.',
		{ dmg: '4d8', attack: true }
	],
	[
		'Acid Splash',
		0,
		'Evocation',
		'Action',
		'60 ft',
		'V, S',
		'Instantaneous',
		'A bubble of acid bursts in a small sphere; each creature inside must dodge it or take acid damage.',
		{ dmg: '4d6', save: 'DEX' }
	],
	[
		'Mage Hand',
		0,
		'Conjuration',
		'Action',
		'30 ft',
		'V, S',
		'1 minute',
		'A floating spectral hand manipulates light objects, opens containers and pours vials at range.',
		{}
	],
	[
		'Light',
		0,
		'Evocation',
		'Action',
		'Touch',
		'V, M',
		'1 hour',
		'An object you touch sheds bright light in a 20-foot radius and dim light beyond it.',
		{}
	],
	[
		'Minor Illusion',
		0,
		'Illusion',
		'Action',
		'30 ft',
		'S, M',
		'1 minute',
		'Create a brief sound or a still image no larger than a 5-foot cube; close study reveals it as fake.',
		{}
	],
	[
		'Prestidigitation',
		0,
		'Transmutation',
		'Action',
		'10 ft',
		'V, S',
		'Up to 1 hour',
		'Perform small magical tricks: clean, chill, warm, flavor, mark or conjure tiny harmless sensory effects.',
		{}
	],
	// Level 1
	[
		'Shield',
		1,
		'Abjuration',
		'Reaction',
		'Self',
		'V, S',
		'1 round',
		'An invisible barrier grants +5 AC until your next turn and blocks Magic Missile.',
		{ prepared: true }
	],
	[
		'Magic Missile',
		1,
		'Evocation',
		'Action',
		'120 ft',
		'V, S',
		'Instantaneous',
		'Three glowing darts strike targets you can see, never missing; each deals 1d4 + 1 force damage.',
		{ dmg: '3d4 + 3', prepared: true }
	],
	[
		'Detect Magic',
		1,
		'Divination',
		'Action',
		'Self',
		'V, S',
		'Concentration, 10 minutes',
		'Sense magic within 30 feet and learn the school of any visible aura.',
		{ prepared: true, ritual: true }
	],
	[
		'Feather Fall',
		1,
		'Transmutation',
		'Reaction',
		'60 ft',
		'V, M',
		'1 minute',
		'Up to five falling creatures drift down slowly and land without taking falling damage.',
		{ prepared: true }
	],
	[
		'Burning Hands',
		1,
		'Evocation',
		'Action',
		'Self (15-ft cone)',
		'V, S',
		'Instantaneous',
		'A sheet of flame fans out from your hands, scorching everything in the cone.',
		{ dmg: '3d6', save: 'DEX' }
	],
	[
		'Chromatic Orb',
		1,
		'Evocation',
		'Action',
		'90 ft',
		'V, S, M',
		'Instantaneous',
		'Throw a sphere of chosen energy; matching dice can make it leap to another target.',
		{ dmg: '3d8', attack: true }
	],
	[
		'Identify',
		1,
		'Divination',
		'1 minute',
		'Touch',
		'V, S, M',
		'Instantaneous',
		'Learn the properties, attunement needs and active spells of an object or creature you touch.',
		{ ritual: true }
	],
	[
		'Find Familiar',
		1,
		'Conjuration',
		'1 hour',
		'10 ft',
		'V, S, M',
		'Instantaneous',
		'Summon a loyal spirit in animal form that can deliver your touch spells and share its senses.',
		{ ritual: true }
	],
	[
		'Thunderwave',
		1,
		'Evocation',
		'Action',
		'Self (15-ft cube)',
		'V, S',
		'Instantaneous',
		'A booming wave of force damages creatures in the cube and shoves them 10 feet away.',
		{ dmg: '2d8', save: 'CON' }
	],
	[
		'Comprehend Languages',
		1,
		'Divination',
		'Action',
		'Self',
		'V, S, M',
		'1 hour',
		'Understand the literal meaning of any spoken or written language you perceive.',
		{ ritual: true }
	],
	[
		'Alarm',
		1,
		'Abjuration',
		'1 minute',
		'30 ft',
		'V, S, M',
		'8 hours',
		'Ward an area or door; an intruder triggers a mental ping or an audible bell.',
		{ ritual: true }
	],
	[
		'Mage Armor',
		1,
		'Abjuration',
		'Action',
		'Touch',
		'V, S, M',
		'8 hours',
		'A willing unarmored creature gains a base AC of 13 plus its Dexterity modifier.',
		{}
	],
	// Level 2
	[
		'Misty Step',
		2,
		'Conjuration',
		'Bonus Action',
		'Self',
		'V',
		'Instantaneous',
		'Vanish in silver mist and reappear in an unoccupied space up to 30 feet away.',
		{ prepared: true }
	],
	[
		'Scorching Ray',
		2,
		'Evocation',
		'Action',
		'120 ft',
		'V, S',
		'Instantaneous',
		'Fling three rays of fire, each a separate attack that deals 2d6 fire damage.',
		{ dmg: '2d6', attack: true, prepared: true }
	],
	[
		'Shatter',
		2,
		'Evocation',
		'Action',
		'60 ft',
		'V, S, M',
		'Instantaneous',
		'A painful ringing bursts in a 10-foot sphere, hitting constructs and objects especially hard.',
		{ dmg: '3d8', save: 'CON', prepared: true }
	],
	[
		'Flaming Sphere',
		2,
		'Evocation',
		'Action',
		'60 ft',
		'V, S, M',
		'Concentration, 1 minute',
		'Roll a 5-foot ball of fire around the battlefield, searing those who end their turn near it.',
		{ dmg: '2d6', save: 'DEX' }
	],
	[
		'Acid Arrow',
		2,
		'Evocation',
		'Action',
		'90 ft',
		'V, S, M',
		'Instantaneous',
		'A green arrow splashes acid on a hit and keeps burning at the end of the target’s next turn.',
		{ dmg: '4d4', attack: true }
	],
	[
		'Invisibility',
		2,
		'Illusion',
		'Action',
		'Touch',
		'V, S, M',
		'Concentration, 1 hour',
		'A creature becomes invisible until it attacks, deals damage or casts a spell.',
		{}
	],
	[
		'Web',
		2,
		'Conjuration',
		'Action',
		'60 ft',
		'V, S, M',
		'Concentration, 1 hour',
		'Sticky webs fill a 20-foot cube, restraining creatures that fail to pull free.',
		{ save: 'DEX' }
	],
	[
		'Mirror Image',
		2,
		'Illusion',
		'Action',
		'Self',
		'V, S',
		'1 minute',
		'Three illusory duplicates may absorb attacks aimed at you.',
		{}
	],
	// Level 3
	[
		'Fireball',
		3,
		'Evocation',
		'Action',
		'150 ft',
		'V, S, M',
		'Instantaneous',
		'A bead of flame blossoms into a 20-foot-radius explosion that ignites unattended flammable objects.',
		{ dmg: '8d6', save: 'DEX' }
	],
	[
		'Counterspell',
		3,
		'Abjuration',
		'Reaction',
		'60 ft',
		'S',
		'Instantaneous',
		'Interrupt a creature casting a spell; if it fails its save, the spell fizzles and its slot is not spent.',
		{ save: 'CON' }
	],
	[
		'Dispel Magic',
		3,
		'Abjuration',
		'Action',
		'120 ft',
		'V, S',
		'Instantaneous',
		'End spells of level 3 or lower on a target; higher spells need a spellcasting check.',
		{ prepared: true }
	],
	[
		'Fly',
		3,
		'Transmutation',
		'Action',
		'Touch',
		'V, S, M',
		'Concentration, 10 minutes',
		'A willing creature gains a Fly Speed of 60 feet.',
		{ prepared: true }
	],
	[
		'Lightning Bolt',
		3,
		'Evocation',
		'Action',
		'Self (100-ft line)',
		'V, S, M',
		'Instantaneous',
		'A 100-foot stroke of lightning blasts everything along its line.',
		{ dmg: '8d6', save: 'DEX', prepared: true }
	],
	[
		'Haste',
		3,
		'Transmutation',
		'Action',
		'30 ft',
		'V, S, M',
		'Concentration, 1 minute',
		'An ally moves faster, gains +2 AC and an extra limited action; ending it leaves them sluggish.',
		{ prepared: true }
	],
	[
		'Tongues',
		3,
		'Divination',
		'Action',
		'Touch',
		'V, M',
		'1 hour',
		'A creature understands and is understood in any spoken language.',
		{}
	],
	[
		'Glyph of Warding',
		3,
		'Abjuration',
		'1 hour',
		'Touch',
		'V, S, M',
		'Until dispelled or triggered',
		'Inscribe a hidden glyph that explodes or releases a stored spell when triggered.',
		{ save: 'DEX' }
	],
	[
		'Clairvoyance',
		3,
		'Divination',
		'10 minutes',
		'1 mile',
		'V, S, M',
		'Concentration, 10 minutes',
		'Create an invisible sensor at a familiar place and see or hear through it.',
		{}
	],
	// Level 4
	[
		'Banishment',
		4,
		'Abjuration',
		'Action',
		'30 ft',
		'V, S, M',
		'Concentration, 1 minute',
		'Send a creature to a harmless demiplane; extraplanar foes may not return at all.',
		{ save: 'CHA', prepared: true }
	],
	[
		'Dimension Door',
		4,
		'Conjuration',
		'Action',
		'500 ft',
		'V',
		'Instantaneous',
		'Teleport up to 500 feet, optionally bringing one willing creature along.',
		{ prepared: true }
	],
	[
		'Wall of Fire',
		4,
		'Evocation',
		'Action',
		'120 ft',
		'V, S, M',
		'Concentration, 1 minute',
		'Raise a wall of flame; one side burns those who enter or linger near it.',
		{ dmg: '5d8', save: 'DEX', prepared: true }
	],
	[
		'Greater Invisibility',
		4,
		'Illusion',
		'Action',
		'Touch',
		'V, S',
		'Concentration, 1 minute',
		'A creature stays invisible even while attacking or casting.',
		{ prepared: true }
	],
	[
		'Ice Storm',
		4,
		'Evocation',
		'Action',
		'300 ft',
		'V, S, M',
		'Instantaneous',
		'Hail pounds a 20-foot-radius cylinder and leaves the ground slick and hard to cross.',
		{ dmg: '2d10 + 4d6', save: 'DEX' }
	],
	[
		'Fire Shield',
		4,
		'Evocation',
		'Action',
		'Self',
		'V, S, M',
		'10 minutes',
		'Wreathed in warm or chill flame, you resist one damage type and burn melee attackers.',
		{ dmg: '2d8' }
	],
	[
		'Stoneskin',
		4,
		'Abjuration',
		'Action',
		'Touch',
		'V, S, M',
		'Concentration, 1 hour',
		'A creature’s skin hardens, granting resistance to bludgeoning, piercing and slashing damage.',
		{}
	],
	// Level 5
	[
		'Cone of Cold',
		5,
		'Evocation',
		'Action',
		'Self (60-ft cone)',
		'V, S, M',
		'Instantaneous',
		'A blast of frigid air freezes everything in the cone; slain creatures become frozen statues.',
		{ dmg: '8d8', save: 'CON', prepared: true }
	],
	[
		'Wall of Force',
		5,
		'Evocation',
		'Action',
		'120 ft',
		'V, S, M',
		'Concentration, 10 minutes',
		'An invisible, nearly indestructible wall or dome blocks passage and most effects.',
		{ prepared: true }
	],
	[
		'Teleportation Circle',
		5,
		'Conjuration',
		'1 minute',
		'10 ft',
		'V, M',
		'1 round',
		'Draw a circle linked to a known permanent circle and open a portal to it.',
		{ prepared: true }
	],
	[
		'Cloudkill',
		5,
		'Conjuration',
		'Action',
		'120 ft',
		'V, S',
		'Concentration, 10 minutes',
		'A drifting cloud of poisonous fog that moves away from you each turn.',
		{ dmg: '5d8', save: 'CON' }
	],
	[
		'Scrying',
		5,
		'Divination',
		'10 minutes',
		'Self',
		'V, S, M',
		'Concentration, 10 minutes',
		'Watch and listen to a chosen creature anywhere on the same plane unless it resists.',
		{ save: 'WIS' }
	],
	[
		'Wall of Stone',
		5,
		'Evocation',
		'Action',
		'120 ft',
		'V, S, M',
		'Concentration, 10 minutes',
		'Raise a wall of solid stone that becomes permanent if you hold concentration for the full duration.',
		{ save: 'DEX' }
	],
	// Level 6
	[
		'Chain Lightning',
		6,
		'Evocation',
		'Action',
		'150 ft',
		'V, S, M',
		'Instantaneous',
		'Lightning strikes one target and then arcs to up to three more nearby.',
		{ dmg: '10d8', save: 'DEX', prepared: true }
	],
	[
		'Disintegrate',
		6,
		'Transmutation',
		'Action',
		'60 ft',
		'V, S, M',
		'Instantaneous',
		'A green ray deals massive force damage and reduces a slain target to dust.',
		{ dmg: '10d6 + 40', save: 'DEX', prepared: true }
	],
	[
		'Globe of Invulnerability',
		6,
		'Abjuration',
		'Action',
		'Self',
		'V, S, M',
		'Concentration, 1 minute',
		'A shimmering barrier keeps spells of level 5 or lower from affecting anything inside.',
		{ prepared: true }
	],
	[
		'Freezing Sphere',
		6,
		'Evocation',
		'Action',
		'300 ft',
		'V, S, M',
		'Instantaneous',
		'A frigid globe bursts in a 60-foot radius and can freeze water solid; it can be held and thrown later.',
		{ dmg: '10d6', save: 'CON' }
	],
	[
		'Sunbeam',
		6,
		'Evocation',
		'Action',
		'Self (60-ft line)',
		'V, S, M',
		'Concentration, 1 minute',
		'Repeatedly sweep a line of blinding sunlight that sears creatures in its path.',
		{ dmg: '6d8', save: 'CON' }
	],
	[
		'True Seeing',
		6,
		'Divination',
		'Action',
		'Touch',
		'V, S, M',
		'1 hour',
		'A creature sees through illusions, invisibility and shapechanges and into the Ethereal Plane.',
		{}
	],
	// Level 7
	[
		'Delayed Blast Fireball',
		7,
		'Evocation',
		'Action',
		'150 ft',
		'V, S, M',
		'Concentration, 1 minute',
		'A glowing bead grows stronger every turn until it detonates in a huge fireball.',
		{ dmg: '12d6', save: 'DEX', prepared: true }
	],
	[
		'Teleport',
		7,
		'Conjuration',
		'Action',
		'10 ft',
		'V',
		'Instantaneous',
		'Carry yourself and up to eight others to a destination on the same plane, with a risk of mishap.',
		{ prepared: true }
	],
	[
		'Finger of Death',
		7,
		'Necromancy',
		'Action',
		'60 ft',
		'V, S',
		'Instantaneous',
		'Twist a creature’s life force; a humanoid slain by it rises as a zombie under your control.',
		{ dmg: '7d8 + 30', save: 'CON' }
	],
	[
		'Prismatic Spray',
		7,
		'Evocation',
		'Action',
		'Self (60-ft cone)',
		'V, S',
		'Instantaneous',
		'Seven colored rays scatter through a cone, each inflicting a different effect.',
		{ dmg: '12d6', save: 'DEX' }
	],
	[
		'Forcecage',
		7,
		'Evocation',
		'Action',
		'100 ft',
		'V, S, M',
		'Concentration, 1 hour',
		'An invisible prison of force traps creatures inside a cage or a sealed box.',
		{}
	],
	// Level 8
	[
		'Sunburst',
		8,
		'Evocation',
		'Action',
		'150 ft',
		'V, S, M',
		'Instantaneous',
		'Brilliant sunlight floods a 60-foot radius, burning and blinding those who fail.',
		{ dmg: '12d6', save: 'CON', prepared: true }
	],
	[
		'Incendiary Cloud',
		8,
		'Conjuration',
		'Action',
		'150 ft',
		'V, S',
		'Concentration, 1 minute',
		'A cloud of embers drifts each turn, burning everything that enters or starts inside it.',
		{ dmg: '10d8', save: 'DEX' }
	],
	[
		'Mind Blank',
		8,
		'Abjuration',
		'Action',
		'Touch',
		'V, S',
		'24 hours',
		'Shield a creature from psychic damage, mind reading, divination and charms.',
		{}
	],
	[
		'Antimagic Field',
		8,
		'Abjuration',
		'Action',
		'Self',
		'V, S, M',
		'Concentration, 1 hour',
		'A 10-foot aura around you suppresses all magic inside it.',
		{}
	],
	// Level 9
	[
		'Meteor Swarm',
		9,
		'Evocation',
		'Action',
		'1 mile',
		'V, S',
		'Instantaneous',
		'Four blazing orbs crash down in 40-foot-radius bursts of fire and bludgeoning force.',
		{ dmg: '20d6 + 20d6', save: 'DEX', prepared: true }
	],
	[
		'Time Stop',
		9,
		'Transmutation',
		'Action',
		'Self',
		'V',
		'Instantaneous',
		'Time halts for everyone else while you take a few extra turns, ending if you affect others.',
		{}
	],
	[
		'Wish',
		9,
		'Conjuration',
		'Action',
		'Self',
		'V',
		'Instantaneous',
		'Duplicate any lower-level spell freely, or attempt a greater reality-altering effect at a risk.',
		{}
	],
	[
		'Foresight',
		9,
		'Divination',
		'1 minute',
		'Touch',
		'V, S, M',
		'8 hours',
		'A creature gains advantage on d20 tests and attacks against it have disadvantage.',
		{}
	]
];

const signature = ['Fireball', 'Counterspell'];
const mastery = ['Magic Missile', 'Scorching Ray'];
const ordinal = ['Cantrip', '1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th', '9th'];
const saveNames = {
	STR: 'Strength',
	DEX: 'Dexterity',
	CON: 'Constitution',
	INT: 'Intelligence',
	WIS: 'Wisdom',
	CHA: 'Charisma'
};

const spells = spellData.map(
	([name, level, school, time, range, components, duration, description, options]) => {
		const id = idOf(name);
		const evocation = school === 'Evocation';
		const spell = {
			name,
			id,
			level,
			school,
			time,
			range,
			components,
			duration,
			description,
			...options
		};
		if (options.dmg) {
			spell.damage = f(`DMG_${id}`, evocation ? `${options.dmg} + {EMPOWERED}` : options.dmg);
		}
		if (level > 0) spell.prep = toggle(`PREP_${id}`, Boolean(options.prepared));
		return spell;
	}
);

function spellElement(spell) {
	const properties = [];
	const shown = [];
	if (spell.damage) {
		properties.push(['Damage', spell.damage]);
		shown.push(['Damage', spell.damage]);
	}
	if (spell.save) properties.push([`${saveNames[spell.save]} save DC`, 'SPELL_DC']);
	if (spell.attack) properties.push(['Spell attack', 'SPELL_ATTACK']);
	if (spell.level === 0 && spell.damage) properties.push(['Cantrip dice', 'CANTRIP_DICE']);
	if (spell.level > 0)
		properties.push([`${ordinal[spell.level]}-level slots left`, `SLOTS_LEFT_${spell.level}`]);
	if (spell.save && !spell.damage) shown.push(['DC', 'SPELL_DC']);
	if (spell.attack && !spell.damage) shown.push(['Attack', 'SPELL_ATTACK']);
	const notes = {
		Description: spell.description,
		Casting: `${spell.time} · ${spell.range} · ${spell.components} · ${spell.duration}`,
		School: `${spell.level ? `Level ${spell.level}` : 'Cantrip'} ${spell.school}${spell.ritual ? ' (ritual)' : ''}`
	};
	if (spell.school === 'Evocation' && spell.damage) {
		notes['Empowered Evocation'] =
			'Add your Intelligence modifier to one damage roll of this spell (already in the formula).';
	}
	if (spell.school === 'Evocation' && spell.save && spell.level > 0) {
		notes['Sculpt Spells'] =
			`Protect up to ${1 + spell.level} creatures: they succeed on the save and take no damage.`;
	}
	if (spell.level === 0 && spell.damage) {
		notes['Potent Cantrip'] =
			'On a miss or a successful save the target still takes half damage, but no other effect.';
	}
	if (signature.includes(spell.name))
		notes['Signature Spell'] =
			'Always prepared; once per short or long rest cast it at level 3 without a slot.';
	if (mastery.includes(spell.name))
		notes['Spell Mastery'] = 'Cast it at its lowest level without expending a slot.';
	return element({ name: spell.name, shown, properties, notes, roll: spell.damage ?? '' });
}

const cantrips = spells.filter((s) => s.level === 0);
const leveled = spells.filter((s) => s.level > 0);
const byLevel = (level) => leveled.filter((s) => s.level === level);

for (let level = 1; level <= 9; level++) {
	f(`PREPARED_L${level}`, countTrue(byLevel(level).map((s) => s.prep)));
}
f('PREPARED_TOTAL', Array.from({ length: 9 }, (_, i) => `{PREPARED_L${i + 1}}`).join(' + '));
f('PREPARED_OK', '{PREPARED_TOTAL} <= {PREPARED_MAX}');
f('SPELLBOOK_SIZE', String(leveled.length));
f('SPELLBOOK_FREE', '6 + 2 * ({LEVEL} - 1)');
f('SPELLBOOK_COPIED', '{SPELLBOOK_SIZE} - {SPELLBOOK_FREE}');
f('COPY_COST_PER_LEVEL_GP', '50');
f('COPY_HOURS_PER_LEVEL', '2');

// ---------------------------------------------------------------------------
// Attacks
// ---------------------------------------------------------------------------

sign('STAFF_ATTACK', '{PROF} + {STR_MOD} + ({ATTUNE_STAFF} ? 2 : 0)');
f('STAFF_ATTACK_ROLL', '1d20 + {STAFF_ATTACK} + {D20_PENALTY}');
f('STAFF_DAMAGE', '1d6 + {STR_MOD} + ({ATTUNE_STAFF} ? 2 : 0)');
f('STAFF_DAMAGE_2H', '1d8 + {STR_MOD} + ({ATTUNE_STAFF} ? 2 : 0)');
f('STAFF_CHARGE_DAMAGE', '1d6');
sign('FINESSE_MOD', 'max({STR_MOD}, {DEX_MOD})');
sign('DAGGER_ATTACK', '{PROF} + {FINESSE_MOD}');
f('DAGGER_ATTACK_ROLL', '1d20 + {DAGGER_ATTACK} + {D20_PENALTY}');
f('DAGGER_DAMAGE', '1d4 + {FINESSE_MOD}');
f('DAGGER_RANGE', '20');
sign('UNARMED_ATTACK', '{PROF} + {STR_MOD}');
f('UNARMED_DAMAGE', 'max(1 + {STR_MOD}, 0)');

// ---------------------------------------------------------------------------
// Equipment
// ---------------------------------------------------------------------------

f('CP', '340');
f('SP', '215');
f('EP', '0');
f('GP', '12480');
f('PP', '310');
f('WEALTH_GP', 'floor({CP} / 100 + {SP} / 10 + {EP} / 2 + {GP} + {PP} * 10)');
f('COIN_COUNT', '{CP} + {SP} + {EP} + {GP} + {PP}');
f('COIN_WEIGHT', 'floor({COIN_COUNT} / 50)');
toggle('COINS_IN_BAG', true);
f('COIN_WEIGHT_CARRIED', '{COINS_IN_BAG} ? 0 : {COIN_WEIGHT}');

f('STAFF_CHARGES', '20');
f('STAFF_CHARGES_MAX', '20');
f('STAFF_REGAIN', '2d8 + 4');
f('STAFF_RETRIBUTIVE', '16d6');
f('WAND_MM_CHARGES', '7');
f('WAND_MM_REGAIN', '1d6 + 1');
f('WAND_MM_DAMAGE', '3d4 + 3');
f('POTION_HEALING', '2d4 + 2');
f('POTION_GREATER_HEALING', '4d4 + 4');
toggle('PEARL_USED');

/** [name, weight per unit, quantity, notes, in bag of holding?] */
const gear = [
	['Spellbook', 3, 1, 'Leather-bound tome holding every spell listed on the Magic page.'],
	['Travel Spellbook', 3, 1, 'A slimmer backup copy with the prepared spells only.', true],
	[
		'Component Pouch',
		2,
		1,
		'Belt pouch of compartments for material components without a listed cost.'
	],
	['Dagger', 1, 2, 'Simple finesse, light, thrown (20/60).'],
	['Backpack', 5, 1, 'Holds up to 30 pounds of gear.'],
	['Bedroll', 7, 1, 'Rolled under the backpack flap.', true],
	["Calligrapher's Supplies", 5, 1, 'Inks, pens and parchment used to copy spells.', true],
	['Ink (1-ounce bottle)', 0, 6, 'Squid-black and gold-flecked inks for scribing.'],
	['Parchment (sheet)', 0, 40, 'For notes, letters and scroll blanks.'],
	['Book', 5, 3, 'Treatises on planar geometry, draconic grammar and coastal history.', true],
	['Rations (1 day)', 2, 10, 'Dried fish, hard bread and figs.', true],
	['Waterskin', 5, 1, 'Full when the day begins.'],
	['Rope (50 ft)', 5, 1, 'Hempen rope, coiled.', true],
	['Lantern, Hooded', 2, 1, 'Rarely lit; Light usually serves.', true],
	['Oil (flask)', 1, 3, 'Lantern fuel or improvised fire bomb.', true],
	['Diamond (300 gp)', 0, 2, 'Material component for higher-level spells.'],
	['Pearl (100 gp)', 0, 1, 'Material component for Identify.'],
	['Holy Water (flask)', 1, 2, 'Kept for undead encounters.', true],
	['Spell Scroll (Fireball)', 0, 1, 'A spare Fireball scroll, level 3.'],
	['Potion of Healing', 0, 4, 'Red, shimmering; heals 2d4 + 2.'],
	['Potion of Greater Healing', 0, 2, 'Heals 4d4 + 4.']
];
const gearIds = gear.map(([name, weight, qty, , inBag]) => {
	const id = idOf(name);
	f(`QTY_${id}`, qty);
	f(`W_${id}`, weight);
	f(`WT_${id}`, `{QTY_${id}} * {W_${id}}`);
	toggle(`BAG_${id}`, Boolean(inBag));
	f(`CW_${id}`, `{BAG_${id}} ? 0 : {WT_${id}}`);
	return id;
});

/** [name, weight, attunement field or '', rarity, notes, properties] */
const magicItems = [
	[
		'Robe of the Archmagi',
		4,
		'ATTUNE_ROBE',
		'Legendary',
		'While unarmored your base AC is 15 plus Dexterity; you have advantage on saves against spells and magical effects; your spell save DC and spell attack bonus rise by 2.',
		[
			['AC', 'AC'],
			['Spell save DC', 'SPELL_DC'],
			['Spell attack', 'SPELL_ATTACK']
		]
	],
	[
		'Staff of Power',
		4,
		'ATTUNE_STAFF',
		'Very Rare',
		'A +2 quarterstaff that also grants +2 to AC, saving throws and spell attacks. It holds 20 charges for spells such as Cone of Cold, Fireball and Wall of Force, and can be broken in a retributive strike.',
		[
			['Charges', 'STAFF_CHARGES'],
			['Charges max', 'STAFF_CHARGES_MAX'],
			['Dawn recharge', 'STAFF_REGAIN'],
			['Retributive strike', 'STAFF_RETRIBUTIVE']
		]
	],
	[
		'Ring of Protection',
		0,
		'ATTUNE_RING',
		'Rare',
		'A plain silver band granting +1 to AC and saving throws.',
		[
			['AC', 'AC'],
			['Save bonus', 'ITEM_SAVE_BONUS']
		]
	],
	[
		'Pearl of Power',
		0,
		'ATTUNE_PEARL',
		'Uncommon',
		'Once per dawn, speak its command word to regain one expended spell slot of level 3 or lower. Currently not attuned.',
		[['Used today', 'PEARL_USED']]
	],
	[
		'Wand of Magic Missiles',
		1,
		'',
		'Uncommon',
		'Spend 1 to 3 charges to cast Magic Missile at a matching level. Regains 1d6 + 1 charges at dawn.',
		[
			['Charges', 'WAND_MM_CHARGES'],
			['Recharge', 'WAND_MM_REGAIN'],
			['Damage (1 charge)', 'WAND_MM_DAMAGE']
		]
	],
	[
		'Bag of Holding',
		5,
		'',
		'Uncommon',
		'Its interior holds up to 500 pounds in a 64-cubic-foot space, yet the bag always weighs 5 pounds.',
		[['Coins inside', 'COINS_IN_BAG']]
	]
];
for (const [name, weight] of magicItems) f(`W_${idOf(name)}`, weight);
f('GEAR_WEIGHT', gearIds.map((id) => `{CW_${id}}`).join(' + '));
f(
	'BAG_WEIGHT',
	gearIds.map((id) => `{WT_${id}}`).join(' + ') +
		' - {GEAR_WEIGHT} + ({COINS_IN_BAG} ? {COIN_WEIGHT} : 0)'
);
f('BAG_CAPACITY', '500');
f('BAG_OK', '{BAG_WEIGHT} <= {BAG_CAPACITY}');
f('MAGIC_ITEM_WEIGHT', magicItems.map(([name]) => `{W_${idOf(name)}}`).join(' + '));
f('TOTAL_WEIGHT', '{GEAR_WEIGHT} + {MAGIC_ITEM_WEIGHT} + {COIN_WEIGHT_CARRIED}');
f('CARRY', '{STR} * 15');
f('DRAG_LIFT', '{STR} * 30');
f('CARRY_LEFT', '{CARRY} - {TOTAL_WEIGHT}');
f('OVERLOADED', '{TOTAL_WEIGHT} > {CARRY}');

// ---------------------------------------------------------------------------
// Document
// ---------------------------------------------------------------------------

const character = [
	box(
		'sheet-header',
		text('sheet-title', 'Ilvara Quillmere'),
		text('sheet-subtitle', 'High Elf Wizard 20 · School of Evocation · Sage')
	),
	box(
		'sheet-identity',
		box(
			'identity-details',
			value('row-value', 'LEVEL', 'Level'),
			value('row-value', 'XP', 'Experience'),
			value('row-value', 'PROF', 'Proficiency bonus'),
			text('sheet-note', 'Species: Elf (High Elf lineage) · Size Medium · Creature type Humanoid'),
			text('sheet-note', 'Background: Sage · Origin feat: Magic Initiate (Wizard)'),
			text('sheet-note', 'Alignment: Neutral Good · Age 212 · Height 5 ft 7 in'),
			text('sheet-note', 'Epic Boon: Boon of Spell Recall')
		)
	),
	box(
		'stats-grid',
		abilities.map(([key, name]) =>
			box(
				'stat-card',
				text('stat-label', name),
				value('stat-number', key),
				value('stat-mod', `${key}_MOD`)
			)
		)
	),
	box(
		'vitals-grid',
		[
			['Armor Class', 'AC'],
			['Initiative', 'INITIATIVE'],
			['Speed', 'SPEED'],
			['Hit Point Maximum', 'HP_MAX'],
			['Current Hit Points', 'HP_CURRENT'],
			['Temporary Hit Points', 'HP_TEMP'],
			['Hit Dice Left', 'HIT_DICE_LEFT'],
			['Passive Perception', 'PASSIVE_PERCEPTION'],
			['Spell Save DC', 'SPELL_DC'],
			['Exhaustion', 'EXHAUSTION']
		].map(([label, field]) =>
			box('vital-card', text('stat-label', label), value('stat-number', field))
		)
	),
	section(
		'Conditions & Rests',
		box(
			'check-list',
			checkRow('Heroic Inspiration', 'HEROIC_INSPIRATION', 'D20_PENALTY'),
			checkRow('Shield cast (+5 AC)', 'SHIELD_UP', 'AC'),
			checkRow('Mage Armor active', 'MAGE_ARMOR', 'AC_BASE'),
			checkRow('Bloodied', 'BLOODIED', 'HP_TOTAL')
		),
		slotRow('Death save successes', deathSaves.slice(0, 3)),
		slotRow('Death save failures', deathSaves.slice(3)),
		value('row-value', 'HIT_DIE', 'Hit die'),
		value('row-value', 'HIT_DICE_MAX', 'Hit dice max'),
		value('row-value', 'SHORT_REST_HEAL', 'Average healing from all hit dice')
	),
	section(
		'Saving Throws',
		box(
			'check-list',
			abilities.map(([key, name]) => checkRow(name, `PROF_SAVE_${key}`, `SAVE_${key}`))
		),
		text(
			'sheet-note',
			'Robe of the Archmagi: advantage on saving throws against spells and other magical effects.'
		)
	),
	section(
		'Skills',
		box(
			'check-list',
			skills.map(([name, ability]) =>
				checkRow(`${name} (${ability})`, `PROF_${idOf(name)}`, idOf(name))
			)
		),
		value('row-value', 'PASSIVE_INSIGHT', 'Passive Insight'),
		value('row-value', 'PASSIVE_INVESTIGATION', 'Passive Investigation')
	),
	section(
		'Attacks',
		elementList(
			element({
				name: 'Staff of Power (quarterstaff)',
				shown: [
					['Attack', 'STAFF_ATTACK'],
					['Damage', 'STAFF_DAMAGE']
				],
				properties: [
					['Attack roll', 'STAFF_ATTACK_ROLL'],
					['One-handed', 'STAFF_DAMAGE'],
					['Two-handed', 'STAFF_DAMAGE_2H'],
					['Charge (+force)', 'STAFF_CHARGE_DAMAGE'],
					['Charges', 'STAFF_CHARGES']
				],
				notes: {
					Properties: 'Simple melee weapon, versatile. Bludgeoning damage, +2 from the staff.',
					'Power Strike': 'On a hit, spend 1 charge to deal an extra 1d6 force damage.'
				},
				roll: 'STAFF_DAMAGE'
			}),
			element({
				name: 'Dagger',
				shown: [
					['Attack', 'DAGGER_ATTACK'],
					['Damage', 'DAGGER_DAMAGE']
				],
				properties: [
					['Attack roll', 'DAGGER_ATTACK_ROLL'],
					['Damage', 'DAGGER_DAMAGE'],
					['Thrown range', 'DAGGER_RANGE'],
					['Carried', `QTY_DAGGER`]
				],
				notes: { Properties: 'Finesse, light, thrown (20/60). Piercing damage.' },
				roll: 'DAGGER_DAMAGE'
			}),
			element({
				name: 'Unarmed Strike',
				shown: [
					['Attack', 'UNARMED_ATTACK'],
					['Damage', 'UNARMED_DAMAGE']
				],
				properties: [
					['Attack', 'UNARMED_ATTACK'],
					['Damage', 'UNARMED_DAMAGE']
				],
				notes: { Options: 'Deal bludgeoning damage, or attempt a grapple or shove instead.' }
			}),
			...cantrips.filter((s) => s.damage).map(spellElement),
			element({
				name: 'Magic Missile (Spell Mastery)',
				shown: [['Damage', 'DMG_MAGIC_MISSILE']],
				properties: [['Damage', 'DMG_MAGIC_MISSILE']],
				notes: {
					'At will': 'Cast at level 1 without a slot thanks to Spell Mastery; the darts never miss.'
				},
				roll: 'DMG_MAGIC_MISSILE'
			})
		)
	)
];

const magic = [
	section(
		'Spellcasting',
		box(
			'vitals-grid',
			[
				['Spell Save DC', 'SPELL_DC'],
				['Spell Attack', 'SPELL_ATTACK'],
				['Spellcasting Modifier', 'INT_MOD'],
				['Cantrips Known', 'CANTRIPS_KNOWN'],
				['Prepared Spells', 'PREPARED_TOTAL'],
				['Prepared Maximum', 'PREPARED_MAX']
			].map(([label, field]) =>
				box('vital-card', text('stat-label', label), value('stat-number', field))
			)
		),
		value('row-value', 'SPELL_ATTACK_ROLL', 'Spell attack roll'),
		value('row-value', 'EMPOWERED', 'Empowered Evocation bonus'),
		value('row-value', 'SPELLBOOK_SIZE', 'Spells in spellbook'),
		value('row-value', 'SPELLBOOK_COPIED', 'Spells copied from scrolls and books'),
		box('check-list', checkRow('Prepared within limit', 'PREPARED_OK', 'PREPARED_TOTAL')),
		text(
			'sheet-note',
			'Intelligence is the spellcasting ability. Rituals in the spellbook can be cast without preparing them (Ritual Adept). An arcane focus or the component pouch replaces material components without a cost.'
		)
	),
	section(
		'Spell Slots',
		Object.entries(slotsAtTwenty).map(([level, ids]) => slotRow(`${ordinal[level]} level`, ids)),
		value('row-value', 'SLOTS_LEFT_TOTAL', 'Slots left'),
		value('row-value', 'SLOT_LEVELS_LEFT', 'Slot levels left'),
		box(
			'check-list',
			checkRow('Arcane Recovery used', 'ARCANE_RECOVERY_USED', 'ARCANE_RECOVERY_LEFT'),
			checkRow('Pearl of Power used', 'PEARL_USED', 'SLOTS_LEFT_3'),
			checkRow('Boon of Spell Recall used', 'BOON_RECALL_USED', 'SLOTS_LEFT_4')
		)
	),
	section('Cantrips', elementList(cantrips.map(spellElement))),
	section('Prepared Spells', elementList(leveled.filter((s) => s.prepared).map(spellElement))),
	section(
		'Signature Spells & Spell Mastery',
		box(
			'check-list',
			checkRow('Fireball (signature) used', 'SIG_FIREBALL_USED', 'DMG_FIREBALL'),
			checkRow('Counterspell (signature) used', 'SIG_COUNTERSPELL_USED', 'SPELL_DC')
		),
		elementList(
			spells.filter((s) => signature.includes(s.name) || mastery.includes(s.name)).map(spellElement)
		),
		text(
			'sheet-note',
			'Signature spells are always prepared and do not count against the prepared limit. Spell Mastery spells can still be cast with higher slots as normal.'
		)
	),
	...Array.from({ length: 9 }, (_, i) => {
		const level = i + 1;
		const list = byLevel(level);
		return section(
			`Spellbook: ${ordinal[level]} Level`,
			value('row-value', `PREPARED_L${level}`, 'Prepared at this level'),
			box(
				'check-list',
				list.map((s) => checkRow(s.name, s.prep, `SLOTS_LEFT_${level}`))
			),
			elementList(list.map(spellElement))
		);
	})
];

const feature = (name, source, description, properties = [], extra = {}) =>
	element({
		name,
		shown: properties.slice(0, 1),
		properties,
		notes: { Source: source, Description: description, ...extra }
	});

const talents = [
	section(
		'Wizard Features',
		elementList(
			feature(
				'Spellcasting',
				'Wizard 1',
				'You prepare spells from your spellbook each long rest and cast them with Intelligence.',
				[
					['Spell save DC', 'SPELL_DC'],
					['Spell attack', 'SPELL_ATTACK']
				]
			),
			feature(
				'Ritual Adept',
				'Wizard 1',
				'Cast any ritual spell in your spellbook as a ritual even if it is not prepared.'
			),
			feature(
				'Arcane Recovery',
				'Wizard 1',
				'Once per long rest, after a short rest, recover spell slots whose combined level is up to half your wizard level (rounded up); none may be level 6 or higher.',
				[
					['Slot levels', 'ARCANE_RECOVERY'],
					['Remaining', 'ARCANE_RECOVERY_LEFT']
				]
			),
			feature(
				'Scholar',
				'Wizard 2',
				'Gain expertise in one knowledge skill you are proficient in: Arcana.',
				[['Arcana', 'ARCANA']]
			),
			feature(
				'Memorize Spell',
				'Wizard 5',
				'After a short rest, swap one prepared spell for another level 1+ spell from your spellbook.'
			),
			feature(
				'Spell Mastery',
				'Wizard 18',
				'Choose a level 1 and a level 2 spell with a casting time of an action; cast them at their lowest level without a slot. Re-choose after studying for 8 hours during a long rest.',
				[
					['Magic Missile', 'DMG_MAGIC_MISSILE'],
					['Scorching Ray (per ray)', 'DMG_SCORCHING_RAY']
				]
			),
			feature('Epic Boon', 'Wizard 19', 'Gain an Epic Boon feat: Boon of Spell Recall.'),
			feature(
				'Signature Spells',
				'Wizard 20',
				'Fireball and Counterspell are always prepared; cast each once at level 3 without a slot, recharging on a short or long rest.',
				[
					['Fireball', 'DMG_FIREBALL'],
					['Counterspell DC', 'SPELL_DC']
				]
			)
		)
	),
	section(
		'Evoker Features',
		elementList(
			feature(
				'Evocation Savant',
				'Evoker 3',
				'Two level 1–2 evocation spells were added to the spellbook for free, plus one more evocation spell whenever a new spell level becomes available.'
			),
			feature(
				'Potent Cantrip',
				'Evoker 3',
				'Damaging cantrips deal half damage on a miss or a successful save, without other effects.',
				[
					['Fire Bolt', 'DMG_FIRE_BOLT'],
					['Cantrip dice', 'CANTRIP_DICE']
				]
			),
			feature(
				'Sculpt Spells',
				'Evoker 6',
				'When an evocation spell affects others you can see, shield 1 + the spell’s level of them: they auto-succeed on its save and take no damage from half-damage effects.',
				[
					['Protected (3rd)', 'SCULPT_CREATURES_L3'],
					['Protected (5th)', 'SCULPT_CREATURES_L5'],
					['Protected (9th)', 'SCULPT_CREATURES_L9']
				]
			),
			feature(
				'Empowered Evocation',
				'Evoker 10',
				'Add your Intelligence modifier to one damage roll of any wizard evocation spell.',
				[['Bonus', 'EMPOWERED']]
			),
			feature(
				'Overchannel',
				'Evoker 14',
				'When a level 1–5 wizard spell deals damage, deal maximum damage. Free once per long rest; each later use deals 2d12 necrotic per spell level to you, growing by 1d12 per use, ignoring resistance and immunity.',
				[
					['Free use spent', 'OVERCHANNEL_FREE_USED'],
					['Uses since rest', 'OVERCHANNEL_COUNT'],
					['Dice per spell level', 'OVERCHANNEL_DICE_PER_LEVEL'],
					['Self damage (5th, 2nd use)', 'OVERCHANNEL_L5_SELF']
				]
			)
		),
		box(
			'check-list',
			checkRow('Overchannel free use spent', 'OVERCHANNEL_FREE_USED', 'OVERCHANNEL_DICE_PER_LEVEL')
		)
	),
	section(
		'Species: High Elf',
		elementList(
			feature(
				'Darkvision',
				'Elf',
				'See in dim light within range as if bright, and in darkness as if dim, without color.',
				[['Range (ft)', 'DARKVISION']]
			),
			feature(
				'Elven Lineage (High Elf)',
				'Elf',
				'Know Prestidigitation; learn Detect Magic at level 3 and Misty Step at level 5, each castable once per long rest without a slot.',
				[
					['Detect Magic used', 'ELF_DETECT_MAGIC_USED'],
					['Misty Step used', 'ELF_MISTY_STEP_USED']
				]
			),
			feature(
				'Fey Ancestry',
				'Elf',
				'Advantage on saving throws to avoid or end the Charmed condition.'
			),
			feature('Keen Senses', 'Elf', 'Proficiency in Perception.', [['Perception', 'PERCEPTION']]),
			feature(
				'Trance',
				'Elf',
				'A long rest needs only 4 hours of meditative trance; magic cannot put you to sleep.'
			)
		),
		box(
			'check-list',
			checkRow('Detect Magic (free) used', 'ELF_DETECT_MAGIC_USED', 'SPELL_DC'),
			checkRow('Misty Step (free) used', 'ELF_MISTY_STEP_USED', 'SPEED')
		)
	),
	section(
		'Feats',
		elementList(
			feature(
				'Magic Initiate (Wizard)',
				'Sage background',
				'Learn Light and Minor Illusion, plus Find Familiar, which you can cast once per long rest without a slot.',
				[['Used', 'MI_FIND_FAMILIAR_USED']]
			),
			feature('Ability Score Improvement', 'Wizard 4', '+1 Intelligence and +1 Constitution.', [
				['Intelligence', 'INT']
			]),
			feature('Ability Score Improvement', 'Wizard 8', '+2 Intelligence.', [
				['Intelligence', 'INT']
			]),
			feature('Ability Score Improvement', 'Wizard 12', '+2 Dexterity.', [['Dexterity', 'DEX']]),
			feature('Ability Score Improvement', 'Wizard 16', '+1 Constitution and +1 Wisdom.', [
				['Constitution', 'CON']
			]),
			feature(
				'Boon of Spell Recall',
				'Wizard 19',
				'+1 Intelligence (up to 30). Once per long rest, cast a prepared spell with a level 1–4 slot without expending it.',
				[
					['Intelligence', 'INT'],
					['Used', 'BOON_RECALL_USED']
				]
			)
		),
		box('check-list', checkRow('Find Familiar (free) used', 'MI_FIND_FAMILIAR_USED', 'SPELL_DC'))
	),
	section(
		'Scholar Expertise',
		box(
			'check-list',
			scholarSkills.map((name) => checkRow(`${name} expertise`, `EXP_${idOf(name)}`, idOf(name)))
		)
	),
	section(
		'Proficiencies & Languages',
		...notesText(
			'Armor: none. Weapons: simple weapons.',
			"Tools: Calligrapher's Supplies.",
			'Saving throws: Intelligence, Wisdom.',
			'Skills: Arcana (expertise), History, Investigation, Perception, Religion.',
			'Languages: Common, Elvish, Draconic.'
		)
	)
];

const equipment = [
	section(
		'Coins',
		box(
			'vitals-grid',
			[
				['Copper', 'CP'],
				['Silver', 'SP'],
				['Electrum', 'EP'],
				['Gold', 'GP'],
				['Platinum', 'PP'],
				['Wealth (gp)', 'WEALTH_GP']
			].map(([label, field]) =>
				box('vital-card', text('stat-label', label), value('stat-number', field))
			)
		),
		value('row-value', 'COIN_WEIGHT', 'Coin weight (lb)'),
		box(
			'check-list',
			checkRow('Coins kept in the Bag of Holding', 'COINS_IN_BAG', 'COIN_WEIGHT_CARRIED')
		)
	),
	section(
		'Magic Items',
		box(
			'check-list',
			magicItems
				.filter(([, , attune]) => attune)
				.map(([name, , attune]) => checkRow(`${name} attuned`, attune, 'ATTUNED_COUNT')),
			checkRow('Within attunement limit', 'ATTUNE_OK', 'ATTUNE_MAX')
		),
		elementList(
			magicItems.map(([name, , attune, rarity, description, properties]) =>
				element({
					name,
					shown: properties.slice(0, 1),
					properties: [
						...properties,
						['Weight (lb)', `W_${idOf(name)}`],
						...(attune ? [['Attuned', attune]] : [])
					],
					notes: {
						Rarity: `${rarity}${attune ? ', requires attunement' : ''}`,
						Description: description
					}
				})
			),
			element({
				name: 'Potion of Healing',
				shown: [['Heals', 'POTION_HEALING']],
				properties: [
					['Heals', 'POTION_HEALING'],
					['Carried', 'QTY_POTION_OF_HEALING']
				],
				notes: { Description: 'Drink as a bonus action to regain hit points.' },
				roll: 'POTION_HEALING'
			}),
			element({
				name: 'Potion of Greater Healing',
				shown: [['Heals', 'POTION_GREATER_HEALING']],
				properties: [
					['Heals', 'POTION_GREATER_HEALING'],
					['Carried', 'QTY_POTION_OF_GREATER_HEALING']
				],
				notes: { Description: 'A stronger draught of the same red potion.' },
				roll: 'POTION_GREATER_HEALING'
			})
		)
	),
	section(
		'Gear',
		box(
			'check-list',
			gear.map(([name]) => checkRow(`${name} in bag`, `BAG_${idOf(name)}`, `WT_${idOf(name)}`))
		),
		elementList(
			gear.map(([name, , , description]) =>
				element({
					name,
					shown: [['Qty', `QTY_${idOf(name)}`]],
					properties: [
						['Quantity', `QTY_${idOf(name)}`],
						['Weight each (lb)', `W_${idOf(name)}`],
						['Total weight (lb)', `WT_${idOf(name)}`],
						['In Bag of Holding', `BAG_${idOf(name)}`]
					],
					notes: { Description: description }
				})
			)
		)
	),
	section(
		'Encumbrance',
		box(
			'vitals-grid',
			[
				['Carried (lb)', 'TOTAL_WEIGHT'],
				['Capacity (lb)', 'CARRY'],
				['Drag / Lift (lb)', 'DRAG_LIFT'],
				['Capacity Left', 'CARRY_LEFT'],
				['In Bag (lb)', 'BAG_WEIGHT']
			].map(([label, field]) =>
				box('vital-card', text('stat-label', label), value('stat-number', field))
			)
		),
		value('row-value', 'GEAR_WEIGHT', 'Gear outside the bag'),
		value('row-value', 'MAGIC_ITEM_WEIGHT', 'Magic items'),
		box(
			'check-list',
			checkRow('Over carrying capacity', 'OVERLOADED', 'TOTAL_WEIGHT'),
			checkRow('Bag within capacity', 'BAG_OK', 'BAG_CAPACITY')
		)
	),
	box(
		'sheet-footer',
		text(
			'sheet-note',
			'Built from SRD 5.2 content (CC-BY-4.0). Descriptions are paraphrased for play reference.'
		)
	)
];

const diaryEntries = [
	[
		'Session 1 — The Drowned Library',
		'The tide went out farther than anyone in Saltmere could remember, and the old library of the Tidewardens rose out of the mud like a whale’s ribcage. The harbor council paid us two hundred gold to find out why the sea had stepped back.',
		'Inside, every shelf was crusted with barnacles but the books themselves were dry, sealed in glass by some long-forgotten abjuration. Brother Hollis wanted to burn the lot. I convinced him to let me read first.',
		'We found a chart of the coast with a red ring around the Ember Reef and the words “it is listening” in old Elvish. I copied it twice. The tide returned at dusk and we barely made the stairs.'
	],
	[
		'Session 2 — Ash on the Reef',
		'The Ember Reef smokes even at night. Our boatman, Mirela, refused to row closer than a long bowshot, so Tamsin swam the line out and we hauled ourselves in.',
		'Salamanders nested in the coral vents. I tried Ray of Frost on the first one and it only hissed. Lesson learned: Fireball does nothing here, but Cone of Cold made the second nest go very quiet.',
		'At the heart of the reef we found a bronze door shaped like a closed eye. It would not open for Knock, nor for Dispel Magic. Something on the other side tapped back, three times.'
	],
	[
		'Session 3 — The Council of Gulls',
		'Back in Saltmere the council demanded results. I showed them the chart; the harbormaster went pale and asked us to keep it quiet. Someone in that room already knew about the eye.',
		'That night a gull landed on my windowsill with a message tied to its leg: “Stop reading.” Familiar magic, crudely done. My owl, Pennywhistle, followed it to the customs house.',
		'We broke in before dawn. The customs ledgers listed shipments of black pearls going out to the reef for thirty years — paid for by the council treasury.'
	],
	[
		'Session 4 — Pearls for the Sleeper',
		'The pearls were offerings. Each one held a sliver of a spell, a tiny prayer to keep the Sleeper beneath the reef dreaming. The shipments stopped last spring when the treasurer died. The tide stepped back the next week.',
		'Hollis wants to wake it and kill it. Tamsin wants to sail away. I want to know what it is before we decide anything. We argued for two hours over cold fish stew.',
		'In the end we agreed to restock the offering ourselves while I study the door. I spent six hundred gold of our reward on pearls and felt every coin of it.'
	],
	[
		'Session 5 — The Eye Opens',
		'It did not matter. The cultists of the Unlidded Eye reached the reef before us and smashed the pearls on the coral. The door opened at moonrise.',
		'What came out was not a monster but a storm: a living hurricane of salt and lightning wearing the shape of an old woman. She asked, very politely, who had stolen her sleep.',
		'I sculpted a Fireball around my friends to burn the cultists off the reef, and while she watched them scatter I told her the truth. She laughed, and the laugh knocked Mirela’s boat over. We swam home.'
	],
	[
		'Session 6 — Terms of the Tempest',
		'The storm-woman calls herself Ysolde, the Long Weather. She slept for nine centuries under a bargain with the first Tidewardens: tribute for silence. Now she wants a new bargain, or the coast drowns.',
		'Her terms are strange. She wants a library — every story the town remembers, written down and sunk beneath the reef where she can read them while she sleeps.',
		'So I am a scribe again, as I was at the Academy. Calligrapher’s supplies, ink and three hundred blank pages. Hollis grumbles but carries the paper.'
	],
	[
		'Session 7 — The Unlidded Eye',
		'The cult wants Ysolde awake forever, a weapon against the inland duchies. Their leader, a sorcerer called Vash, teleported into the scriptorium and set our pages on fire.',
		'I countered his first spell and Overchanneled a Cone of Cold into the second. Maximum damage, no regrets. The fire went out with the rest of the room.',
		'Vash fled through a Dimension Door, but he left his spellbook behind. Twelve new spells, two of them evocations I had never seen. Copying will cost me a fortnight and a small fortune.'
	],
	[
		'Session 8 — Ink and Saltwater',
		'Forty days of writing. The townsfolk queued at the scriptorium door to tell their stories: drowned sweethearts, lucky catches, a cat that swam to the lighthouse. I wrote them all.',
		'Tamsin learned to bind books. Hollis read every page aloud to check for heresy and ended up crying over the fisherman’s wedding song. I pretended not to notice.',
		'We sealed the finished library in glass, the way the Tidewardens did, and sank it at the reef. The tide came back to its old line by morning.'
	],
	[
		'Session 9 — The Duke’s Invitation',
		'Word travels. A courier from the Duke of Varrow arrived with an invitation embossed in gold leaf and a request: come explain how a wizard “negotiated with weather.”',
		'Vash is in Varrow too, according to the courier. So is a rival evoker from my Academy days, Corwin Ashgrove, who still owes me a spellbook and an apology.',
		'We leave in three days. I have prepared Counterspell, Wall of Force and, for old times’ sake, an extra Fireball.'
	],
	[
		'Session 10 — Meteor Over Varrow',
		'The ball at Varrow lasted exactly one dance. Vash revealed himself mid-waltz and called down a burning cloud on the courtyard, aiming to show the Duke what the cult could do.',
		'I answered with Meteor Swarm on his tower outside the walls, sculpting every blast away from the crowd. Corwin, to his credit, raised a Wall of Force over the guests without being asked.',
		'The Duke has offered me a seat on his council. I told him I would think about it. Ysolde sent a single raindrop to my window that night, which I take to mean she approves.'
	]
];

const diary = [
	section(
		'Diary',
		diaryEntries.map(([title, ...paragraphs]) => [
			text('diary-title', title),
			...notesText(...paragraphs)
		])
	)
];

export const formulas = F;
export const document = {
	type: 'doc',
	content: [...character, ...magic, ...talents, ...equipment, ...diary]
};

/** The same sheet with its top-level content repeated `n` times, for stress tests. */
export function scaled(n) {
	return {
		formulas,
		document: {
			type: 'doc',
			content: Array.from({ length: n }, () => structuredClone(document.content)).flat()
		}
	};
}
