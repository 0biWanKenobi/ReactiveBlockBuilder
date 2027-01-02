import type { JSONContent } from '@tiptap/core';
import type { Field, Sheet } from '#lib/formula/engine';
import type { SheetSettings } from '#lib/formula/settings';
// Avatar: crop of Albert Lynch, "Jeanne d'Arc" (1901), public domain (PD-old, CC PDM 1.0).
// https://commons.wikimedia.org/wiki/File:Albert_Lynch_-_Jeanne_d'Arc.png
import avatar from './assets/sample-avatar.png';
import type { BlockPosition } from '#lib/viewState.svelte.ts';
import type { CustomBlockDefinition } from '#lib/custom-blocks/types';

/*
 * Default sheet: Isolde Marren, a level 5 Human Paladin (Oath of Devotion), built with the
 * D&D 2024 rules from the SRD 5.2 (CC-BY-4.0). Descriptions are paraphrased summaries.
 * Scores and level are plain numbers; everything derived from them is a formula.
 */

const ABILITIES = [
	['STR', 'STRENGTH', '18'],
	['DEX', 'DEXTERITY', '10'],
	['CON', 'CONSTITUTION', '14'],
	['INT', 'INTELLIGENCE', '8'],
	['WIS', 'WISDOM', '12'],
	['CHA', 'CHARISMA', '15']
] as const;
type Ability = (typeof ABILITIES)[number][0];

const SAVES: [Ability, string, boolean][] = [
	['STR', 'Strength', false],
	['DEX', 'Dexterity', false],
	['CON', 'Constitution', false],
	['INT', 'Intelligence', false],
	['WIS', 'Wisdom', true],
	['CHA', 'Charisma', true]
];

const SKILLS: [string, string, Ability, boolean][] = [
	['ACROBATICS', 'Acrobatics', 'DEX', false],
	['ANIMAL_HANDLING', 'Animal Handling', 'WIS', false],
	['ARCANA', 'Arcana', 'INT', false],
	['ATHLETICS', 'Athletics', 'STR', true],
	['DECEPTION', 'Deception', 'CHA', false],
	['HISTORY', 'History', 'INT', false],
	['INSIGHT', 'Insight', 'WIS', true],
	['INTIMIDATION', 'Intimidation', 'CHA', true],
	['INVESTIGATION', 'Investigation', 'INT', false],
	['MEDICINE', 'Medicine', 'WIS', false],
	['NATURE', 'Nature', 'INT', false],
	['PERCEPTION', 'Perception', 'WIS', true],
	['PERFORMANCE', 'Performance', 'CHA', false],
	['PERSUASION', 'Persuasion', 'CHA', true],
	['RELIGION', 'Religion', 'INT', false],
	['SLEIGHT_OF_HAND', 'Sleight of Hand', 'DEX', false],
	['STEALTH', 'Stealth', 'DEX', false],
	['SURVIVAL', 'Survival', 'WIS', false]
];

const SLOTS: [level: number, count: number][] = [
	[1, 4],
	[2, 2]
];

const ITEM_WEIGHTS: [id: string, pounds: number][] = [
	['W_CHAIN_MAIL', 55],
	['W_SHIELD', 6],
	['W_LONGSWORD', 3],
	['W_JAVELINS', 12],
	['W_PRIESTS_PACK', 29],
	['W_HOLY_SYMBOL', 1],
	['W_POTIONS', 1]
];

const field = (id: string, formula: string, settings: Partial<Field> = {}): [string, Field] => [
	id,
	{ id, formula, ...settings }
];
const signed = { view: 'sign' } as const;
/** A D20 Test (check, save or attack roll): shown signed, rolled as a bonus to BASE_ROLL. */
const d20Test = { view: 'sign', roll: 'bonus', baseDie: 'BASE_ROLL' } as const;

/** D&D rounds down unless a rule says otherwise. */
export const initialSettings: SheetSettings = { rounding: 'down' };

export const initialFields: Sheet = Object.fromEntries([
	field('LEVEL', '5'),
	field('PROF', 'ceil({LEVEL} / 4) + 1', signed),
	field('BASE_ROLL', '1d20'),
	...ABILITIES.flatMap(([id, , score]) => [
		field(id, score),
		field(`${id}_MOD`, `({${id}} - 10) / 2`, signed)
	]),
	...SAVES.flatMap(([ability, , proficient]) => [
		field(`PROF_SAVE_${ability}`, String(proficient)),
		field(`SAVE_${ability}`, `{${ability}_MOD} + ({PROF_SAVE_${ability}} ? {PROF} : 0)`, d20Test)
	]),
	...SKILLS.flatMap(([id, , ability, proficient]) => [
		field(`PROF_${id}`, String(proficient)),
		field(id, `{${ability}_MOD} + ({PROF_${id}} ? {PROF} : 0)`, d20Test)
	]),
	field('PASSIVE_PERCEPTION', '10 + {PERCEPTION}'),
	field('PASSIVE_INSIGHT', '10 + {INSIGHT}'),
	// Alert adds the proficiency bonus to initiative.
	field('INITIATIVE', '{DEX_MOD} + {PROF}', signed),
	field('ARMOR_BASE', '16'),
	field('SHIELD_BONUS', '2'),
	field('DEFENSE_STYLE', '1'),
	field('AC', '{ARMOR_BASE} + {SHIELD_BONUS} + {DEFENSE_STYLE}'),
	field('HP_MAX', '10 + ({LEVEL} - 1) * 6 + {LEVEL} * {CON_MOD}'),
	field('HP_CURRENT', '37'),
	field('HP_TEMP', '0'),
	field('HIT_DICE', '{LEVEL}'),
	field('HIT_DIE', '1d10 + {CON_MOD}'),
	field('INSPIRATION', 'true'),
	...[1, 2, 3].flatMap((n) => [
		field(`DEATH_SUCCESS_${n}`, 'false'),
		field(`DEATH_FAIL_${n}`, 'false')
	]),
	// Attacks
	field('MELEE_HIT', '{STR_MOD} + {PROF}', d20Test),
	field('LONGSWORD_DMG', '1d8 + {STR_MOD}'),
	field('LONGSWORD_TWO_HANDED', '1d10 + {STR_MOD}'),
	field('SAVAGE_LONGSWORD', 'kh(2d8, 1) + {STR_MOD}'),
	field('JAVELIN_DMG', '1d6 + {STR_MOD}'),
	field('SACRED_WEAPON_BONUS', 'max(1, {CHA_MOD})', signed),
	field('SACRED_HIT', '{MELEE_HIT} + {SACRED_WEAPON_BONUS}', d20Test),
	field('MELEE_ADVANTAGE', 'kh(2d20, 1) + {MELEE_HIT}'),
	// Spellcasting
	field('SPELL_DC', '8 + {CHA_MOD} + {PROF}'),
	field('SPELL_ATTACK', '{CHA_MOD} + {PROF}', d20Test),
	field('PREPARED_SPELLS', '{LEVEL} + 1'),
	...SLOTS.flatMap(([level, count]) =>
		Array.from({ length: count }, (_, i) =>
			field(`SLOT_${level}_${i + 1}`, i < 1 ? 'true' : 'false')
		)
	),
	field('DIVINE_SMITE', '2d8'),
	field('DIVINE_SMITE_FIEND', '3d8'),
	field('DIVINE_SMITE_2ND', '3d8'),
	field('SMITE_FREE_USE', 'false'),
	field('CURE_WOUNDS', '2d8 + {CHA_MOD}'),
	field('BLESS_DIE', '1d4'),
	field('HEROISM_TEMP_HP', '{CHA_MOD}'),
	// Paladin resources
	field('LAY_ON_HANDS_POOL', '5 * {LEVEL}'),
	field('CHANNEL_DIVINITY_1', 'true'),
	field('CHANNEL_DIVINITY_2', 'false'),
	field('FAITHFUL_STEED_USED', 'false'),
	// Equipment
	field('POTION_HEALING', '2d4 + 2'),
	...ITEM_WEIGHTS.map(([id, pounds]) => field(id, String(pounds))),
	field('TOTAL_WEIGHT', ITEM_WEIGHTS.map(([id]) => `{${id}}`).join(' + ')),
	field('CARRY_CAPACITY', '{STR} * 15'),
	field('ENCUMBERED', '{TOTAL_WEIGHT} > {CARRY_CAPACITY}')
]);

const text = (value: string, classes = 'sheet-text'): JSONContent => ({
	type: 'textBlock',
	attrs: { class: classes },
	content: [{ type: 'text', text: value }]
});
const formula = (fieldId: string, classes = 'sheet-formula', label = ''): JSONContent => ({
	type: 'formula',
	attrs: { field: fieldId, label, showLabel: !!label, class: classes }
});
const container = (classes: string, children: JSONContent[]): JSONContent => ({
	type: 'container',
	attrs: { class: classes },
	content: children
});
const checkbox = (classes: string, label: string, fieldId: string): JSONContent => ({
	type: 'checkmark',
	attrs: { class: classes, label, field: fieldId }
});
type ElementOptions = {
	properties?: { label: string; field: string }[];
	notes?: { title: string; content: string }[];
	roll?: string;
	/** Tapping the card does nothing; the formulas inside it roll on their own. */
	click?: 'nothing';
	children?: JSONContent[];
};
/** A card that opens its details; with `roll` set, tapping it rolls that formula. */
const element = (name: string, options: ElementOptions = {}): JSONContent => ({
	type: 'element',
	attrs: {
		class: 'sheet-element',
		properties: options.properties ?? [],
		notes: options.notes ?? [],
		clickAction:
			options.click ?? (options.roll ? 'roll' : options.notes?.length ? 'notes' : 'properties'),
		rollField: options.roll ?? ''
	},
	content: [text(name, 'row-label'), ...(options.children ?? [])]
});

type HeaderOptions = {
	title: string;
	blockPosition: BlockPosition | null;
	outputType: string | null;
	children?: JSONContent[];
};
const header = (classes = 'sheet-header', options: HeaderOptions): JSONContent => ({
	type: 'header',
	attrs: {
		class: classes,
		title: options.title,
		blockPosition: options.blockPosition,
		outputType: options.outputType
	},
	content: [...(options.children ?? [])]
});

const section = (heading: string, children: JSONContent[]): JSONContent =>
	container('sheet-section', [text(heading, 'sheet-heading'), ...children]);
const vital = (label: string, fieldId: string): JSONContent =>
	container('vital-card', [text(label, 'stat-label'), formula(fieldId, 'stat-number')]);
/** A vital no formula depends on: plain text, edited like any other text. */
const vitalText = (label: string, value: string): JSONContent =>
	container('vital-card', [text(label, 'stat-label'), text(value, 'stat-number')]);
const checkRow = (label: string, profField: string, valueField: string): JSONContent =>
	container('check-row', [
		checkbox('prof-check', label, profField),
		formula(valueField, 'row-value')
	]);
const valueRow = (label: string, fieldId: string): JSONContent =>
	container('check-row', [text(label, 'row-label'), formula(fieldId, 'row-value')]);
const trackRow = (label: string, fields: string[]): JSONContent =>
	container('slot-row', [
		text(label, 'row-label'),
		...fields.map((id) => checkbox('slot-check', '', id))
	]);

const withNodeId = (node: JSONContent, nodeId: string): JSONContent => ({
	...node,
	attrs: { ...node.attrs, nodeId }
});
/** The texts of a diary entry; their ids tie an entry to the definition's slots. */
const diaryTexts = (title: string, contents: string): [JSONContent, JSONContent] => [
	withNodeId(text(title, 'diary-title'), 'a9c3ee5e-0ce8-49a0-868c-ba3cf38826e5'),
	withNodeId(text(contents, 'sheet-note'), '0124447a-a105-431e-92b0-bdfefa257fc4')
];
const diaryEntryBlock: CustomBlockDefinition = {
	typeId: 'diary-entry',
	name: 'Diary',
	rootClass: '',
	structure: {
		type: 'container',
		attrs: { class: 'diary-entry', nodeId: '9c60ec48-4fda-45b6-b7f6-ca781b5ae9ff' },
		content: diaryTexts('Title', 'Contents')
	}
};
/** The custom blocks the sample document uses. */
export const sampleBlocks: CustomBlockDefinition[] = [diaryEntryBlock];

const diaryEntry = (title: string, paragraphs: string[]): JSONContent => ({
	type: 'container',
	attrs: {
		class: 'diary-entry',
		customNode: true,
		typeId: diaryEntryBlock.typeId,
		instanceId: `sample: ${title}`,
		nodeId: `sample: ${title}`
	},
	content: diaryTexts(title, paragraphs.join('\n\n'))
});

const character: JSONContent[] = [
	container('sheet-header', [
		text('ISOLDE MARREN', 'sheet-title'),
		text('Human Paladin 5 · Oath of Devotion · Soldier', 'sheet-subtitle')
	]),
	container('sheet-identity', [
		{
			type: 'image',
			attrs: { src: avatar, alt: 'Portrait of Isolde Marren', class: 'sheet-image sheet-avatar' }
		},
		container('identity-details', [
			valueRow('Level', 'LEVEL'),
			valueRow('Proficiency', 'PROF'),
			container('check-row', [
				text('Experience', 'row-label'),
				text('6,500 / 14,000', 'row-value')
			]),
			container('check-row', [text('Alignment', 'row-label'), text('Lawful Good', 'row-value')]),
			container('check-row', [text('Size', 'row-label'), text('Medium', 'row-value')]),
			valueRow('Passive Insight', 'PASSIVE_INSIGHT'),
			container('check-row', [checkbox('prof-check', 'Heroic Inspiration', 'INSPIRATION')])
		])
	]),
	container(
		'stats-grid',
		ABILITIES.map(([id, label]) =>
			container('stat-card', [
				text(label, 'stat-label'),
				formula(id, 'stat-number'),
				formula(`${id}_MOD`, 'stat-mod')
			])
		)
	),
	container('vitals-grid', [
		vital('ARMOR CLASS', 'AC'),
		vital('HIT POINTS', 'HP_CURRENT'),
		vital('MAX HP', 'HP_MAX'),
		vital('TEMP HP', 'HP_TEMP'),
		vital('INITIATIVE', 'INITIATIVE'),
		vitalText('SPEED', '30 ft.'),
		vital('HIT DICE (d10)', 'HIT_DICE'),
		vital('PASSIVE PERCEPTION', 'PASSIVE_PERCEPTION')
	]),
	section('Death Saves', [
		trackRow('Successes', ['DEATH_SUCCESS_1', 'DEATH_SUCCESS_2', 'DEATH_SUCCESS_3']),
		trackRow('Failures', ['DEATH_FAIL_1', 'DEATH_FAIL_2', 'DEATH_FAIL_3'])
	]),
	section('Saving Throws', [
		container(
			'check-list',
			SAVES.map(([ability, label]) => checkRow(label, `PROF_SAVE_${ability}`, `SAVE_${ability}`))
		)
	]),
	section('Skills', [
		container(
			'check-list',
			SKILLS.map(([id, label, ability]) => checkRow(`${label} (${ability})`, `PROF_${id}`, id))
		)
	]),
	section('Attacks', [
		container('element-list', [
			element('Longsword', {
				click: 'nothing',
				properties: [
					{ label: 'Attack', field: 'MELEE_HIT' },
					{ label: 'Damage (slashing)', field: 'LONGSWORD_DMG' },
					{ label: 'Two-handed', field: 'LONGSWORD_TWO_HANDED' },
					{ label: 'Savage Attacker', field: 'SAVAGE_LONGSWORD' },
					{ label: 'With advantage', field: 'MELEE_ADVANTAGE' }
				],
				notes: [
					{
						title: 'Mastery: Sap',
						content:
							'On a hit, the target has disadvantage on its next attack roll before your next turn.'
					},
					{ title: 'Versatile', content: 'Deals 1d10 when wielded with both hands.' }
				],
				children: [
					formula('MELEE_HIT', 'row-value', 'Hit'),
					formula('LONGSWORD_DMG', 'row-value', 'Damage')
				]
			}),
			element('Javelin', {
				click: 'nothing',
				properties: [
					{ label: 'Attack', field: 'MELEE_HIT' },
					{ label: 'Damage (piercing)', field: 'JAVELIN_DMG' }
				],
				notes: [
					{ title: 'Thrown', content: 'Range 30 ft., long range 120 ft.' },
					{
						title: 'Mastery: Slow',
						content:
							'On a hit that deals damage, the target loses 10 ft. of speed until your next turn.'
					}
				],
				children: [
					formula('MELEE_HIT', 'row-value', 'Hit'),
					formula('JAVELIN_DMG', 'row-value', 'Damage')
				]
			}),
			element('Sacred Weapon', {
				properties: [
					{ label: 'Attack bonus', field: 'SACRED_HIT' },
					{ label: 'Added to attacks', field: 'SACRED_WEAPON_BONUS' }
				],
				notes: [
					{
						title: 'Channel Divinity',
						content:
							'For 10 minutes your weapon sheds bright light and adds your Charisma modifier to attack rolls; its damage can be Radiant.'
					}
				],
				children: [formula('SACRED_HIT', 'row-value', 'Hit')]
			})
		])
	])
];

const magic: JSONContent[] = [
	section('Spellcasting', [
		container('vitals-grid', [
			vital('SPELL SAVE DC', 'SPELL_DC'),
			vital('SPELL ATTACK', 'SPELL_ATTACK'),
			vital('PREPARED', 'PREPARED_SPELLS'),
			vitalText('LAY ON HANDS', '20 / 25')
		]),
		...SLOTS.map(([level, count]) =>
			trackRow(
				`Level ${level} slots`,
				Array.from({ length: count }, (_, i) => `SLOT_${level}_${i + 1}`)
			)
		),
		trackRow('Channel Divinity', ['CHANNEL_DIVINITY_1', 'CHANNEL_DIVINITY_2']),
		trackRow('Free Divine Smite', ['SMITE_FREE_USE']),
		trackRow('Free Find Steed', ['FAITHFUL_STEED_USED'])
	]),
	section('Level 1 Spells', [
		container('element-list', [
			element('Divine Smite', {
				roll: 'DIVINE_SMITE',
				properties: [
					{ label: 'Radiant damage', field: 'DIVINE_SMITE' },
					{ label: 'Against fiends and undead', field: 'DIVINE_SMITE_FIEND' },
					{ label: 'With a level 2 slot', field: 'DIVINE_SMITE_2ND' }
				],
				notes: [
					{
						title: 'Casting',
						content:
							'Bonus action right after hitting with a melee weapon or unarmed strike. Always prepared; once per long rest without a slot.'
					}
				]
			}),
			element('Bless', {
				properties: [{ label: 'Bonus die', field: 'BLESS_DIE' }],
				notes: [
					{
						title: 'Effect',
						content:
							'Up to three creatures add 1d4 to attack rolls and saving throws. Concentration, up to 1 minute.'
					}
				]
			}),
			element('Command', {
				properties: [{ label: 'Wisdom save DC', field: 'SPELL_DC' }],
				notes: [
					{
						title: 'Effect',
						content:
							'Speak a one-word command (approach, drop, flee, grovel, halt) that a creature obeys on its next turn if it fails the save.'
					}
				]
			}),
			element('Cure Wounds', {
				roll: 'CURE_WOUNDS',
				properties: [{ label: 'Healing', field: 'CURE_WOUNDS' }],
				notes: [{ title: 'Effect', content: 'A creature you touch regains hit points.' }]
			}),
			element('Heroism', {
				properties: [{ label: 'Temp HP each turn', field: 'HEROISM_TEMP_HP' }],
				notes: [
					{
						title: 'Effect',
						content:
							'A willing creature is immune to being frightened and gains temporary hit points at the start of each of its turns. Concentration.'
					}
				]
			}),
			element('Detect Magic', {
				notes: [
					{
						title: 'Effect',
						content:
							'Sense magic within 30 ft. and see a faint aura around magical creatures and objects. Ritual, concentration.'
					}
				]
			}),
			element('Protection from Evil and Good', {
				notes: [
					{
						title: 'Oath spell',
						content:
							'Aberrations, celestials, elementals, fey, fiends and undead have disadvantage on attacks against the target, and cannot charm, frighten or possess it.'
					}
				]
			}),
			element('Shield of Faith', {
				notes: [
					{
						title: 'Oath spell',
						content:
							'A shimmering field grants a creature +2 AC. Bonus action, concentration, up to 10 minutes.'
					}
				]
			})
		])
	]),
	section('Level 2 Spells', [
		container('element-list', [
			element('Aid', {
				notes: [
					{
						title: 'Oath spell',
						content:
							'Up to three creatures increase their current and maximum hit points by 5 for 8 hours.'
					}
				]
			}),
			element('Zone of Truth', {
				properties: [{ label: 'Charisma save DC', field: 'SPELL_DC' }],
				notes: [
					{
						title: 'Oath spell',
						content:
							'Creatures in a 15-ft. radius that fail the save cannot speak a deliberate lie for 10 minutes.'
					}
				]
			}),
			element('Lesser Restoration', {
				notes: [
					{
						title: 'Effect',
						content: 'End the Blinded, Deafened, Paralyzed or Poisoned condition on a creature.'
					}
				]
			}),
			element('Find Steed', {
				notes: [
					{
						title: 'Faithful Steed',
						content:
							'Summon an otherworldly steed that fights beside you. Always prepared; once per long rest without a slot.'
					}
				]
			})
		])
	])
];

const feature = (name: string, content: string, properties: ElementOptions['properties'] = []) =>
	element(name, { properties, notes: [{ title: name, content }] });

const talents: JSONContent[] = [
	section('Class Features', [
		container('element-list', [
			feature(
				'Lay on Hands',
				'Touch a creature to restore hit points from your pool, or spend 5 points to remove the Poisoned condition. The pool refills on a long rest.',
				[{ label: 'Pool', field: 'LAY_ON_HANDS_POOL' }]
			),
			feature(
				'Weapon Mastery',
				'You use the mastery properties of two weapons: Longsword (Sap) and Javelin (Slow).'
			),
			feature('Fighting Style: Defense', 'While wearing armor you gain +1 AC.', [
				{ label: 'AC bonus', field: 'DEFENSE_STYLE' }
			]),
			feature(
				"Paladin's Smite",
				'Divine Smite is always prepared, and you can cast it once per long rest without a spell slot.'
			),
			feature(
				'Channel Divinity',
				'Two uses, one regained on a short rest. Divine Sense reveals celestials, fiends and undead within 60 ft. for 10 minutes.'
			),
			feature('Extra Attack', 'You attack twice whenever you take the Attack action.'),
			feature(
				'Faithful Steed',
				'Find Steed is always prepared, and you can cast it once per long rest without a spell slot.'
			)
		])
	]),
	section('Oath of Devotion', [
		container('element-list', [
			feature(
				'Sacred Weapon',
				'Channel Divinity: imbue a weapon for 10 minutes, adding your Charisma modifier to attack rolls.',
				[{ label: 'Attack bonus', field: 'SACRED_WEAPON_BONUS' }]
			),
			feature(
				'Tenets',
				'Honesty, courage, compassion, honor and duty. Isolde keeps her word even when it costs her.'
			)
		])
	]),
	section('Species and Feats', [
		container('element-list', [
			feature('Resourceful', 'Human: you gain Heroic Inspiration whenever you finish a long rest.'),
			feature('Skillful', 'Human: proficiency in Perception.'),
			feature(
				'Alert',
				'Origin feat (Versatile): add your proficiency bonus to initiative, and swap initiative with an ally.',
				[{ label: 'Initiative', field: 'INITIATIVE' }]
			),
			feature(
				'Savage Attacker',
				'Origin feat (Soldier): once per turn, roll weapon damage dice twice and use either roll.',
				[{ label: 'Longsword', field: 'SAVAGE_LONGSWORD' }]
			),
			feature('Ability Score Improvement', 'Level 4: +1 Strength, +1 Charisma.')
		])
	]),
	section('Proficiencies', [
		container('check-list', [
			container('check-row', [
				text('Armor', 'row-label'),
				text('Light, medium, heavy, shields', 'row-value')
			]),
			container('check-row', [
				text('Weapons', 'row-label'),
				text('Simple and martial', 'row-value')
			]),
			container('check-row', [text('Tools', 'row-label'), text('Dice set', 'row-value')]),
			container('check-row', [
				text('Languages', 'row-label'),
				text('Common, Dwarvish, Celestial', 'row-value')
			])
		])
	])
];

const equipment: JSONContent[] = [
	section('Coins', [
		container('vitals-grid', [
			vitalText('GOLD', '87'),
			vitalText('SILVER', '14'),
			vitalText('COPPER', '32')
		])
	]),
	section('Equipment', [
		container('element-list', [
			element('Chain Mail', {
				properties: [
					{ label: 'Base AC', field: 'ARMOR_BASE' },
					{ label: 'Weight', field: 'W_CHAIN_MAIL' }
				],
				notes: [
					{ title: 'Heavy armor', content: 'Strength 13 required. Disadvantage on Stealth checks.' }
				]
			}),
			element('Shield', {
				properties: [
					{ label: 'AC bonus', field: 'SHIELD_BONUS' },
					{ label: 'Weight', field: 'W_SHIELD' }
				],
				notes: [{ title: 'Device', content: 'Painted with the sunburst of the Dawn Watch.' }]
			}),
			element('Longsword', { properties: [{ label: 'Weight', field: 'W_LONGSWORD' }] }),
			element('Javelins', {
				properties: [{ label: 'Weight', field: 'W_JAVELINS' }],
				children: [text('6 left', 'row-value')]
			}),
			element("Priest's Pack", {
				properties: [{ label: 'Weight', field: 'W_PRIESTS_PACK' }],
				notes: [
					{
						title: 'Contents',
						content: 'Backpack, blanket, holy water, lamp, 7 days of rations, robe and a tinderbox.'
					}
				]
			}),
			element('Holy Symbol (amulet)', {
				properties: [{ label: 'Weight', field: 'W_HOLY_SYMBOL' }],
				notes: [{ title: 'Focus', content: 'Spellcasting focus for paladin spells.' }]
			}),
			element('Potions of Healing', {
				roll: 'POTION_HEALING',
				properties: [
					{ label: 'Healing', field: 'POTION_HEALING' },
					{ label: 'Weight', field: 'W_POTIONS' }
				],
				children: [text('2 left', 'row-value')]
			})
		]),
		container('check-list', [
			valueRow('Total weight (lb.)', 'TOTAL_WEIGHT'),
			valueRow('Carrying capacity (lb.)', 'CARRY_CAPACITY'),
			container('check-row', [checkbox('prof-check', 'Over capacity', 'ENCUMBERED')])
		])
	])
];

const diaryEntries: JSONContent[] = [
	diaryEntry('Session 1 · The bridge at Harrowmere', [
		'The toll bridge was held by bandits wearing stolen militia colors. We talked half of them down; the rest ran when Brother Aldo set the barricade alight.',
		'I kept the captain alive for the magistrate. He named a buyer in Corlis who pays well for militia tabards.'
	]),
	diaryEntry('Session 2 · Corlis', [
		'The buyer is a guild factor called Wenna Sorrel. Her ledgers mention shipments to the old abbey on the cliffs, every new moon.',
		'Spent the evening at the shrine. The prior asked me to look into the bells: they have rung at night three times this month, with no one in the tower.'
	]),
	diaryEntry('Session 4 · The abbey', [
		'Ghouls in the undercroft. Divine Smite through the first one lit the whole crypt; the others fled from the light.',
		'Behind the reliquary: crates of militia tabards and a letter sealed with a black sun. Whoever is arming the bandits is paying in relics.'
	])
];

const diary = header(undefined, {
	title: 'Diary',
	blockPosition: 'bottom',
	outputType: diaryEntryBlock.typeId,
	children: diaryEntries
});

export const sampleDocument: JSONContent = {
	type: 'doc',
	content: [
		...character,
		...magic,
		...talents,
		...equipment,
		diary,
		container('sheet-footer', [
			text(
				'Tap a weapon or spell card in Play mode to roll it; edit LEVEL or a score in Formulas and everything follows.',
				'sheet-note'
			)
		])
	]
};
